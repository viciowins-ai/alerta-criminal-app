import React, { useState, useEffect, useCallback } from 'react';
import { TopBar } from '../components/TopBar';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { doc, getDoc, updateDoc, collection, addDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';
import { AlertCircle, BellRing } from 'lucide-react';
import {
  PushStatusInfo,
  getPushStatus,
  showLocalTestNotification,
  subscribeDeviceToPush,
  unsubscribeDeviceFromPush,
} from '../utils/appBadgeUtils';
import { PushStatusCard } from '../components/notifications/PushStatusCard';
import { NotificationToggleRow } from '../components/notifications/NotificationToggleRow';

export function NotificationSettingsPage() {
  const { user } = useAuth();
  const [settings, setSettings] = useState({ push: true, email: true, whatsapp: false });
  const [pushStatus, setPushStatus] = useState<PushStatusInfo>({
    status: 'permission-needed',
    permission: 'default',
    hasSubscription: false,
  });
  const [isRequesting, setIsRequesting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const refreshPushStatus = useCallback(async () => {
    const status = await getPushStatus();
    setPushStatus(status);
    return status;
  }, []);

  useEffect(() => {
    refreshPushStatus();

    const fetchSettings = async () => {
      if (!user) return;
      try {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.notificationSettings) {
            setSettings({
              push: data.notificationSettings.push ?? true,
              email: data.notificationSettings.email ?? true,
              whatsapp: data.notificationSettings.whatsapp ?? false,
            });
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'users');
      }
    };

    fetchSettings();
  }, [user, refreshPushStatus]);

  const isEffectivePushOn =
    settings.push && pushStatus.status === 'supported-active';

  const toggleSetting = async (key: keyof typeof settings) => {
    if (!user || isRequesting) return;
    setErrorMessage(null);
    setFeedbackMessage(null);

    if (key === 'push') {
      const nextPushValue = !isEffectivePushOn;

      if (nextPushValue) {
        setIsRequesting(true);
        const res = await subscribeDeviceToPush(() => user.getIdToken());
        await refreshPushStatus();
        setIsRequesting(false);

        if (!res.ok) {
          setErrorMessage(res.error || 'Não foi possível ativar as notificações neste aparelho.');
          return;
        }
        setFeedbackMessage('Notificações Push ativadas neste aparelho com sucesso!');
      } else {
        setIsRequesting(true);
        await unsubscribeDeviceFromPush(() => user.getIdToken());
        await refreshPushStatus();
        setIsRequesting(false);
      }

      const newSettings = { ...settings, push: nextPushValue };
      setSettings(newSettings);
      try {
        await updateDoc(doc(db, 'users', user.uid), { notificationSettings: newSettings });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'users');
      }
      return;
    }

    const newValue = !settings[key];
    const newSettings = { ...settings, [key]: newValue };
    setSettings(newSettings);

    try {
      await updateDoc(doc(db, 'users', user.uid), { notificationSettings: newSettings });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'users');
      setSettings(settings);
    }
  };

  const handleTestNotification = async () => {
    setErrorMessage(null);
    setFeedbackMessage(null);
    const res = await showLocalTestNotification();
    if (!res.ok) {
      setErrorMessage(res.error || 'Não foi possível enviar a notificação de teste.');
    } else {
      setFeedbackMessage('Notificação de teste enviada! Veja na barra de notificações do aparelho.');
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900">
      <TopBar title="Notificações" showBack />
      <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-20">
        {errorMessage && (
          <div className="bg-red-500/10 border border-red-500/50 rounded-xl p-4 flex items-start gap-3">
            <AlertCircle className="text-red-500 shrink-0 mt-0.5" size={20} />
            <p className="text-red-200 text-sm">{errorMessage}</p>
          </div>
        )}

        {feedbackMessage && (
          <div className="bg-emerald-500/10 border border-emerald-500/40 rounded-xl p-3.5 text-emerald-200 text-sm">
            {feedbackMessage}
          </div>
        )}

        <PushStatusCard pushStatus={pushStatus} isPushSettingEnabled={settings.push} />

        <div className="space-y-2">
          <NotificationToggleRow
            label="Notificações Push (Celular)"
            description="Receba alertas de perigo próximos a você em tempo real e selo de alerta no ícone."
            checked={isEffectivePushOn}
            onChange={() => toggleSetting('push')}
            isLoading={isRequesting}
          />

          {isEffectivePushOn && (
            <button
              type="button"
              onClick={handleTestNotification}
              className="w-full bg-blue-500/10 border border-blue-500/30 text-blue-400 py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-blue-500/20 transition-colors cursor-pointer"
            >
              <BellRing size={18} />
              <span className="font-semibold text-sm">Testar Notificação no Aparelho</span>
            </button>
          )}
        </div>

        <div className="space-y-2">
          <NotificationToggleRow
            label="E-mail"
            description="Resumos semanais e atualizações de segurança da sua região."
            checked={settings.email}
            onChange={() => toggleSetting('email')}
          />

          {settings.email && (
            <button
              type="button"
              onClick={async () => {
                if (!user?.email) {
                  setErrorMessage('Você não tem um e-mail cadastrado.');
                  return;
                }
                try {
                  const mailRef = collection(db, 'mail');
                  await addDoc(mailRef, {
                    to: user.email,
                    message: {
                      subject: 'Teste de Notificação - Alerta Criminal',
                      text: 'Olá!\n\nSua configuração de e-mail no Alerta Criminal está funcionando perfeitamente!\n\nEste é o canal por onde você receberá resumos semanais e atualizações de segurança da sua região.\n\nFique seguro.',
                      html: `
                        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
                          <div style="text-align: center; padding: 20px 0; background-color: #0f172a; border-radius: 8px 8px 0 0;">
                            <img src="https://alertacriminal.com.br/escudo-logo.png" alt="Alerta Criminal" width="100" style="display: block; margin: 0 auto;" />
                          </div>
                          <div style="padding: 20px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
                            <h2 style="color: #0f172a; margin-top: 0;">Olá!</h2>
                            <p>Sua configuração de e-mail no <strong>Alerta Criminal</strong> está funcionando perfeitamente!</p>
                            <p>Este é o canal por onde você receberá os seus <strong>resumos semanais</strong> e as <strong>atualizações de segurança da sua região</strong>.</p>
                            <p style="margin-top: 30px; margin-bottom: 0;">Fique seguro,</p>
                            <p style="margin-top: 5px; font-weight: bold; color: #0f172a;">Equipe Alerta Criminal</p>
                          </div>
                        </div>
                      `,
                    },
                  });
                  setFeedbackMessage(
                    'Comando de e-mail enviado para o Firebase com sucesso! Verifique sua caixa de entrada em instantes.'
                  );
                } catch (e: any) {
                  setErrorMessage('Erro ao salvar o e-mail no Firebase: ' + e.message);
                }
              }}
              className="w-full bg-slate-800 border border-slate-700 text-slate-300 py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <span className="font-semibold text-sm">Enviar E-mail de Teste Agora</span>
            </button>
          )}
        </div>

        <div className="space-y-2">
          <NotificationToggleRow
            label="WhatsApp"
            description="Avisos críticos e alertas de SOS dos seus contatos de confiança."
            checked={settings.whatsapp}
            onChange={() => toggleSetting('whatsapp')}
          />

          {settings.whatsapp && (
            <button
              type="button"
              onClick={async () => {
                const phone = prompt(
                  'Digite seu número de WhatsApp com código do país (ex: +5511999999999):'
                );
                if (!phone) return;

                try {
                  const msgRef = collection(db, 'whatsapp_messages');
                  await addDoc(msgRef, {
                    to: phone,
                    body: 'Alerta Criminal: Sua configuracao de WhatsApp esta funcionando perfeitamente! Fique seguro.',
                  });
                  setFeedbackMessage('Comando de WhatsApp enviado para o Firebase com sucesso!');
                } catch (e: any) {
                  setErrorMessage('Erro ao salvar o WhatsApp no Firebase: ' + e.message);
                }
              }}
              className="w-full bg-[#25D366]/10 border border-[#25D366]/30 text-[#25D366] py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-[#25D366]/20 transition-colors cursor-pointer"
            >
              <span className="font-semibold text-sm">Testar WhatsApp Agora</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
