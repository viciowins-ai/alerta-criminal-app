import React from 'react';
import { MessageCircle, ChevronUp, ChevronDown, Lock, Mic, Send, MessageSquare, AlertTriangle } from 'lucide-react';
import { VoiceRecorder } from '../VoiceRecorder';
import { GroupFeedItemCard } from './GroupFeedItemCard';
import { GroupMemberProfile } from './GroupMembersPanel';

interface GroupChatTimelineProps {
  group: any;
  isExpanded: boolean;
  isRecording: boolean;
  isSubmittingVoice: boolean;
  isLoadingReports: boolean;
  isSendingMessage: boolean;
  messageText: string;
  tabFilter: 'all' | 'messages' | 'reports';
  items: any[];
  currentUserId?: string;
  currentUserEmail?: string | null;
  currentUserDisplayName?: string | null;
  currentUserPhotoURL?: string | null;
  userProfileAvatar?: string;
  membersMap: Record<string, GroupMemberProfile>;
  onToggleExpand: (groupId: string) => void;
  onToggleRecording: (groupId: string) => void;
  onCancelRecording: () => void;
  onChangeMessageText: (groupId: string, text: string) => void;
  onSendTextMessage: (group: any) => void;
  onSendVoiceReport: (group: any, audio: { url: string; duration: number }) => void;
  onChangeTabFilter: (groupId: string, filter: 'all' | 'messages' | 'reports') => void;
  onToggleLike: (item: any) => void;
  onOpenComments: (commentItem: { id: string; type: 'post' | 'report'; authorName: string }) => void;
  onDeleteItem: (groupId: string, itemId: string, feedType: 'post' | 'report') => void;
  onViewOnMap: (reportId: string) => void;
}

export function GroupChatTimeline({
  group,
  isExpanded,
  isRecording,
  isSubmittingVoice,
  isLoadingReports,
  isSendingMessage,
  messageText,
  tabFilter,
  items,
  currentUserId,
  currentUserEmail,
  currentUserDisplayName,
  currentUserPhotoURL,
  userProfileAvatar,
  membersMap,
  onToggleExpand,
  onToggleRecording,
  onCancelRecording,
  onChangeMessageText,
  onSendTextMessage,
  onSendVoiceReport,
  onChangeTabFilter,
  onToggleLike,
  onOpenComments,
  onDeleteItem,
  onViewOnMap,
}: GroupChatTimelineProps) {
  const filteredItems = items.filter((item) => {
    if (tabFilter === 'messages') return item.feedType === 'post';
    if (tabFilter === 'reports') return item.feedType === 'report';
    return true;
  });

  return (
    <div className="pt-1">
      <button
        onClick={() => onToggleExpand(group.id)}
        className="w-full flex items-center justify-between py-2.5 px-3 bg-slate-900/80 hover:bg-slate-900 border border-indigo-500/30 rounded-lg text-xs font-medium text-slate-300 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2 text-indigo-400">
          <MessageCircle size={15} />
          <span className="text-white font-semibold">Bate-papo & Ocorrências da Rede Privada</span>
          {items.length > 0 && (
            <span className="bg-indigo-500/20 text-indigo-300 text-[10px] px-2 py-0.5 rounded-full font-bold">
              {items.length}
            </span>
          )}
        </span>
        {isExpanded ? <ChevronUp size={15} className="text-slate-400" /> : <ChevronDown size={15} className="text-slate-400" />}
      </button>

      {isExpanded && (
        <div className="mt-3 space-y-3 border-t border-slate-700/60 pt-3 animate-in fade-in">
          <div className="bg-indigo-950/40 border border-indigo-500/30 rounded-xl p-2.5 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Lock size={14} className="text-indigo-400 shrink-0" />
              <span className="text-slate-300 text-[11px]">
                Canal exclusivo entre os <strong className="text-white">{group.members?.length || 1} membros</strong> deste grupo.
              </span>
            </div>
            <span className="bg-indigo-500/20 text-indigo-300 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase shrink-0">
              Privado
            </span>
          </div>

          <div className="bg-slate-900 border border-indigo-500/40 rounded-xl p-2.5 shadow-inner">
            {isRecording ? (
              <div className="space-y-2 p-1 animate-in fade-in duration-200">
                <div className="flex items-center justify-between pb-1">
                  <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                    <Mic size={14} className="text-indigo-400" />
                    Gravar Mensagem de Voz para {group.name}
                  </span>
                  <button
                    type="button"
                    onClick={onCancelRecording}
                    className="text-[11px] text-slate-400 hover:text-white px-2 py-0.5 rounded bg-slate-800 border border-slate-700 transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
                <VoiceRecorder
                  maxDuration={60}
                  label="Toque para falar aos vizinhos (até 60s)"
                  onAudioRecorded={(audio) => {
                    if (audio) {
                      onSendVoiceReport(group, audio);
                    }
                  }}
                />
                {isSubmittingVoice && (
                  <div className="flex items-center justify-center gap-2 py-1.5 text-xs text-indigo-300">
                    <div className="w-3.5 h-3.5 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
                    <span>Enviando mensagem de voz para a rede...</span>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <img
                    src={userProfileAvatar || currentUserPhotoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUserDisplayName || 'U')}&background=random`}
                    alt="Você"
                    className="w-8 h-8 rounded-full object-cover border border-indigo-500/40 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => onChangeMessageText(group.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        onSendTextMessage(group);
                      }
                    }}
                    placeholder="Conversar no grupo: digite uma mensagem..."
                    className="flex-1 bg-slate-800 border border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white rounded-lg px-3 py-2 text-xs placeholder-slate-400 outline-none min-w-0"
                  />
                  <button
                    type="button"
                    disabled={!messageText.trim() || isSendingMessage}
                    onClick={() => onSendTextMessage(group)}
                    className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:hover:bg-indigo-600 text-white p-2 rounded-lg transition-colors flex items-center justify-center cursor-pointer shrink-0 shadow"
                    title="Enviar mensagem digitada (Enter)"
                  >
                    {isSendingMessage ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Send size={15} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleRecording(group.id)}
                    className={`p-2 rounded-lg border transition-colors flex items-center justify-center cursor-pointer shrink-0 ${
                      isRecording
                        ? 'bg-red-500/20 text-red-400 border-red-500/40'
                        : 'bg-slate-800 text-slate-300 hover:text-white border-slate-700 hover:bg-slate-700'
                    }`}
                    title="Gravar áudio de voz"
                  >
                    <Mic size={15} />
                  </button>
                </div>
                <div className="flex items-center justify-between mt-1.5 px-1 text-[10px] text-slate-400">
                  <span>Pressione <strong className="text-slate-300">Enter</strong> para enviar mensagem</span>
                  <span className="flex items-center gap-1 text-indigo-300">
                    <Lock size={10} /> Criptografado na rede
                  </span>
                </div>
              </>
            )}
          </div>

          {items.length > 0 && (
            <div className="flex items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => onChangeTabFilter(group.id, 'all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  tabFilter === 'all'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Todos ({items.length})
              </button>
              <button
                type="button"
                onClick={() => onChangeTabFilter(group.id, 'messages')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer ${
                  tabFilter === 'messages'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <MessageSquare size={11} />
                Mensagens ({items.filter((i) => i.feedType === 'post').length})
              </button>
              <button
                type="button"
                onClick={() => onChangeTabFilter(group.id, 'reports')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer ${
                  tabFilter === 'reports'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <AlertTriangle size={11} />
                Alertas ({items.filter((i) => i.feedType === 'report').length})
              </button>
            </div>
          )}

          {isLoadingReports ? (
            <div className="flex items-center justify-center py-6 text-xs text-slate-400 gap-2">
              <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
              Sincronizando conversas do grupo...
            </div>
          ) : items.length === 0 ? (
            <div className="bg-slate-900/50 p-5 rounded-xl text-center border border-slate-800">
              <MessageCircle size={28} className="text-indigo-400/60 mx-auto mb-2" />
              <p className="text-xs text-slate-300 font-semibold">Nenhuma mensagem ou alerta neste grupo ainda.</p>
              <p className="text-[11px] text-slate-500 mt-1">
                Digite acima para iniciar a conversa com os moradores desta rede privada!
              </p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-slate-900/40 p-4 rounded-xl text-center border border-slate-800 text-xs text-slate-400">
              Nenhum item encontrado nesta categoria.
            </div>
          ) : (
            filteredItems.map((rep) => (
              <GroupFeedItemCard
                key={rep.id}
                item={rep}
                groupId={group.id}
                currentUserId={currentUserId}
                currentUserEmail={currentUserEmail}
                currentUserDisplayName={currentUserDisplayName}
                currentUserPhotoURL={currentUserPhotoURL}
                authorMember={membersMap[rep.authorId]}
                onToggleLike={onToggleLike}
                onOpenComments={onOpenComments}
                onDeleteItem={onDeleteItem}
                onViewOnMap={onViewOnMap}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
