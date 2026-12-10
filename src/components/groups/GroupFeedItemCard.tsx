import React from 'react';
import { Shield, Lock, ShieldCheck, MapPin, Mic, Heart, MessageSquare, Trash2, ArrowRight } from 'lucide-react';
import { AttachmentGallery } from '../AttachmentGallery';
import { AudioPlayer } from '../AudioPlayer';
import { GroupMemberProfile } from './GroupMembersPanel';

interface GroupFeedItemCardProps {
  key?: string | number;
  item: any;
  groupId: string;
  currentUserId?: string;
  currentUserEmail?: string | null;
  currentUserDisplayName?: string | null;
  currentUserPhotoURL?: string | null;
  authorMember?: GroupMemberProfile;
  onToggleLike: (item: any) => void;
  onOpenComments: (commentItem: { id: string; type: 'post' | 'report'; authorName: string }) => void;
  onDeleteItem: (groupId: string, itemId: string, feedType: 'post' | 'report') => void;
  onViewOnMap: (reportId: string) => void;
}

export function GroupFeedItemCard({
  item,
  groupId,
  currentUserId,
  currentUserEmail,
  currentUserDisplayName,
  currentUserPhotoURL,
  authorMember,
  onToggleLike,
  onOpenComments,
  onDeleteItem,
  onViewOnMap,
}: GroupFeedItemCardProps) {
  const isMe = item.authorId === currentUserId;
  const authorAvatar = item.authorAvatar || authorMember?.avatar || (isMe && currentUserPhotoURL) || `https://i.pravatar.cc/150?u=${item.authorId || 'membro'}`;
  const authorName = item.isAnonymous
    ? 'Morador Anônimo'
    : (item.authorName || authorMember?.name || (isMe ? (currentUserDisplayName || 'Você') : 'Membro'));
  const isPost = item.feedType === 'post';
  const isLiked = (item.likedBy || item.upvotedBy || []).includes(currentUserId || '');
  const likesCount = item.likesCount || item.upvotes || (item.likedBy ? item.likedBy.length : 0) || 0;
  const commentsCount = item.commentsCount || 0;

  const typeLabel = isPost
    ? '💬 Mensagem'
    : (item.type === 'roubo' ? 'Roubo/Furto' : item.type === 'suspeito' ? 'Atividade Suspeita' : item.type === 'vandalismo' ? 'Vandalismo' : item.type === 'zeladoria' ? 'Zeladoria / Risco' : 'Ocorrência');

  return (
    <div
      className={`rounded-xl p-3.5 text-xs shadow-md border ${
        isPost
          ? 'bg-slate-900/90 border-slate-700/80 hover:border-slate-600 transition-colors'
          : 'bg-slate-900 border-indigo-500/30'
      }`}
    >
      {/* Author & Header */}
      <div className="flex items-start justify-between gap-2 mb-2 pb-2 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          {item.isAnonymous ? (
            <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 shrink-0">
              <Shield size={16} />
            </div>
          ) : (
            <div className="relative shrink-0">
              <img
                src={authorAvatar}
                alt={authorName}
                className="w-9 h-9 rounded-full object-cover border border-indigo-500/50 shadow-sm"
                referrerPolicy="no-referrer"
              />
              <div className="absolute -bottom-1 -right-1 bg-indigo-600 rounded-full p-0.5 text-white border border-slate-900">
                <Lock size={9} />
              </div>
            </div>
          )}
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-white text-xs">
                {authorName}
              </span>
              {isMe && (
                <span className="text-[9px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.2 rounded font-medium border border-indigo-500/30">Você</span>
              )}
              {item.verified && <ShieldCheck size={12} className="text-blue-400" />}
            </div>
            <p className="text-[10px] text-slate-400">
              {item.createdAt?.toMillis ? new Date(item.createdAt.toMillis()).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'Recentemente'}
              {item.authorLevel ? ` • ${item.authorLevel}` : ''}
            </p>
          </div>
        </div>

        <span
          className={`font-bold text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0 ${
            isPost
              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
              : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
          }`}
        >
          <Lock size={10} />
          {typeLabel}
        </span>
      </div>

      {/* Location */}
      {!isPost && item.location?.address && (
        <p className="text-slate-300 font-medium mb-1.5 flex items-center gap-1.5 text-xs">
          <MapPin size={12} className="text-red-400 shrink-0" />
          <span className="truncate">{item.location.address}</span>
        </p>
      )}

      {/* Text Content */}
      {(item.content || item.description) && (
        <p
          className={`text-slate-100 text-xs sm:text-sm leading-relaxed mb-3 whitespace-pre-wrap break-words ${
            isPost ? 'bg-slate-800/80 p-2.5 rounded-lg border border-slate-700/60' : 'bg-slate-800/50 p-2.5 rounded-lg border border-slate-800'
          }`}
        >
          {item.content || item.description}
        </p>
      )}

      {/* Voice Audio Message */}
      {item.audioUrl && (
        <div className="mb-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-300 mb-1.5">
            <Mic size={13} className="text-indigo-400" />
            <span>Mensagem de Voz</span>
          </div>
          <AudioPlayer src={item.audioUrl} duration={item.audioDuration} />
        </div>
      )}

      {/* Photos & Attachments */}
      {item.attachments && item.attachments.length > 0 && (
        <div className="mb-3">
          <AttachmentGallery attachments={item.attachments} />
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-800">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onToggleLike(item)}
            className={`flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              isLiked ? 'text-red-400' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Curtir mensagem"
          >
            <Heart size={14} className={isLiked ? 'fill-red-500 text-red-500' : ''} />
            <span>{likesCount}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenComments({ id: item.id, type: isPost ? 'post' : 'report', authorName })}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-indigo-300 transition-colors cursor-pointer"
            title="Ver ou adicionar comentários"
          >
            <MessageSquare size={14} />
            <span>{commentsCount} {commentsCount === 1 ? 'comentário' : 'comentários'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {(item.authorId === currentUserId || currentUserEmail === 'viciowins@gmail.com') && (
            <button
              type="button"
              onClick={() => onDeleteItem(groupId, item.id, item.feedType)}
              title="Excluir item"
              className="text-xs text-red-400 hover:text-red-300 font-medium flex items-center gap-1 transition-colors cursor-pointer p-1 rounded hover:bg-red-500/10"
            >
              <Trash2 size={13} />
              <span>Excluir</span>
            </button>
          )}
          {!isPost && (
            <button
              type="button"
              onClick={() => onViewOnMap(item.id)}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 transition-colors cursor-pointer"
            >
              Ver no Mapa <ArrowRight size={12} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
