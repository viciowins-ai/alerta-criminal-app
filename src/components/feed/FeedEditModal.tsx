import React from 'react';
import { Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface FeedEditModalProps {
  editingItem: any;
  editType: string;
  onChangeType: (value: string) => void;
  editDescription: string;
  onChangeDescription: (value: string) => void;
  editVisibility: 'public' | 'group';
  onChangeVisibility: (value: 'public' | 'group') => void;
  editGroupId: string;
  onChangeGroupId: (value: string) => void;
  userGroups: any[];
  onClose: () => void;
  onSave: () => void;
}

export function FeedEditModal({
  editingItem,
  editType,
  onChangeType,
  editDescription,
  onChangeDescription,
  editVisibility,
  onChangeVisibility,
  editGroupId,
  onChangeGroupId,
  userGroups,
  onClose,
  onSave,
}: FeedEditModalProps) {
  const { t } = useTranslation();

  if (!editingItem) return null;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-md p-6 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <span>{editingItem.feedType === 'report' ? '🚨' : '💬'}</span>
            {editingItem.feedType === 'report'
              ? t('feed.editReportTitle', 'Corrigir Ocorrência')
              : t('feed.editPostTitle', 'Editar Publicação')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4">
          {editingItem.feedType === 'report' && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {t('report.typeLabel', 'Tipo de Ocorrência')}
              </label>
              <select
                value={editType}
                onChange={(e) => onChangeType(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
              >
                <option value="roubo">{t('report.types.roubo', 'Roubo/Furto')}</option>
                <option value="suspeito">{t('report.types.suspeito', 'Atividade Suspeita')}</option>
                <option value="zeladoria">{t('report.types.zeladoria', 'Zeladoria / Risco')}</option>
                <option value="vandalismo">{t('report.types.vandalismo', 'Vandalismo')}</option>
                <option value="outro">{t('report.types.outro', 'Outro')}</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              {editingItem.feedType === 'report'
                ? t('report.descriptionLabel', 'Descrição')
                : t('feed.contentLabel', 'Conteúdo da Mensagem')}
            </label>
            <textarea
              value={editDescription}
              onChange={(e) => onChangeDescription(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none resize-none h-24 focus:border-blue-500"
              placeholder={
                editingItem.feedType === 'report'
                  ? t('report.descriptionPlaceholder', 'Descreva o que aconteceu...')
                  : 'Escreva sua mensagem...'
              }
            />
          </div>

          <div className="bg-slate-800/80 p-3.5 rounded-2xl border border-slate-700 space-y-2.5">
            <label className="block text-xs font-bold text-slate-200">
              {t('feed.privacyDestination', 'Destino & Privacidade da Publicação')}
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onChangeVisibility('public')}
                className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
                  editVisibility === 'public'
                    ? 'bg-blue-600 text-white border-blue-400 shadow-sm'
                    : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                }`}
              >
                <span>🚨</span>
                <span>{t('report.publicAll', 'Público (Todos)')}</span>
              </button>

              <button
                type="button"
                onClick={() => onChangeVisibility('group')}
                className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
                  editVisibility === 'group'
                    ? 'bg-indigo-600 text-white border-indigo-400 shadow-sm'
                    : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                }`}
              >
                <Lock size={12} />
                <span>{t('report.privateNetwork', 'Rede Privada')}</span>
              </button>
            </div>

            {editVisibility === 'group' && (
              <div className="pt-2 border-t border-slate-700/60 animate-in fade-in space-y-1.5">
                {userGroups.length > 0 ? (
                  <>
                    <label className="block text-[11px] text-indigo-300 font-semibold">
                      Selecione o Grupo Privado de destino:
                    </label>
                    <select
                      value={editGroupId}
                      onChange={(e) => onChangeGroupId(e.target.value)}
                      className="w-full bg-slate-900 border border-indigo-500/40 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none focus:border-indigo-400 cursor-pointer"
                    >
                      {userGroups.map(g => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </select>
                    <p className="text-[10px] text-slate-400 leading-tight">
                      🔒 O alerta sumirá do feed público geral e ficará visível <strong>apenas</strong> para membros deste grupo.
                    </p>
                  </>
                ) : (
                  <p className="text-[11px] text-amber-400 leading-tight">
                    Você ainda não faz parte de redes privadas para isolar este alerta.
                  </p>
                )}
              </div>
            )}

            {editVisibility === 'public' && (
              <p className="text-[10px] text-slate-400 leading-tight">
                ℹ️ Visível para toda a cidade no mapa de ocorrências e feed público geral.
              </p>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-bold transition-colors cursor-pointer"
            >
              {t('common.cancel', 'Cancelar')}
            </button>
            <button
              type="button"
              onClick={onSave}
              className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors shadow-lg shadow-blue-600/30 cursor-pointer"
            >
              {t('common.saveChanges', 'Salvar Alterações')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
