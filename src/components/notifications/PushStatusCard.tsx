import React from 'react';
import { BellRing, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { PushStatusInfo } from '../../utils/appBadgeUtils';

interface PushStatusCardProps {
  pushStatus: PushStatusInfo;
  isPushSettingEnabled: boolean;
}

export function PushStatusCard({ pushStatus, isPushSettingEnabled }: PushStatusCardProps) {
  const isFullyActive = pushStatus.status === 'supported-active' && isPushSettingEnabled;

  if (pushStatus.status === 'iframe-blocked') {
    return (
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3.5 flex items-start gap-3">
        <Info className="text-amber-400 shrink-0 mt-0.5" size={18} />
        <p className="text-xs text-amber-200 leading-relaxed">
          Para ativar as notificações neste celular, abra o <strong>Alerta Criminal instalado</strong> na tela inicial (ou fora desta visualização prévia).
        </p>
      </div>
    );
  }

  if (pushStatus.status === 'permission-denied') {
    return (
      <div className="bg-red-500/10 border border-red-500/40 rounded-2xl p-3.5 flex items-start gap-3">
        <ShieldAlert className="text-red-400 shrink-0 mt-0.5" size={18} />
        <div className="text-xs text-red-200 leading-relaxed space-y-1">
          <p className="font-bold text-red-300">Notificações bloqueadas neste aparelho</p>
          <p>
            No celular, acesse <strong>Configurações &gt; Aplicativos &gt; Alerta Criminal &gt; Notificações</strong> e ative <strong>Permitir notificações</strong> e <strong>Selos nos ícones</strong>.
          </p>
        </div>
      </div>
    );
  }

  if (isFullyActive) {
    return (
      <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-3.5 flex items-start gap-3">
        <CheckCircle2 className="text-emerald-400 shrink-0 mt-0.5" size={18} />
        <div className="text-xs text-emerald-100/90 leading-relaxed space-y-1">
          <p className="font-bold text-emerald-300">Push ativo neste aparelho</p>
          <p className="text-slate-300">
            Em celulares Samsung/Android, a bolinha ou número no ícone aparece sempre que houver uma notificação ativa na barra superior (verifique se <strong>Selos nos ícones</strong> está ligado nas configurações do Android).
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-3.5 flex items-start gap-3">
      <BellRing className="text-blue-400 shrink-0 mt-0.5" size={18} />
      <p className="text-xs text-blue-100/90 leading-relaxed">
        Este aparelho ainda não autorizou alertas em segundo plano. Ligue a chave <strong>Notificações Push (Celular)</strong> abaixo para receber avisos na barra e no ícone do app.
      </p>
    </div>
  );
}
