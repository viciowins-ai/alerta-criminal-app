import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { TopBar } from '../components/TopBar';
import { 
  ShieldCheck, 
  Share2, 
  Download, 
  Smartphone, 
  Monitor, 
  ChevronRight, 
  Map, 
  AlertTriangle, 
  ShieldAlert, 
  Route, 
  Users, 
  Award, 
  BookOpen, 
  Plus, 
  Moon, 
  Wrench, 
  PhoneCall, 
  Crosshair, 
  Lock,
  Globe,
  Filter,
  Flame,
  Droplet,
  Video,
  Camera,
  Sparkles,
  Copy,
  Check,
  ExternalLink,
  Navigation,
  Maximize2,
  Volume2,
  Car,
  RefreshCw,
  Bell
} from 'lucide-react';
import { FlagIcon } from '../components/FlagIcon';
import { useTranslation } from 'react-i18next';

export function TutorialPage() {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyLink = async (text: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  };

  return (
    <div className={`flex flex-col h-full bg-slate-900 ${isRTL ? 'text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <TopBar title={t('tutorial.visualGuideTitle', 'Tutorial de Uso')} showBack={true} />
      
      <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-6 pb-20">
        
        {/* Bloco Geral de Recursos */}
        <div className="bg-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-indigo-500/20 text-indigo-400 rounded-xl">
              <BookOpen size={24} />
            </div>
            <h2 className="text-xl font-bold text-white">{t('tutorial.heroTitle', 'Como Usar os Recursos')}</h2>
          </div>
          <p className="text-slate-300 text-sm mb-6 leading-relaxed">
            {t('tutorial.heroDesc', 'Aprenda a utilizar todas as ferramentas e novos recursos do Alerta Criminal para proteger você, sua família e sua comunidade.')}
          </p>
          
          <div className="space-y-4">
            {/* 1. Mapa de Risco */}
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 flex gap-3 sm:gap-4 items-start">
              <div className="bg-blue-500/20 p-2 rounded-lg shrink-0 mt-1">
                <Map size={20} className="text-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold mb-1">{t('tutorial.mapTitle', 'Mapa de Risco & Mancha Criminal')}</h3>
                <p 
                  className="text-sm text-slate-400 leading-relaxed mb-3"
                  dangerouslySetInnerHTML={{ __html: t('tutorial.mapDesc') }}
                />

                {/* Cores dos Marcadores & Decaimento Temporal */}
                <div className="bg-slate-800/70 p-3.5 rounded-xl border border-slate-700/70 text-xs text-slate-300 space-y-2 mb-3">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <span className="text-base">🎨</span>
                    <span>{t('tutorial.pinColorsTitle', 'Cores dos Marcadores & Regra de Decaimento Temporal (24 Horas):')}</span>
                  </div>
                  <p 
                    className="text-slate-300 leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: t('tutorial.pinColorsDesc') }}
                  />
                  <div 
                    className="p-2.5 bg-slate-900/80 rounded-lg border border-slate-700/50 space-y-1.5"
                    dangerouslySetInnerHTML={{ __html: t('tutorial.pinDecayNotice') }}
                  />
                </div>
                
                <h4 className="text-xs font-bold text-slate-300 mb-2 uppercase">Controles no Topo do Mapa:</h4>
                <ul className="text-sm text-slate-400 space-y-2 mb-3">
                  <li><strong>Busca de Endereço em Largura Total (🔍):</strong> Digite qualquer rua, bairro ou terminal. As sugestões abrem ocupando toda a largura superior com quebra de linha para leitura completa sem cortes.</li>
                  <li><strong>Linha Guia Azul Tracejada:</strong> Ao selecionar um destino da busca, o mapa traça uma linha azul tracejada ligando seu GPS ao local, enquadra os dois pontos na tela e abre um cartão inferior com distância, tempo estimado, botão <code className="bg-slate-900 px-1.5 py-0.5 rounded text-sky-300 text-xs font-mono font-bold">Traçar Rota Segura</code> e botão <strong>✕</strong> para limpar.</li>
                  <li><strong>Seletor de Idiomas ([🇧🇷] PT):</strong> Toque no botão com a bandeira e sigla ao lado da busca para alternar o idioma do aplicativo instantaneamente com bandeiras em alta definição.</li>
                  <li><strong>Filtro (Funil) &amp; Enquadramento:</strong> Filtre as ocorrências por tipo (Roubos, Suspeitos, Zeladoria, Vandalismo), ative o <strong>Mapa de Calor</strong> e toque no <strong>botão flutuante</strong> de alertas (ex: <code className="bg-slate-900 px-1.5 py-0.5 rounded text-blue-300 text-xs font-mono font-bold">🔴 2 alertas exibidos • Ver no mapa 📍</code>) para centralizar e focar todos os alertas na tela instantaneamente com radar luminoso.</li>
                </ul>

                <div className="bg-slate-800/70 p-3 rounded-xl border border-sky-500/30 text-xs text-slate-300 space-y-2 mb-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 font-bold text-sky-400 uppercase tracking-wider text-[11px]">
                      <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
                      Prévia do Cartão da Linha Guia
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white font-bold text-[10px]">
                      Traçar Rota Segura
                    </span>
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    Ideal para ter noção imediata da direção e distância até um endereço pesquisado antes mesmo de abrir o navegador de rotas.
                  </p>
                </div>

                <h4 className="text-xs font-bold text-slate-300 mb-2 uppercase">Botões Flutuantes de Ação (Direita):</h4>
                <ul className="text-sm text-slate-400 space-y-2">
                  <li><strong>Escudo Azul (Meu Guardião):</strong> Ativa o monitoramento contínuo de trajeto com aviso automático aos contatos caso você não confirme chegada.</li>
                  <li><strong>Lua (Modo Pânico):</strong> Ativa a tela preta anti-assalto simulando aparelho desligado, com acionamento secreto de SOS.</li>
                  <li><strong>Escudo Vermelho (SOS):</strong> Botão de toque ampliado. Dispara socorro com gravação de áudio ambiente (10s) e envio do link com áudio e mapa para seus contatos no WhatsApp.</li>
                  <li><strong>Alvo (Mira GPS):</strong> Centraliza o mapa na sua posição atual e recalibra a antena com máxima precisão.</li>
                </ul>
              </div>
            </div>

            {/* 2. Seletor de Idiomas & Acessibilidade Global */}
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 flex gap-3 sm:gap-4 items-start">
              <div className="bg-blue-500/20 p-2 rounded-lg shrink-0 mt-1">
                <Globe size={20} className="text-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold mb-1 flex items-center gap-2 flex-wrap">
                  Seletor de Idiomas & Acessibilidade Global
                  <span className="inline-flex items-center gap-1 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700 text-xs">
                    <FlagIcon code="br" size="xs" />
                    <FlagIcon code="us" size="xs" />
                    <FlagIcon code="es" size="xs" />
                  </span>
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-3">
                  O Alerta Criminal é uma rede inclusiva projetada para proteger moradores, viajantes e turistas internacionais. O aplicativo é traduzido em tempo real em 7 idiomas principais.
                </p>
                <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/60 text-xs sm:text-sm text-slate-300 space-y-3 mb-3">
                  <div>
                    <p className="font-bold text-blue-400 mb-1 flex items-center gap-1.5">
                      <span>📍</span>
                      <span>No Topo do Mapa:</span>
                    </p>
                    <p className="leading-relaxed text-slate-300">
                      Toque no botão com a bandeira e sigla do país ativo (ex: <code className="bg-slate-900 px-1.5 py-0.5 rounded text-blue-300 text-xs font-mono font-semibold">[🇧🇷] PT</code>) localizado ao lado da barra de pesquisa para abrir a troca instantânea.
                    </p>
                  </div>
                  <div className="pt-2.5 border-t border-slate-700/60">
                    <p className="font-bold text-blue-400 mb-1 flex items-center gap-1.5">
                      <span>⚙️</span>
                      <span>No Perfil / Ajustes:</span>
                    </p>
                    <p className="leading-relaxed text-slate-300">
                      Acesse a aba <strong>Perfil</strong> &gt; <strong>Configurações</strong> &gt; <strong>Idioma</strong> para escolher sua língua de preferência a qualquer momento.
                    </p>
                  </div>
                </div>
                <h4 className="text-xs font-bold text-slate-300 mb-2 uppercase">Idiomas Suportados & Bandeiras em Alta Resolução:</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3 text-xs text-slate-300">
                  <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-800/40 border border-slate-700/40">
                    <FlagIcon code="br" size="xs" /> <span>Português (Brasil)</span>
                  </div>
                  <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-800/40 border border-slate-700/40">
                    <FlagIcon code="us" size="xs" /> <span>English (USA)</span>
                  </div>
                  <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-800/40 border border-slate-700/40">
                    <FlagIcon code="es" size="xs" /> <span>Español (España)</span>
                  </div>
                  <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-800/40 border border-slate-700/40">
                    <FlagIcon code="fr" size="xs" /> <span>Français (France)</span>
                  </div>
                  <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-800/40 border border-slate-700/40">
                    <FlagIcon code="it" size="xs" /> <span>Italiano (Italia)</span>
                  </div>
                  <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-800/40 border border-slate-700/40">
                    <FlagIcon code="in" size="xs" /> <span>हिन्दी (Hindi)</span>
                  </div>
                  <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-slate-800/40 border border-slate-700/40">
                    <FlagIcon code="sa" size="xs" /> <span>العربية (Arabic)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Filtros de Ocorrências & Mapa de Calor */}
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 flex gap-3 sm:gap-4 items-start">
              <div className="bg-blue-500/20 p-2 rounded-lg shrink-0 mt-1">
                <Filter size={20} className="text-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold mb-1 flex items-center gap-2 flex-wrap">
                  Filtros de Ocorrências & Mapa de Calor
                  <span className="text-xs font-normal text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20">
                    Ícone de Funil
                  </span>
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-3">
                  Localizado no topo superior direito do mapa (ao lado do seletor de idiomas), o botão de <strong>Funil</strong> abre um menu suspenso interativo para filtrar as ocorrências por tipo e ligar/desligar a camada da mancha criminal.
                </p>

                <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/60 text-sm text-slate-300 space-y-3 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500 ring-2 ring-slate-900 shrink-0" />
                    <span><strong>Indicador no Funil:</strong> O botão ganha borda azul brilhante e um ponto luminoso azul quando há qualquer filtro ativo.</span>
                  </div>

                  <div className="flex items-start gap-2 pt-2.5 border-t border-slate-700/60">
                    <span className="text-base shrink-0">🎯</span>
                    <div className="space-y-1 flex-1 min-w-0">
                      <strong className="text-blue-400 block">Botão de Enquadramento Inteligente no Topo:</strong>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Ao selecionar qualquer categoria, um <strong>botão flutuante</strong> surge no topo da tela com o total de ocorrências encontradas (ex: <code className="bg-slate-900 px-2 py-0.5 rounded text-red-400 text-xs font-mono font-bold select-text inline-flex items-center gap-1 border border-red-500/30">🔴 2 alertas exibidos • Ver no mapa 📍</code>).
                      </p>
                      <ul className="text-xs text-slate-300 space-y-1.5 list-disc pl-4 mt-1">
                        <li><strong>Toque no botão para enquadrar:</strong> O mapa calcula a abrangência de todos os alertas filtrados e ajusta a câmera suavemente, centralizando todos simultaneamente na tela com zoom perfeito.</li>
                        <li><strong>Efeito Radar / Beacon Pulsante:</strong> Os marcadores dos alertas ganham um anel azul luminoso pulsante e uma etiqueta de endereço para rápida identificação visual.</li>
                        <li><strong>Seletor Rápido Inferior:</strong> Uma gaveta flutuante lista os alertas encontrados (#1, #2...) com atalho <em>"Ver"</em> para abrir a ocorrência completa sem complicação no celular.</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <h4 className="text-xs font-bold text-slate-300 mb-2 uppercase">Categorias Disponíveis no Menu de Filtros:</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50 flex flex-col gap-1">
                    <span className="font-bold text-blue-400">Todos os Alertas</span>
                    <span className="text-slate-400">Visão global padrão. Exibe todas as ocorrências confirmadas na área visível do mapa.</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50 flex flex-col gap-1">
                    <span className="font-bold text-red-400">Roubo/Furto</span>
                    <span className="text-slate-400">Filtra exclusivamente assaltos a pedestres, roubo/furto de veículos, celulares, cargas e comércios.</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50 flex flex-col gap-1">
                    <span className="font-bold text-orange-400">Atividade Suspeita</span>
                    <span className="text-slate-400">Exibe indivíduos em atitude suspeita, veículos desconhecidos rondando ou pontos de emboscada.</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50 flex flex-col gap-1">
                    <span className="font-bold text-cyan-400">Zeladoria / Risco</span>
                    <span className="text-slate-400">Filtra postes apagados (ruas escuras), fios rompidos, bueiros abertos, mato alto e áreas de risco urbano.</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50 flex flex-col gap-1">
                    <span className="font-bold text-yellow-400">Vandalismo</span>
                    <span className="text-slate-400">Exibe pichações, destruição de patrimônio público, danos a pontos de ônibus e bens privados.</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50 flex flex-col gap-1">
                    <span className="font-bold text-slate-300">Outro</span>
                    <span className="text-slate-400">Demais ocorrências atípicas e comunicados de segurança comunitária.</span>
                  </div>
                </div>

                <div className="p-3 bg-purple-950/40 border border-purple-500/30 rounded-xl text-xs text-purple-200">
                  <div className="flex items-center gap-2 font-bold text-purple-300 mb-1">
                    <Flame size={16} className="text-purple-400 shrink-0" />
                    <span>Camada do Mapa de Calor (Mancha Térmica Criminal):</span>
                  </div>
                  <p className="text-purple-200/90 leading-relaxed mb-2">
                    Na parte inferior do menu do funil, toque em <strong>"Mapa de Calor"</strong> para ativar ou desativar a visualização térmica contínua. 
                  </p>
                  <ul className="space-y-1.5 list-disc pl-4 text-purple-200/80">
                    <li><strong>Com o Mapa de Calor ativado:</strong> As regiões com maior concentração e reincidência de perigo brilham com núcleos térmicos em degradê calibrado: <strong className="text-yellow-300">Amarelo (Atenção)</strong>, <strong className="text-orange-400">Laranja (Risco)</strong> e <strong className="text-red-400">Vermelho Intenso (Alto Perigo)</strong>, revelando imediatamente as manchas criminais da cidade.</li>
                    <li><strong>Com o Mapa de Calor desativado:</strong> O mapa fica despoluído, permitindo tocar confortavelmente nos pinos individuais para ver detalhes, fotos e vídeos de cada ocorrência.</li>
                  </ul>
                </div>

                <div className="mt-3 p-3 bg-slate-800/80 border border-slate-700/70 rounded-xl text-xs text-slate-300 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <span>💡</span>
                    <span>{t('tutorial.pinSyncTitle', 'Sincronia de Cores & Decaimento Temporal no Mapa:')}</span>
                  </div>
                  <p 
                    className="text-slate-400 leading-relaxed text-[11px]"
                    dangerouslySetInnerHTML={{ __html: t('tutorial.pinSyncDesc') }}
                  />
                </div>
              </div>
            </div>

            {/* 4. Botão SOS */}
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 flex gap-3 sm:gap-4 items-start">
              <div className="bg-red-500/20 p-2 rounded-lg shrink-0 mt-1">
                <ShieldAlert size={20} className="text-red-500" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between flex-wrap gap-2 mb-1.5">
                  <h3 className="text-white font-semibold text-base">Botão SOS (Emergência)</h3>
                  <span className="text-[11px] sm:text-xs font-bold text-red-400 bg-red-500/10 px-2.5 py-0.5 rounded-full border border-red-500/20">
                    Botão Ampliado • Toque Rápido
                  </span>
                </div>
                <p className="text-sm text-slate-400 leading-relaxed mb-3">
                  O botão de escudo vermelho no canto direito do mapa possui tamanho ampliado e anatômico para acesso imediato. Use-o <strong>apenas</strong> em caso de perigo real! Ao ser acionado:
                </p>
                <ul className="text-sm text-slate-400 space-y-2 list-disc pl-4">
                  <li>Inicia automaticamente a <strong>gravação de áudio do ambiente por 10 segundos</strong> com contagem regressiva visível na tela.</li>
                  <li>Gera uma página exclusiva de emergência com <strong>mapa ao vivo e player de áudio integrado</strong>.</li>
                  <li>Dispara mensagens imediatas com o link de localização e o áudio para os seus <strong>Contatos de Confiança</strong> via WhatsApp.</li>
                  <li>Permite compartilhar o próprio arquivo de áudio diretamente ou baixá-lo no celular para Boletim de Ocorrência.</li>
                  <li>Oferece um atalho de discagem rápida para ligação com a <strong>Polícia (190)</strong>.</li>
                </ul>

                <div className="mt-3.5 bg-red-950/30 p-3.5 rounded-xl border border-red-500/20 text-xs text-slate-300 space-y-1.5 select-text">
                  <p className="font-bold text-red-400 flex items-center gap-1.5">
                    <span>💡 Como o seu contato ouve o áudio:</span>
                  </p>
                  <p className="leading-relaxed text-slate-300">
                    Ao tocar em <strong>WhatsApp</strong> ao lado do contato, o aplicativo envia uma mensagem formatada contendo o link exclusivo{' '}
                    <code className="text-red-300 bg-red-950/80 px-2 py-0.5 rounded font-mono text-[11px] font-semibold break-words select-text border border-red-500/30 inline-block">
                      https://alertacriminal.com.br/sos/...
                    </code>
                    . O seu contato clica e ouve o áudio de 10 segundos na hora pelo navegador do celular, sem precisar baixar o app nem criar conta.
                  </p>
                </div>
              </div>
            </div>

            {/* 5. Modo Guardião & Camuflagem */}
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 flex gap-3 sm:gap-4 items-start">
              <div className="bg-blue-500/20 p-2 rounded-lg shrink-0 mt-1">
                <ShieldCheck size={20} className="text-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold mb-1">Modo Guardião & Camuflagem</h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-2">
                  Ideal para quando estiver voltando para casa, caminhando sozinho ou em transporte por aplicativo. O Modo Guardião monitora seu percurso contínuo.
                </p>
                <p className="text-sm text-slate-400 leading-relaxed mb-2">
                  Se você não confirmar que chegou bem ao destino dentro do tempo estipulado, o sistema enviará um aviso de alerta automático aos seus contatos cadastrados.
                </p>
                <p className="text-sm text-slate-300 leading-relaxed bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60">
                  <strong className="text-blue-400">Camuflagem de Tela:</strong> Toque no ícone de olho cortado durante o uso para transformar a tela em uma falsa pesquisa do Google, despistando olhares curiosos sem interromper a transmissão do GPS. Para destrancar: mantenha a tela pressionada por 2 segundos.
                </p>
              </div>
            </div>

            {/* 6. Aviso de Rastreamento (Regras de Ouro) */}
            <div className="bg-orange-500/10 p-3.5 sm:p-4 rounded-2xl border border-orange-500/30 flex gap-3 sm:gap-4 items-start">
              <div className="bg-orange-500/20 p-2 rounded-lg shrink-0 mt-1">
                <AlertTriangle size={20} className="text-orange-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-orange-400 font-semibold mb-2">Como manter o rastreio ativo?</h3>
                <p className="text-sm text-slate-300 leading-relaxed mb-3">
                  Para que o SOS e o Modo Guardião funcionem sem cortes (já que o sistema operacional pode suspender o GPS para economizar carga), siga as 3 regras de ouro:
                </p>
                <ul className="text-sm text-slate-300 space-y-3 list-decimal pl-4">
                  <li><strong>Não minimize o app:</strong> Deixe-o aberto na tela. O aplicativo impede que a tela se apague sozinha. Se precisar esconder, ative a <strong>Camuflagem</strong>.</li>
                  <li><strong>Localização Precisa:</strong> Garanta que a permissão de GPS esteja como "Sempre" ou "Durante o uso" com <strong>Alta Precisão</strong> ativada.</li>
                  <li><strong>Economia de Energia:</strong> Desative a "Economia de Bateria" do celular durante o trajeto, pois ela desliga o chip GPS.</li>
                </ul>
              </div>
            </div>

            {/* 7. Modo Pânico (Tela Escura Anti-Assalto) */}
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 flex gap-3 sm:gap-4 items-start">
              <div className="bg-yellow-500/20 p-2 rounded-lg shrink-0 mt-1">
                <Moon size={20} className="text-yellow-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold mb-1">Modo Pânico (Tela Escura Anti-Assalto)</h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-3">
                  Acesse pelo botão de <strong>Lua (🌙)</strong> no menu ou no mapa. Se você for abordado ou forçado a entregar o celular desbloqueado, ative-o imediatamente.
                </p>
                <ul className="text-sm text-slate-400 space-y-2 list-disc pl-4 mb-3">
                  <li>A tela fica <strong>totalmente preta e bloqueada</strong>, simulando que o aparelho está desligado ou travado, protegendo seus dados e aplicativos bancários.</li>
                  <li><strong>SOS Secreto:</strong> Com a tela preta ativada, dê <strong>3 toques rápidos</strong> em qualquer lugar da tela ou <strong>chacoalhe o celular</strong> com firmeza para acionar o SOS silenciosamente para seus contatos.</li>
                  <li><strong>Como sair do Modo Pânico:</strong> Dê dois toques rápidos exatamente no canto superior direito da tela.</li>
                </ul>
              </div>
            </div>

            {/* 8. Zeladoria e Riscos Ambientais */}
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 flex gap-3 sm:gap-4 items-start">
              <div className="bg-cyan-500/20 p-2 rounded-lg shrink-0 mt-1">
                <Wrench size={20} className="text-cyan-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold mb-1">Zeladoria & Riscos Ambientais (🚧)</h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-2">
                  Segurança pública também depende de prevenção urbana. Reportar riscos estruturais é tão importante quanto relatar assaltos:
                </p>
                <ul className="text-sm text-slate-400 space-y-2 list-disc pl-4 mb-2">
                  <li><strong>Iluminação pública defeituosa:</strong> Ruas escuras e postes apagados atraem criminosos e favorecem emboscadas.</li>
                  <li><strong>Mato alto e entulho:</strong> Escondem suspeitos e bloqueiam visibilidade.</li>
                  <li><strong>Buracos e áreas alagadas:</strong> Impedem o tráfego seguro de pedestres, ciclistas e veículos de emergência.</li>
                  <li><strong>Fios caídos ou rompidos:</strong> Risco iminente de choque e cortes de energia.</li>
                </ul>
                <p className="text-xs text-cyan-300/80">
                  Marque esses pontos no mapa para alertar a comunidade e gerar dados para cobrança de melhorias públicas.
                </p>
              </div>
            </div>

            {/* 9. Contatos de Confiança */}
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 flex gap-3 sm:gap-4 items-start">
              <div className="bg-emerald-500/20 p-2 rounded-lg shrink-0 mt-1">
                <PhoneCall size={20} className="text-emerald-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold mb-1">Contatos de Confiança</h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-2">
                  Acesse pelo menu lateral ou Perfil na seção <strong>"Contatos de Confiança"</strong>. Cadastre até 5 parentes ou amigos próximos com telefone de WhatsApp.
                </p>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Em qualquer situação de risco (SOS ou atraso no Guardião), essas pessoas são notificadas imediatamente com o link para acompanhar sua localização ao vivo.
                </p>
              </div>
            </div>

            {/* 10. Grupos Privados */}
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 flex gap-3 sm:gap-4 items-start">
              <div className="bg-purple-500/20 p-2 rounded-lg shrink-0 mt-1">
                <Lock size={20} className="text-purple-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold mb-1">Grupos Privados (Redes de Vizinhança)</h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-2">
                  Crie ou participe de Redes Privadas para a sua rua, vizinhança protegida, condomínio ou família através de códigos de convite seguros.
                </p>
                <p className="text-sm text-slate-400 leading-relaxed">
                  <strong>Trava de Privacidade:</strong> Alertas publicados como Privados aparecem com o ícone de cadeado (🔒) e <strong>só podem ser visualizados pelos membros daquele grupo</strong>, garantindo total sigilo. Eles nunca aparecem no feed público geral.
                </p>
              </div>
            </div>

            {/* 11. Botão Reportar */}
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 flex gap-3 sm:gap-4 items-start">
              <div className="bg-blue-500/20 p-2 rounded-lg shrink-0 mt-1">
                <Plus size={20} className="text-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold mb-1">Botão Reportar (Sinal de +)</h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-3">
                  O grande botão azul central na barra inferior. Presenciou algo ou foi vítima? Ajude outras pessoas:
                </p>
                <ul className="text-sm text-slate-400 space-y-2 list-disc pl-4 mb-3">
                  <li>Escolha o tipo: Roubo/Furto, Atividade Suspeita, Zeladoria/Risco ou Vandalismo.</li>
                  <li>
                    Adicione fotos e vídeos: use <strong>"Tirar Foto"</strong> (abre a câmera fotográfica), <strong>"Gravar Vídeo"</strong> (abre a câmera para filmagem direta no local) ou anexe arquivos da sua galeria.
                  </li>
                  <li>Defina a visibilidade: <strong>Alerta Público</strong> (para todos) ou restrito a um <strong>Grupo Privado</strong>.</li>
                  <li><strong>GPS Inteligente:</strong> Puxa automaticamente sua posição exata com cálculo de precisão.</li>
                </ul>
                <div className="p-3 bg-slate-800/70 border border-slate-700 rounded-xl text-xs text-slate-300">
                  <span className="font-bold text-blue-400 block mb-1">Dica de Correção:</span>
                  Se você enviar um alerta com informações trocadas ou categoria errada, vá na aba <strong>Feed</strong>, localize o seu reporte e toque no botão <strong>"Corrigir"</strong>.
                </div>
              </div>
            </div>

            {/* 12. Censurar Rostos e Placas (Desfoque de Fotos e Vídeos com IA) */}
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 flex gap-3 sm:gap-4 items-start">
              <div className="bg-blue-500/20 p-2 rounded-lg shrink-0 mt-1">
                <Droplet size={20} className="text-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold mb-1 flex items-center gap-2 flex-wrap">
                  Censurar Rostos e Placas (Fotos e Vídeos com IA)
                  <span className="text-xs font-normal text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20">
                    Privacidade & LGPD
                  </span>
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-3">
                  Ao anexar qualquer <strong>foto ou vídeo</strong> (gravado na hora com a câmera ou escolhido da galeria) ao reportar uma ocorrência, o <strong>Editor de Privacidade</strong> abre automaticamente na sua tela antes do envio para proteção imediata da identidade.
                </p>

                <div className="p-3 bg-blue-950/40 border border-blue-500/30 rounded-xl text-xs text-blue-200 mb-4 space-y-1.5">
                  <p className="font-bold text-blue-300 flex items-center gap-1.5">
                    🛡️ Por que usar o desfoque?
                  </p>
                  <p className="text-slate-300 leading-relaxed">
                    Protege a identidade e a integridade de <strong>vítimas, testemunhas, pedestres e crianças</strong> que estejam no local, além de cobrir <strong>placas de viaturas policiais ou veículos particulares</strong> de moradores para evitar qualquer risco de represálias e cumprir as exigências da LGPD e do direito de imagem.
                  </p>
                </div>

                <div className="space-y-4">
                  {/* Bloco 1: Fotos */}
                  <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/70">
                    <h4 className="text-xs font-bold text-blue-400 mb-2 uppercase flex items-center gap-1.5">
                      <Camera size={14} />
                      <span>1. Em Fotografias (Pincel Manual com o Dedo):</span>
                    </h4>
                    <ul className="text-sm text-slate-300 space-y-1.5 list-disc pl-4">
                      <li><strong>Passe o dedo ou arraste o mouse:</strong> Deslize sobre os rostos ou placas na tela. A área é censurada instantaneamente.</li>
                      <li><strong>Tamanho do Desfoque:</strong> Ajuste o slider para aumentar a espessura do traço ou reduzi-la para detalhes menores.</li>
                      <li><strong>Botão Desfazer (↩️):</strong> Desfaz o último traço caso tenha borrado uma área incorreta por engano.</li>
                    </ul>
                  </div>

                  {/* Bloco 2: Vídeos */}
                  <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/70">
                    <h4 className="text-xs font-bold text-indigo-400 mb-2 uppercase flex items-center gap-1.5">
                      <Video size={14} />
                      <span>2. Em Vídeos (Desfoque Automático em Tempo Real & Tarja):</span>
                    </h4>
                    <ul className="text-sm text-slate-300 space-y-2 list-disc pl-4">
                      <li>
                        <strong>Gravação Direta ou Anexo:</strong> Toque em <em>"Gravar Vídeo"</em> para acionar a filmadora nativa do celular no local ou <em>"Anexar Vídeo"</em> para escolher filmagens pré-existentes. O editor abre automaticamente.
                      </li>
                      <li>
                        <strong>Rastreamento Facial Automático:</strong> Detecta e desfoca automaticamente todos os rostos em movimento quadro a quadro ao longo da gravação. Possui <strong>margem ampliada de +35%</strong> para cobrir cabeça, orelhas e queixo mesmo em movimentos bruscos.
                      </li>
                      <li>
                        <strong>Intensidades Rápidas:</strong> Escolha entre <strong>Médio (20px)</strong>, <strong>Forte (35px)</strong> ou <strong>Tarja Preta</strong> (censura sólida total).
                      </li>
                      <li>
                        <strong>Área / Tarja Manual (Placas e Veículos):</strong> Na aba <em>"Área / Tarja"</em>, toque em qualquer ponto do vídeo para fixar uma máscara sobre placas de viaturas ou carros particulares, motos ou letreiros, escolhendo o tamanho desejado (Pequeno, Médio, Grande).
                      </li>
                      <li>
                        <strong>Comparador "Antes e Depois" (👁️):</strong> Alterne instantaneamente entre o vídeo original e o censurado com um toque para certificar a proteção antes de salvar.
                      </li>
                      <li>
                        <strong>Extrair Foto do Vídeo (📸):</strong> Pause no frame ideal e extraia uma fotografia estática de alta definição para aplicar o pincel manual com os dedos.
                      </li>
                      <li>
                        <strong>Processamento 100% Seguro no Aparelho & LGPD:</strong> Todo o processamento do vídeo com áudio protegido ocorre diretamente no seu próprio celular ou computador. O vídeo original sem censura <strong>nunca é enviado para servidores nem para a nuvem</strong>, garantindo sigilo absoluto.
                      </li>
                    </ul>
                  </div>

                  {/* Bloco 3: Player no Feed e Mapa */}
                  <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/70">
                    <h4 className="text-xs font-bold text-emerald-400 mb-2 uppercase flex items-center gap-1.5">
                      <Sparkles size={14} />
                      <span>3. Visualização em Tela Cheia no Feed e Mapa:</span>
                    </h4>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      Ao tocar em qualquer vídeo ou foto anexada nas postagens do feed ou nas ocorrências do mapa, o aplicativo abre um <strong>reprodutor multimídia em tela cheia</strong> com controles de reprodução (Play/Pause), áudio sincronizado e botão de download seguro.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 13. Rotas Seguras & Navegação Guiada */}
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 flex gap-3 sm:gap-4 items-start">
              <div className="bg-indigo-500/20 p-2 rounded-lg shrink-0 mt-1">
                <Route size={20} className="text-indigo-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold mb-1 flex items-center gap-2 flex-wrap">
                  Rotas Seguras & Navegação no Mapa
                  <span className="text-xs font-normal text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
                    Tela Cheia • 4 Modos • Guia 3D no App
                  </span>
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-3">
                  Acesse pela aba <strong>Rotas</strong> (menu inferior) ou toque em <strong>"Traçar Rota Segura"</strong> (na Linha Guia do mapa ou dentro de qualquer ocorrência). Ao entrar em Rotas, a <strong>barra inferior desaparece automaticamente</strong> para ampliar a visão do mapa — toque na seta <strong>←</strong> no topo quando quiser voltar. O aplicativo prioriza o trajeto com menor exposição a alertas e guia você dentro do próprio mapa.
                </p>

                <div className="space-y-3">
                  {/* Bloco 1: Busca & 4 Meios de Locomoção */}
                  <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/70">
                    <h4 className="text-xs font-bold text-blue-400 mb-2 uppercase flex items-center gap-1.5">
                      <Car size={14} />
                      <span>1. Busca de Destino &amp; 4 Meios de Locomoção (Topo):</span>
                    </h4>
                    <ul className="text-sm text-slate-300 space-y-1.5 list-disc pl-4">
                      <li><strong>Campo "Para onde vamos?":</strong> Digite o endereço desejado com autocompletar inteligente e toque no botão <strong>✕</strong> para limpar a busca rapidamente.</li>
                      <li><strong>Seletor Carro · Moto · Bike · A pé:</strong> Logo abaixo da busca, escolha como você vai se deslocar. O app adapta o traçado (vias viárias, ritmo urbano de moto, ciclovias ou vias de pedestres), o tempo estimado, o zoom da câmera e a sensibilidade de recálculo.</li>
                    </ul>
                  </div>

                  {/* Bloco 2: Comparação de Rotas, Risco & Minimizar */}
                  <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/70">
                    <h4 className="text-xs font-bold text-emerald-400 mb-2 uppercase flex items-center gap-1.5">
                      <ShieldCheck size={14} />
                      <span>2. Comparação de Rotas, Níveis de Risco &amp; Painel Flexível:</span>
                    </h4>
                    <ul className="text-sm text-slate-300 space-y-1.5 list-disc pl-4 mb-3">
                      <li><strong>Cartões Comparativos:</strong> Alterne entre <strong>Rota Segura</strong> (verde), <strong>Alternativa 2</strong> (laranja) e <strong>Alternativa 3</strong> (azul) para comparar tempo, distância e quantidade de alertas próximos em cada trajeto.</li>
                      <li><strong>Botão "Minimizar para ver mapa" / "Ver opções de rota":</strong> Recolhe o painel inferior para liberar mais de 75% da tela e deixar você explorar o mapa com conforto sem perder o botão rápido <strong>Navegar</strong>.</li>
                    </ul>
                    <div className="p-2.5 bg-amber-950/30 border border-amber-500/30 rounded-lg text-xs text-amber-100/90 leading-relaxed">
                      <strong className="text-amber-300 block mb-0.5">💡 Por que a "Rota Segura" pode exibir "Risco moderado"?</strong>
                      <em>Rota Segura</em> identifica o trajeto menos arriscado entre as alternativas encontradas. Se ainda existirem de <strong>1 a 3 alertas inevitáveis</strong> próximos às vias do caminho, o indicador mostra <strong>Risco moderado</strong> (em vez de <strong>Baixo risco</strong> para 0 alertas ou <strong>Risco elevado</strong> para 4+ alertas) para manter total transparência com você.
                    </div>
                  </div>

                  {/* Bloco 3: Navegação 3D Passo a Passo dentro do App */}
                  <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/70">
                    <h4 className="text-xs font-bold text-indigo-400 mb-2 uppercase flex items-center gap-1.5">
                      <Navigation size={14} />
                      <span>3. Navegação 3D Passo a Passo no Próprio App:</span>
                    </h4>
                    <ul className="text-sm text-slate-300 space-y-1.5 list-disc pl-4">
                      <li><strong>Botão "Iniciar Navegação":</strong> Ativa o guia em tempo real dentro do próprio Alerta Criminal, inclinando o mapa em perspectiva 3D acompanhando o sentido do seu deslocamento.</li>
                      <li><strong>Banner Superior de Manobra &amp; Voz (<Volume2 size={12} className="inline mx-0.5 text-blue-400" />):</strong> Exibe distância até a próxima curva, ícone direcional, rua atual e botão para ativar ou silenciar a <strong>orientação por voz em português</strong>.</li>
                      <li><strong>Avisos de Risco ao Vivo &amp; Recálculo Automático:</strong> Ao se aproximar (cerca de 250 m) de uma ocorrência à frente, um cartão amarelo alerta sobre o perigo em tempo real. Se você sair do trajeto, a rota é recalculada automaticamente.</li>
                      <li><strong>Barra Inferior Ativa:</strong> Mostra tempo restante, distância, horário previsto de chegada, nível de risco e o botão <strong>Encerrar</strong> (ou <strong>Concluir</strong> em verde ao chegar ao destino).</li>
                    </ul>
                  </div>

                  {/* Bloco 4: Botões do Mapa & Pinos Padronizados */}
                  <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/70">
                    <h4 className="text-xs font-bold text-cyan-400 mb-2 uppercase flex items-center gap-1.5">
                      <Maximize2 size={14} />
                      <span>4. Botões Flutuantes do Mapa &amp; Pinos Padronizados:</span>
                    </h4>
                    <ul className="text-sm text-slate-300 space-y-1.5 list-disc pl-4">
                      <li><strong>Tela Cheia Automática (Sem Barra Inferior):</strong> O menu inferior oculta sozinho ao abrir Rotas Seguras para dar mais área útil ao mapa. Para sair da tela de rotas, basta tocar na seta <strong>←</strong> no canto superior esquerdo.</li>
                      <li><strong>Canto Inferior Esquerdo — "Enquadrar" / "Visão geral":</strong> Ajusta a câmera para mostrar o trajeto inteiro da origem até o destino em um toque.</li>
                      <li><strong>Canto Inferior Direito — Pânico (🌙), S.O.S (🚨) e Mira GPS (🎯):</strong> Mantêm o mesmo tamanho e funções do Mapa principal. Se você arrastar o mapa durante a navegação, o botão <strong>Mira GPS</strong> pulsa com borda azul para permitir <strong>Recentrar</strong> imediatamente.</li>
                      <li><strong>Pinos Idênticos ao Mapa Principal:</strong> Seguem exatamente as mesmas cores por categoria e a regra de 24 horas (vivos se recentes, cinza se históricos). Toque em qualquer pino no caminho para ler o resumo da ocorrência sem perder a rota.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* 14. Feed da Comunidade */}
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 flex gap-3 sm:gap-4 items-start">
              <div className="bg-green-500/20 p-2 rounded-lg shrink-0 mt-1">
                <Users size={20} className="text-green-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold mb-1">Feed da Comunidade (Rede Comunitária)</h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-3">
                  A linha do tempo do seu bairro com alertas em tempo real, comentários e mídias.
                </p>
                <ul className="text-sm text-slate-400 space-y-2 list-disc pl-4 mb-3">
                  <li><strong>Abas de Navegação:</strong> Alterne facilmente entre <strong>🚨 Alertas Públicos</strong> e <strong>🔒 Redes Privadas</strong> dos seus grupos.</li>
                  <li><strong>Reprodutor de Mídias em Tela Cheia:</strong> Toque nas fotos ou vídeos para assistir com áudio, controles e opção de download.</li>
                  <li><strong>Botão "Ver no mapa":</strong> Toque nele em qualquer publicação para ir diretamente até a coordenada exata da ocorrência.</li>
                  <li><strong>Selo "Verificado":</strong> Outros moradores podem confirmar alertas reais. Quando acumula confirmações, o reporte ganha o selo verde oficial de autenticidade contra trotes.</li>
                </ul>
              </div>
            </div>

            {/* 15. Precisão de GPS */}
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 flex gap-3 sm:gap-4 items-start">
              <div className="bg-blue-500/20 p-2 rounded-lg shrink-0 mt-1">
                <Crosshair size={20} className="text-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold mb-1">Precisão da Localização (Celular vs PC)</h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-2">
                  O Alerta Criminal oferece máxima eficácia em smartphones:
                </p>
                <ul className="text-sm text-slate-400 space-y-2 list-disc pl-4 mb-2">
                  <li><strong>No Celular:</strong> Possui antena GNSS/GPS dedicada. Mantenha a "Localização de Alta Precisão" ativa para localização milimétrica.</li>
                  <li><strong>No Computador (PC/Notebook):</strong> PCs não possuem antena GPS e estimam a localização pela rede de internet, podendo apresentar divergências de bairro.</li>
                </ul>
                <p className="text-xs text-slate-300 bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60">
                  <strong className="text-blue-400">Dica para PC:</strong> Se estiver no computador e a localização estiver imprecisa, use a barra de busca de endereço no mapa ou arraste o pino manualmente ao reportar!
                </p>
              </div>
            </div>

            {/* 16. Pontos e Níveis */}
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 flex gap-3 sm:gap-4 items-start">
              <div className="bg-yellow-500/20 p-2 rounded-lg shrink-0 mt-1">
                <Award size={20} className="text-yellow-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold mb-1">Pontos (XP) & Selo de Verificado</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Ganhe experiência ao colaborar com a comunidade: criando reportes verídicos, confirmando ocorrências de vizinhos ou convidando moradores. Ao alcançar o Nível Ouro (500 XP), você desbloqueia o <strong>Selo de Verificado Oficial</strong> no seu perfil, concedendo máxima relevância aos seus alertas!
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bloco de Instalação (PWA) */}
        <div className="bg-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-blue-500/20 text-blue-400 rounded-xl">
              <Download size={24} />
            </div>
            <h2 className="text-xl font-bold text-white">Como Instalar o Aplicativo (PWA)</h2>
          </div>
          <p className="text-slate-300 text-sm mb-6 leading-relaxed">
            O Alerta Criminal é um Web App Progressivo (PWA). Você pode instalá-lo diretamente pelo navegador sem consumir a memória pesada de lojas de aplicativos!
          </p>
          
          <div className="space-y-4">
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50">
              <h3 className="text-white font-semibold flex items-center gap-2 mb-2">
                <Smartphone size={18} className="text-green-400"/> No Android (Google Chrome)
              </h3>
              <ol className="text-sm text-slate-400 space-y-2 list-decimal list-inside">
                <li>
                  Abra o site oficial{' '}
                  <a
                    href="https://alertacriminal.com.br/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:text-blue-300 font-mono font-bold select-text underline decoration-blue-500/50 underline-offset-2"
                  >
                    https://alertacriminal.com.br/
                  </a>{' '}
                  no Chrome.
                </li>
                <li>Toque no menu de <strong>três pontinhos (⋮)</strong> no canto superior direito.</li>
                <li>Toque em <strong>"Instalar aplicativo"</strong> ou "Adicionar à tela inicial".</li>
                <li>Confirme. O ícone oficial do Escudo aparecerá junto aos seus aplicativos!</li>
              </ol>
            </div>
            
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50">
              <h3 className="text-white font-semibold flex items-center gap-2 mb-2">
                <Smartphone size={18} className="text-blue-400"/> No iPhone / iPad (Safari)
              </h3>
              <ol className="text-sm text-slate-400 space-y-2 list-decimal list-inside">
                <li>Abra o site no navegador <strong>Safari</strong>.</li>
                <li>Toque no botão central de <strong>Compartilhar</strong> (quadrado com seta para cima).</li>
                <li>Role a lista para baixo e toque em <strong>"Adicionar à Tela de Início"</strong>.</li>
                <li>Toque em Adicionar no topo direito. Pronto!</li>
              </ol>
            </div>
            
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50">
              <h3 className="text-white font-semibold flex items-center gap-2 mb-2">
                <Monitor size={18} className="text-slate-300"/> No Computador (Chrome / Edge)
              </h3>
              <ol className="text-sm text-slate-400 space-y-2 list-decimal list-inside">
                <li>Acesse pelo Google Chrome ou Microsoft Edge.</li>
                <li>Na barra de endereços (ao lado da estrela/link), clique no ícone de <strong>instalação (computador com seta para baixo)</strong>.</li>
                <li>Clique em Instalar. O app abrirá em uma janela nativa independente.</li>
              </ol>
            </div>
          </div>
        </div>

        {/* Bloco de Atualização, Cache & Notificações no Ícone */}
        <div className="bg-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-indigo-500/20 text-indigo-400 rounded-xl">
              <RefreshCw size={24} />
            </div>
            <h2 className="text-xl font-bold text-white">Atualização do App &amp; Notificações no Ícone</h2>
          </div>
          <p className="text-slate-300 text-sm mb-5 leading-relaxed">
            Mantenha o aplicativo sempre na versão mais recente e receba indicadores visuais no ícone do celular quando chegarem novos alertas.
          </p>

          <div className="space-y-4">
            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 flex gap-3 sm:gap-4 items-start">
              <div className="bg-blue-500/20 p-2 rounded-lg shrink-0 mt-1">
                <RefreshCw size={18} className="text-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold mb-1 flex items-center gap-2 flex-wrap">
                  Limpar Cache e Atualizar App
                  <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                    Sem perder o login
                  </span>
                </h3>
                <ul className="text-sm text-slate-400 space-y-1.5 list-disc pl-4">
                  <li><strong>Banner Automático:</strong> Quando uma nova versão estiver pronta, toque em <code className="bg-slate-950 px-1.5 py-0.5 rounded text-blue-300 text-xs font-mono font-bold">Limpar Cache e Atualizar</code> no aviso superior.</li>
                  <li><strong>Atualização Manual:</strong> Acesse <strong>Perfil &gt; Configurações &gt; Limpar Cache e Atualizar App</strong> para limpar caches antigos do navegador e carregar os recursos novos imediatamente, mantendo sua conta conectada.</li>
                </ul>
              </div>
            </div>

            <div className="bg-slate-900/50 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 flex gap-3 sm:gap-4 items-start">
              <div className="bg-amber-500/20 p-2 rounded-lg shrink-0 mt-1">
                <Bell size={18} className="text-amber-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold mb-1">Notificações Push &amp; Ponto/Badge no Ícone</h3>
                <ul className="text-sm text-slate-400 space-y-1.5 list-disc pl-4">
                  <li><strong>Sincronização Automática:</strong> Quando o app estiver <strong>instalado na tela inicial (PWA)</strong> e receber alertas ou avisos, o sistema exibe o ponto ou contador numérico no ícone e limpa automaticamente ao abrir o aplicativo.</li>
                  <li><strong>Configuração no Android:</strong> Caso o ponto não apareça na tela inicial, abra <em>Configurações do celular &gt; Notificações</em>, ative <strong>Pontos nos ícones dos apps</strong> e confirme se as notificações do Alerta Criminal e do Chrome estão permitidas.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Bloco de Compartilhamento */}
        <div className="bg-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-green-500/20 text-green-400 rounded-xl">
              <Share2 size={24} />
            </div>
            <h2 className="text-xl font-bold text-white">Como Compartilhar Oficialmente</h2>
          </div>
          <p className="text-slate-300 text-sm mb-4 leading-relaxed">
            Multiplique a segurança da sua rua e bairro convidando vizinhos e familiares para a rede.
          </p>

          {/* Cartão de Cópia Rápida do Link Oficial */}
          <div className="bg-slate-900/80 p-3 sm:p-4 rounded-2xl border border-slate-700/80 mb-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950 p-3 rounded-xl border border-slate-800 overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 min-w-0 flex-1">
                <span className="text-[11px] sm:text-xs text-slate-400 shrink-0 font-semibold uppercase sm:normal-case tracking-wider sm:tracking-normal">
                  Link Oficial:
                </span>
                <a
                  href="https://alertacriminal.com.br/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs sm:text-sm text-emerald-400 font-bold hover:underline select-text min-w-0 inline-flex items-center gap-1.5 max-w-full"
                >
                  <span className="break-all">https://alertacriminal.com.br/</span>
                  <ExternalLink size={12} className="opacity-60 shrink-0" />
                </a>
              </div>
              <button
                onClick={() => handleCopyLink('https://alertacriminal.com.br/')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold rounded-lg transition-all shadow-md shrink-0 cursor-pointer"
                title="Copiar link oficial"
              >
                {copiedLink ? (
                  <>
                    <Check size={14} className="text-white" />
                    <span>Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy size={14} />
                    <span>Copiar Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <ul className="text-sm text-slate-400 space-y-3">
            <li className="flex items-start gap-2">
              <ChevronRight size={16} className="text-green-500 shrink-0 mt-0.5" />
              <span className="select-text leading-relaxed">
                <strong>No WhatsApp:</strong> Cole o link oficial no grupo da sua rua ou família e <strong>aguarde de 2 a 3 segundos</strong> antes de tocar em enviar. A imagem oficial do nosso Escudo e o resumo do app carregarão automaticamente na miniatura!
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ChevronRight size={16} className="text-blue-500 shrink-0 mt-0.5" />
              <span className="select-text leading-relaxed">
                <strong>No Facebook e Redes:</strong> Compartilhe no seu perfil, grupos de bairro ou envie via Messenger para expandir a rede de vigilância comunitária.
              </span>
            </li>
          </ul>
        </div>

        {/* Bloco de Idiomas Internacionais */}
        <div className="bg-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-blue-500/20 text-blue-400 rounded-xl">
              <Globe size={24} />
            </div>
            <h2 className="text-xl font-bold text-white">Versões em Outros Idiomas</h2>
          </div>
          <p className="text-slate-300 text-sm mb-4 leading-relaxed">
            O Alerta Criminal disponibiliza páginas de instruções otimizadas para turistas, residentes e motores de busca globais em 7 idiomas principais:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <Link to="/como-usar" className="p-3 bg-slate-900 hover:bg-slate-700/60 transition-all rounded-xl border border-slate-700 text-sm text-white font-medium flex items-center gap-2.5">
              <FlagIcon code="br" size="sm" />
              <span>Português</span>
            </Link>
            <Link to="/en/how-to-use" className="p-3 bg-slate-900 hover:bg-slate-700/60 transition-all rounded-xl border border-slate-700 text-sm text-white font-medium flex items-center gap-2.5">
              <FlagIcon code="us" size="sm" />
              <span>English</span>
            </Link>
            <Link to="/es/como-usar" className="p-3 bg-slate-900 hover:bg-slate-700/60 transition-all rounded-xl border border-slate-700 text-sm text-white font-medium flex items-center gap-2.5">
              <FlagIcon code="es" size="sm" />
              <span>Español</span>
            </Link>
            <Link to="/fr/comment-utiliser" className="p-3 bg-slate-900 hover:bg-slate-700/60 transition-all rounded-xl border border-slate-700 text-sm text-white font-medium flex items-center gap-2.5">
              <FlagIcon code="fr" size="sm" />
              <span>Français</span>
            </Link>
            <Link to="/it/come-usare" className="p-3 bg-slate-900 hover:bg-slate-700/60 transition-all rounded-xl border border-slate-700 text-sm text-white font-medium flex items-center gap-2.5">
              <FlagIcon code="it" size="sm" />
              <span>Italiano</span>
            </Link>
            <Link to="/hi/kaise-upyog-kare" className="p-3 bg-slate-900 hover:bg-slate-700/60 transition-all rounded-xl border border-slate-700 text-sm text-white font-medium flex items-center gap-2.5">
              <FlagIcon code="in" size="sm" />
              <span>हिन्दी</span>
            </Link>
            <Link to="/ar/kayfiat-alastikhdam" className="p-3 bg-slate-900 hover:bg-slate-700/60 transition-all rounded-xl border border-slate-700 text-sm text-white font-medium flex items-center gap-2.5">
              <FlagIcon code="sa" size="sm" />
              <span>العربية</span>
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
