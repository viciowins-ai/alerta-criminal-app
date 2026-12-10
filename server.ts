import express from "express";
import path from "path";
import admin from "firebase-admin";
import fs from "fs";
import dotenv from "dotenv";
import twilio from "twilio";
import webPush from "web-push";
import { GoogleGenAI } from '@google/genai';

dotenv.config({ override: true });

// Configurações do Web Push (VAPID)
// Você deve gerar essas chaves usando: npx web-push generate-vapid-keys
// E salvá-las no seu .env
const publicVapidKey = process.env.VAPID_PUBLIC_KEY || 'BE_2bKQd-_sjqirzqxUyWDUzGXUMpsYdJAykxDmVySDs1wIfhDxZ7ngCaHFaZQslDjOHb3-vmechAxxMeqplwQE'; 
const privateVapidKey = process.env.VAPID_PRIVATE_KEY || 'UGwEUtPz5_FqSPgPE4rPQ-Ep-x1AuHtVg92a3UMyIC4';

webPush.setVapidDetails(
  'mailto:viciowins@gmail.com',
  publicVapidKey,
  privateVapidKey
);

// Initialize AI
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

try {
  if (fs.existsSync('./firebase-applet-config.json')) {
    const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf-8'));
    if (!admin.apps.length) {
      if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
        try {
          const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
          admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
            projectId: config.projectId, // Fallback if missing in cert
          });
          console.log("Firebase Admin initialized WITH Service Account (Full Admin Privileges)");
        } catch (parseError) {
          console.error("Error parsing FIREBASE_SERVICE_ACCOUNT_KEY:", parseError);
          // Fallback to basic initialization
          admin.initializeApp({ projectId: config.projectId });
          console.log("Firebase Admin initialized (Basic Mode - Parse Error)");
        }
      } else {
        admin.initializeApp({
          projectId: config.projectId,
        });
        console.log("Firebase Admin initialized (Basic Mode - No Service Account found)");
      }
    }
  }
} catch (e) {
  console.error("Firebase Admin init error", e);
}

// Twilio Client Setup
let twilioClient: twilio.Twilio | null = null;
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_WHATSAPP_NUMBER = process.env.TWILIO_WHATSAPP_NUMBER;

if (TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN) {
  try {
  if(TWILIO_ACCOUNT_SID.startsWith('AC')) { twilioClient = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN); } else { console.warn('Twilio init skipped: TWILIO_ACCOUNT_SID must start with AC'); }
  } catch (e) {
    console.warn("Twilio init warning:", e);
  }
}

async function startServer() {
  const app = express();
  const isProduction = process.env.NODE_ENV === "production";
  
  const portArgIndex = process.argv.indexOf('--port');
  const portFromArg = portArgIndex !== -1 ? parseInt(process.argv[portArgIndex + 1], 10) : undefined;
  // If PORT env var is 8080, that is Nginx's external port. The Node/Express app must listen on 3000.
  const envPort = process.env.PORT && process.env.PORT !== '8080' ? Number(process.env.PORT) : undefined;
  const PORT = portFromArg || envPort || 3000;

  const hostArgIndex = process.argv.indexOf('--host');
  const hostFromArg = hostArgIndex !== -1 ? process.argv[hostArgIndex + 1] : undefined;
  const HOST = process.env.HOST || hostFromArg || "0.0.0.0";

  // --------------------------------------------------------------------------
  // 🔥 FIREBASE AUTH PROXY (Reverse proxy for custom domain auth handler)
  // Keeps sessionStorage in the same origin on alertacriminal.com.br
  // --------------------------------------------------------------------------
  app.use('/__/auth', async (req, res) => {
    try {
      const targetUrl = `https://alerta-criminal-c1612.firebaseapp.com/__/auth${req.url}`;
      const headers: Record<string, string> = {};
      for (const [key, val] of Object.entries(req.headers)) {
        if (key.toLowerCase() !== 'host' && typeof val === 'string') {
          headers[key] = val;
        }
      }
      headers['host'] = 'alerta-criminal-c1612.firebaseapp.com';

      const response = await fetch(targetUrl, {
        method: req.method,
        headers,
        body: ['GET', 'HEAD'].includes(req.method) ? undefined : (req as any),
        // @ts-ignore
        duplex: 'half',
        redirect: 'manual',
      });

      response.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });
      res.status(response.status);
      const buffer = Buffer.from(await response.arrayBuffer());
      res.send(buffer);
    } catch (err) {
      console.error('Error proxying Firebase auth handler:', err);
      res.status(500).send('Auth proxy error');
    }
  });

  app.use(express.json());

  // Permitir que o site seja embutido via iframe no AI Studio e domínios oficiais
  app.use((_req, res, next) => {
    res.setHeader(
      'Content-Security-Policy',
      "frame-ancestors 'self' https://*.google.com https://*.googleusercontent.com https://*.run.app https://*.alertacriminal.com.br http://*.alertacriminal.com.br alertacriminal.com.br https://alerta-criminal-c1612.web.app https://alerta-criminal-c1612.firebaseapp.com *"
    );
    res.setHeader('Permissions-Policy', 'geolocation=*, microphone=*, camera=*');
    res.removeHeader('X-Frame-Options');
    next();
  });

  // --------------------------------------------------------------------------
  // 🔥 FIREBASE AUTH MIDDLEWARE (SECURITY SHIELD)
  // --------------------------------------------------------------------------
  const verifyFirebaseToken = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Não autorizado. Token ausente ou inválido." });
    }

    const idToken = authHeader.split("Bearer ")[1];
    try {
      // Verifica o token no Google Identity/Firebase Admin
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      // Injeta os dados do usuário autenticado na requisição para as próximas rotas usarem
      (req as any).user = decodedToken;
      next();
    } catch (error) {
      fs.appendFileSync("server.log", "Token error: " + error.message + "\n"); console.error("Token de autenticação inválido ou expirado:", error);
      return res.status(403).json({ error: "Acesso negado. Sessão inválida ou expirada." });
    }
  };

  // API routes FIRST
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // 🔒 Rota Protegida (Guardião Virtual)
  app.post("/api/chat", verifyFirebaseToken, async (req, res) => {
    try {
      const { messages } = req.body;
      
      const contents = messages.map((m: any) => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: contents,
        config: {
          systemInstruction: "Você é o Guardião Virtual, um assistente especializado em segurança pública e pessoal no Brasil. Dê dicas práticas, curtas e diretas sobre como evitar assaltos, rotas seguras, e o que fazer em emergências. Enfatize também a 'Zeladoria e Risco' (teoria das janelas quebradas): encoraje os usuários a reportar mato alto, falta de iluminação, buracos e enchentes, pois ambientes mal cuidados atraem o crime e geram acidentes. Seja empático, calmo e prestativo. Nunca recomende reagir a assaltos.",
        }
      });
      res.json({ text: response.text });
    } catch (error: any) {
      console.error("Erro no chat:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // 🔒 Rota Protegida
  app.get("/api/test-admin", verifyFirebaseToken, async (_req, res) => {
    try {
      const db = admin.firestore();
      const usersSnap = await db.collection('users').limit(1).get();
      res.json({ success: true, count: usersSnap.size });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // 🔒 Rota Protegida
  app.post("/api/test-email", verifyFirebaseToken, async (_req, res) => {
    res.json({ success: true, message: "Use Firebase Functions for email." });
  });

  // --------------------------------------------------------------------------
  // 🔥 PUSH NOTIFICATIONS API
  // --------------------------------------------------------------------------
  
  // Endpoint to save a push subscription (deduplicated per endpoint)
  app.post('/api/push/subscribe', verifyFirebaseToken, async (req, res) => {
    try {
      const subscription = req.body;
      const uid = (req as any).user.uid;

      if (!subscription?.endpoint) {
        return res.status(400).json({ error: 'Inscrição push inválida (endpoint ausente).' });
      }

      console.log(`Inscrição de Push sincronizada para o usuário: ${uid}`);
      
      const db = admin.firestore();
      const subsRef = db.collection('users').doc(uid).collection('pushSubscriptions');
      const existingSnap = await subsRef.where('endpoint', '==', subscription.endpoint).get();

      if (existingSnap.empty) {
        await subsRef.add({
          ...subscription,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      } else {
        const [primaryDoc, ...duplicates] = existingSnap.docs;
        await primaryDoc.ref.set(
          {
            ...subscription,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
        await Promise.all(duplicates.map((docSnap) => docSnap.ref.delete()));
      }

      res.status(201).json({ message: 'Inscrição realizada com sucesso' });
    } catch (error) {
      console.error('Erro ao salvar inscrição push:', error);
      res.status(500).json({ error: 'Falha ao salvar inscrição' });
    }
  });

  // Endpoint to remove a push subscription when disabled on this device
  app.post('/api/push/unsubscribe', verifyFirebaseToken, async (req, res) => {
    try {
      const { endpoint } = req.body || {};
      const uid = (req as any).user.uid;
      if (!endpoint) {
        return res.status(400).json({ error: 'Endpoint obrigatório.' });
      }

      const db = admin.firestore();
      const subsSnap = await db
        .collection('users')
        .doc(uid)
        .collection('pushSubscriptions')
        .where('endpoint', '==', endpoint)
        .get();

      await Promise.all(subsSnap.docs.map((d) => d.ref.delete()));
      res.status(200).json({ message: 'Inscrição removida com sucesso' });
    } catch (error) {
      console.error('Erro ao remover inscrição push:', error);
      res.status(500).json({ error: 'Falha ao remover inscrição' });
    }
  });

  // Endpoint to broadcast a push notification
  app.post('/api/push/broadcast', verifyFirebaseToken, async (req, res) => {
    try {
      const { title, body, url, htmlContent, visibility, groupId, reportId } = req.body;
      const requesterUid = (req as any).user.uid;
      const db = admin.firestore();

      let isGroupBroadcast = Boolean(groupId) || visibility === 'group';
      let targetGroupId = groupId;

      // Se um reportId for informado, valida com o documento real salvo no Firestore
      if (reportId) {
        const reportDoc = await db.collection('reports').doc(reportId).get();
        if (reportDoc.exists) {
          const reportData = reportDoc.data();
          if (reportData?.groupId || reportData?.visibility === 'group') {
            isGroupBroadcast = true;
            targetGroupId = reportData.groupId;
          }
        }
      }

      let targetUserDocs: FirebaseFirestore.DocumentSnapshot[] = [];

      if (isGroupBroadcast) {
        if (!targetGroupId) {
          return res.status(400).json({ error: 'Grupo não especificado para ocorrência privada.' });
        }

        const groupDoc = await db.collection('groups').doc(targetGroupId).get();
        if (!groupDoc.exists) {
          return res.status(404).json({ error: 'Grupo privado não encontrado.' });
        }

        const groupData = groupDoc.data()!;
        const members: string[] = groupData.members || [];

        // Trava de segurança: apenas membros do grupo podem acionar notificação para o grupo
        if (!members.includes(requesterUid)) {
          return res.status(403).json({ error: 'Acesso negado: Você não é membro deste grupo privado.' });
        }

        // CARREGA ESTRITAMENTE APENAS OS MEMBROS DO GRUPO PRIVADO
        const memberPromises = members.map(uid => db.collection('users').doc(uid).get());
        const memberDocs = await Promise.all(memberPromises);
        targetUserDocs = memberDocs.filter(d => d.exists);
        console.log(`[Push Broadcast Grupo] Disparando exclusivamente para ${targetUserDocs.length} membros do grupo ${groupData.name}`);
      } else {
        // Ocorrência pública: carrega todos os usuários
        const usersSnapshot = await db.collection('users').get();
        targetUserDocs = usersSnapshot.docs;
      }
      
      let sendCount = 0;
      let emailBccList: string[] = [];
      
      fs.appendFileSync("server.log", `[Push Broadcast] Iniciando (${isGroupBroadcast ? 'Grupo Privado' : 'Público'})...\n`);
      console.log(`[Push Broadcast] Iniciando (${isGroupBroadcast ? 'Grupo Privado' : 'Público'})...`);

      for (const userDoc of targetUserDocs) {
        const userData = userDoc.data()!;
        
        // Coletar emails para broadcast (ativo por padrão a menos que explicitamente desativado)
        const isEmailEnabled = userData.notificationSettings?.email ?? true;
        if (htmlContent && userData.email && !userData.email.endsWith('@anonymous.com') && isEmailEnabled && userData.termsAccepted === true) {
            emailBccList.push(userData.email);
        }

        const isPushEnabled = userData.notificationSettings?.push ?? true;
        if (!isPushEnabled) continue;

        const subsSnapshot = await userDoc.ref.collection('pushSubscriptions').get();
        for (const subDoc of subsSnapshot.docs) {
          const subscription = subDoc.data();
          try {
            await webPush.sendNotification(
              subscription as any,
              JSON.stringify({ title, body, url, reportId })
            );
            sendCount++;
          } catch (err: any) {
            if (err.statusCode === 404 || err.statusCode === 410) {
              await subDoc.ref.delete();
            } else {
              console.error('Error sending push notification:', err);
            }
          }
        }
      }

      console.log(`[Push Broadcast] Total de emails coletados: ${emailBccList.length}`);

      // Se houver emails e conteúdo html, envia via SMTP
      if (emailBccList.length > 0 && htmlContent) {
        console.log(`[Push Broadcast] Emails agora são processados pela Firebase Functions`);
      } else {
         console.log(`[Push Broadcast] Não enviou emails porque: emailsList.length=${emailBccList.length}, htmlContent=${!!htmlContent}`);
      }

      res.status(200).json({ 
        message: isGroupBroadcast 
          ? `Notificação enviada exclusivamente para ${sendCount} dispositivos e ${emailBccList.length} membros do grupo.` 
          : `Notificação enviada com sucesso para ${sendCount} dispositivos e ${emailBccList.length} emails.`,
        isGroupBroadcast,
        sendCount,
        emailsSent: emailBccList.length
      });
    } catch (error) {
      console.error('Erro ao enviar notificações push:', error);
      res.status(500).json({ error: 'Falha ao enviar notificações' });
    }
  });

  // 🔒 Rota Protegida
  app.post("/api/test-whatsapp", verifyFirebaseToken, async (req, res) => {
    const { to, name } = req.body;
    if (!to) {
      return res.status(400).json({ success: false, error: "Número de destino (to) é obrigatório." });
    }

    if (!twilioClient || !TWILIO_WHATSAPP_NUMBER) {
      return res.status(500).json({ success: false, error: "Integração com WhatsApp não configurada. Verifique as chaves do Twilio nas configurações de Secrets do app." });
    }

    try {
      // O número de origem do Twilio no Sandbox deve ter o prefixo "whatsapp:"
      const from = TWILIO_WHATSAPP_NUMBER.startsWith('whatsapp:') ? TWILIO_WHATSAPP_NUMBER : `whatsapp:${TWILIO_WHATSAPP_NUMBER}`;
      const dest = to.startsWith('whatsapp:') ? to : `whatsapp:${to}`;

      const message = await twilioClient.messages.create({
        body: `🚨 *Alerta Criminal*\n\nOlá ${name || 'Guardião'}! 👋\n\nEste é um teste automatizado confirmando que a sua integração de segurança com o *WhatsApp* pelo Twilio está 100% FUNCIONAL!\n\nAgora você está pronto para receber alertas em tempo real.`,
        from: from,
        to: dest
      });

      console.log("WhatsApp enviado:", message.sid);
      res.json({ success: true, message: "WhatsApp enviado com sucesso!" });
    } catch (error: any) {
      console.error("Erro ao enviar WhatsApp:", error);
      res.status(500).json({ success: false, error: error.message || "Falha ao disparar pelo Twilio" });
    }
  });




  

  

  const distPath = path.join(process.cwd(), 'dist');


  if (isProduction && fs.existsSync(distPath)) {
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          const fileName = path.basename(filePath);
          if (
            fileName === 'index.html' ||
            fileName === 'sw.js' ||
            fileName === 'firebase-messaging-sw.js' ||
            fileName === 'manifest.webmanifest'
          ) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    // Vite middleware for development
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
    app.use('*', async (req, res, next) => {
      const url = req.originalUrl;
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        if (fs.existsSync(indexPath)) {
          let template = fs.readFileSync(indexPath, 'utf-8');
          template = await vite.transformIndexHtml(url, template);
          res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
        } else {
          next();
        }
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`\n  VITE v6.2.0 ready\n`);
    console.log(`  ➜  Local:   http://localhost:${PORT}/`);
    console.log(`  ➜  Network: http://${HOST}:${PORT}/\n`);
    console.log(`Server running in ${isProduction ? 'production' : 'development'} mode on http://${HOST}:${PORT}`);
  });
}

startServer();
