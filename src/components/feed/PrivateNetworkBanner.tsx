import React from 'react';
import { Lock, Plus, Shield, ArrowRight, Users, AlertTriangle, MessageSquare } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface PrivateNetworkBannerProps {
  userGroups: any[];
  selectedGroupId: string;
  onSelectGroup: (groupId: string) => void;
  currentSelectedGroup: any;
  isRTL: boolean;
  onNavigate: (path: string) => void;
}

export function PrivateNetworkBanner({
  userGroups,
  selectedGroupId,
  onSelectGroup,
  currentSelectedGroup,
  isRTL,
  onNavigate,
}: PrivateNetworkBannerProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-3 animate-in fade-in">
      {userGroups.length === 0 ? (
        <div className="bg-slate-800/90 border border-indigo-500/30 rounded-2xl p-6 text-center shadow-lg">
          <div className="w-14 h-14 bg-indigo-500/10 text-indigo-400 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-indigo-500/20">
            <Lock size={26} />
          </div>
          <h3 className="text-white font-bold text-base mb-1.5">
            {t('feed.privateCircles', 'Círculos de Confiança Privados')}
          </h3>
          <p className="text-slate-400 text-xs leading-relaxed max-w-xs mx-auto mb-5">
            {t('feed.noGroupsDesc', 'Você ainda não faz parte de nenhuma rede privada. Crie um grupo para sua rua ou condomínio, ou entre com o código de um vizinho.')}
          </p>
          <button
            onClick={() => onNavigate('/groups')}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors shadow-sm cursor-pointer"
          >
            <Plus size={16} /> {t('feed.createOrJoinGroup', 'Criar ou Entrar em um Grupo')}
          </button>
        </div>
      ) : (
        <div className="bg-slate-800/80 p-3.5 rounded-2xl border border-indigo-500/30 flex flex-col gap-2.5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                <Shield size={14} className="text-indigo-400" />
                {t('feed.yourNetwork', 'Sua Rede:')}
              </span>
              {userGroups.length > 1 ? (
                <select
                  value={selectedGroupId}
                  onChange={(e) => onSelectGroup(e.target.value)}
                  className="bg-slate-900 border border-indigo-500/40 text-white text-xs font-bold rounded-lg px-2.5 py-1 outline-none cursor-pointer"
                >
                  <option value="all">{t('feed.allNetworks', 'Todas as Redes')} ({userGroups.length})</option>
                  {userGroups.map(g => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              ) : (
                <span className="text-white text-xs font-bold bg-indigo-500/20 border border-indigo-500/30 px-2.5 py-0.5 rounded-lg">
                  {userGroups[0].name}
                </span>
              )}
            </div>

            <button
              onClick={() => onNavigate('/groups')}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            >
              {t('common.manage', 'Gerenciar')} <ArrowRight size={12} className={isRTL ? 'rotate-180' : ''} />
            </button>
          </div>

          {currentSelectedGroup && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-700/60 text-[11px] text-slate-400 flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <Users size={12} className="text-indigo-400" />
                  {t('feed.membersCount', '{{count}} membros participantes', { count: currentSelectedGroup.members?.length || 1 })}
                </span>
                <span className="font-mono text-slate-300 bg-slate-900 px-2 py-0.5 rounded border border-slate-700 text-[10px]">
                  {t('feed.inviteCode', 'Código:')} {currentSelectedGroup.inviteCode}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => onNavigate(`/report?groupId=${currentSelectedGroup.id}`)}
                  className="text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors border border-red-500/20 cursor-pointer"
                >
                  <AlertTriangle size={12} />
                  {t('feed.newNetworkAlert', 'Novo Alerta')}
                </button>
                <button
                  onClick={() => onNavigate('/groups')}
                  className="text-indigo-300 hover:text-white bg-indigo-500/10 hover:bg-indigo-500/20 px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors border border-indigo-500/20 cursor-pointer"
                >
                  <MessageSquare size={12} />
                  Bate-papo
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
