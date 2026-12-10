import React from 'react';
import { AttachmentGallery } from '../AttachmentGallery';
import { AudioPlayer } from '../AudioPlayer';
import { MessageSquare, Heart, Share2, MoreHorizontal, AlertTriangle, ShieldCheck, MapPin, Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface FeedItemCardProps {
  key?: string | number;
  item: any;
  currentUserId?: string;
  currentUserEmail?: string | null;
  isLiked: boolean;
  onEdit: (item: any) => void;
  onDelete: (id: string, feedType: 'post' | 'report') => void;
  onUpvoteReport: (reportId: string, currentUpvotes?: number) => void;
  onLikePost: (item: any) => void;
  onComment: (item: any, type: 'post' | 'report') => void;
  onShare: (item: any) => void;
  onViewOnMap: (reportId: string) => void;
}

export function FeedItemCard({
  item,
  currentUserId,
  currentUserEmail,
  isLiked,
  onEdit,
  onDelete,
  onUpvoteReport,
  onLikePost,
  onComment,
  onShare,
  onViewOnMap,
}: FeedItemCardProps) {
  const { t } = useTranslation();

  const formatTime = (timestamp: any) => {
    if (!timestamp) return t('time.now', 'Agora');
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.max(0, Math.floor(diffMs / 60000));
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return t('time.now', 'Agora');
    if (diffMins < 60) return t('time.minutesAgo', 'Há {{count}} min', { count: diffMins });
    if (diffHours < 24) return t('time.hoursAgo', 'Há {{count}} h', { count: diffHours });
    return t('time.daysAgo', 'Há {{count}} d', { count: diffDays });
  };

  const formatLevel = (levelName?: string) => {
    if (!levelName) return '';
    return t(`levels.${levelName}`, levelName);
  };

  const getReportTypeBadge = (rawType?: string) => {
    const norm = (rawType || '').toLowerCase().trim();
    if (norm.includes('roubo') || norm.includes('furto')) {
      return { label: t('report.types.roubo', 'Roubo/Furto'), color: 'bg-red-500/20 text-red-400 border-red-500/30' };
    }
    if (norm.includes('suspeito')) {
      return { label: t('report.types.suspeito', 'Atividade Suspeita'), color: 'bg-orange-500/20 text-orange-400 border-orange-500/30' };
    }
    if (norm.includes('zeladoria') || norm.includes('risco')) {
      return { label: t('report.types.zeladoria', 'Zeladoria / Risco'), color: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30' };
    }
    if (norm.includes('vandalismo')) {
      return { label: t('report.types.vandalismo', 'Vandalismo'), color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' };
    }
    return { label: t('report.types.outro', 'Outro'), color: 'bg-slate-500/20 text-slate-300 border-slate-500/30' };
  };

  const isRecent = item.createdAt?.toMillis && (Date.now() - item.createdAt.toMillis() < 2 * 60 * 60 * 1000);
  const isPrivateItem = Boolean(item.groupId || item.groupName || item.visibility === 'group');
  const canModify = currentUserId === item.authorId || currentUserEmail === 'viciowins@gmail.com';

  if (item.feedType === 'report') {
    const reportBadge = getReportTypeBadge(item.type);
    return (
      <div
        className={`bg-slate-800 p-4 rounded-2xl shadow-sm relative overflow-hidden ${
          isPrivateItem ? 'border border-indigo-500/40 shadow-indigo-950/20' : 'border border-red-500/30'
        }`}
      >
        <div
          className={`absolute top-0 right-0 w-32 h-32 rounded-full -mr-10 -mt-10 pointer-events-none ${
            isPrivateItem ? 'bg-indigo-500/5' : 'bg-red-500/5'
          }`}
        />

        <div className="flex justify-between items-start mb-3 relative z-10">
          <div className="flex gap-3 items-center">
            {item.isAnonymous || !item.authorAvatar ? (
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                  isPrivateItem ? 'bg-indigo-500/20 text-indigo-400' : 'bg-red-500/20 text-red-400'
                }`}
              >
                {isPrivateItem ? <Lock size={18} /> : <AlertTriangle size={20} />}
              </div>
            ) : (
              <div className="relative shrink-0">
                <img
                  src={item.authorAvatar}
                  alt={item.authorName || 'Alerta'}
                  className={`w-10 h-10 rounded-full object-cover ${
                    isPrivateItem ? 'border border-indigo-500/50' : 'border border-red-500/40'
                  }`}
                  referrerPolicy="no-referrer"
                />
                <div
                  className={`absolute -bottom-1 -right-1 rounded-full p-0.5 text-white border border-slate-900 shadow ${
                    isPrivateItem ? 'bg-indigo-600' : 'bg-red-600'
                  }`}
                >
                  {isPrivateItem ? <Lock size={9} /> : <AlertTriangle size={10} />}
                </div>
              </div>
            )}
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2 flex-wrap">
                {item.isAnonymous || !item.authorName
                  ? t('feed.alertByAnonymous', 'Alerta por Morador Anônimo')
                  : t('feed.alertBy', 'Alerta por {{name}}', { name: item.authorName })}
                {item.verified && <ShieldCheck size={14} className="text-blue-400" />}
                {isRecent && (
                  <span className="bg-red-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded flex items-center gap-1 animate-pulse tracking-wider">
                    <span className="w-1 h-1 bg-white rounded-full"></span> {t('time.now', 'AGORA').toUpperCase()}
                  </span>
                )}
                {isPrivateItem ? (
                  <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Lock size={10} /> {item.groupName || t('feed.privateNetworks', 'Rede Privada')}
                  </span>
                ) : (
                  <span className="bg-blue-500/10 text-blue-300 border border-blue-500/20 text-[10px] font-medium px-2 py-0.5 rounded-full flex items-center gap-1">
                    <span className="text-[10px]">🚨</span> {t('feed.publicAlertBadge', 'Alerta Público')}
                  </span>
                )}
              </h4>
              <p className="text-xs text-slate-400 flex items-center gap-1.5 flex-wrap">
                <span>{formatTime(item.createdAt)}</span>
                {item.authorLevel && <span>• {formatLevel(item.authorLevel)}</span>}
              </p>
            </div>
          </div>
          {canModify && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => onEdit(item)}
                className="text-slate-400 hover:text-white p-1"
              >
                <span className="text-xs bg-slate-700/50 px-2 py-1 rounded hover:bg-slate-700 transition-colors">
                  {t('feed.edit', 'Corrigir')}
                </span>
              </button>
              <button
                onClick={() => onDelete(item.id, 'report')}
                className="text-slate-400 hover:text-red-400 p-1"
              >
                <span className="text-xs bg-slate-700/50 px-2 py-1 rounded hover:bg-red-500/20 transition-colors">
                  {t('common.delete', 'Excluir')}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Report Content */}
        <div className="mb-3 relative z-10">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${reportBadge.color}`}>
              {reportBadge.label.toUpperCase()}
            </span>
            <div className="flex items-center gap-1.5 min-w-0 flex-1 text-xs text-slate-400 max-w-full">
              <MapPin size={13} className="text-red-400 shrink-0" />
              <span
                dir="auto"
                className="truncate text-slate-300 font-medium max-w-full inline-block"
                title={item.location?.address || t('feed.mapLocation', 'Localização selecionada no mapa')}
              >
                {item.location?.address || t('feed.mapLocation', 'Localização selecionada no mapa')}
              </span>
            </div>
          </div>
          {item.description && (
            <p dir="auto" className="text-sm text-slate-200 leading-relaxed italic bg-slate-900/40 p-3 rounded-xl border border-slate-700/40 mb-2 text-start">
              "{item.description}"
            </p>
          )}
          {item.audioUrl && (
            <div className="mb-2.5">
              <AudioPlayer src={item.audioUrl} duration={item.audioDuration} />
            </div>
          )}
          {item.attachments && item.attachments.length > 0 && (
            <div onClick={(e) => e.stopPropagation()}>
              <AttachmentGallery attachments={item.attachments} />
            </div>
          )}
        </div>

        {/* Report Actions */}
        <div className="grid grid-cols-4 gap-2 pt-3 border-t border-slate-700/80 relative z-10">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUpvoteReport(item.id, item.upvotes || 0);
            }}
            className={`flex items-center justify-center gap-1.5 py-2 px-1.5 rounded-xl transition-all font-medium min-h-[44px] active:scale-95 touch-manipulation cursor-pointer border ${
              item.upvotedBy?.includes(currentUserId)
                ? 'bg-blue-600/20 text-blue-400 border-blue-500/40 shadow-sm'
                : 'bg-slate-800/80 hover:bg-slate-700/90 text-slate-300 border-slate-700/70'
            }`}
            title={t('feed.confirmations', '{{count}} confirmações', { count: item.upvotes || 0 })}
          >
            <ShieldCheck size={18} className={`shrink-0 ${item.upvotedBy?.includes(currentUserId) ? 'fill-current text-blue-400' : 'text-blue-400'}`} />
            <span className="text-xs font-bold">{item.upvotes || 0}</span>
            <span className="hidden md:inline text-[11px] text-slate-400">confirmar</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onViewOnMap(item.id);
            }}
            className="flex items-center justify-center gap-1.5 py-2 px-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/90 active:scale-95 transition-all text-slate-300 border border-slate-700/70 min-h-[44px] touch-manipulation cursor-pointer shadow-sm"
            title={t('feed.viewOnMap', 'Ver no Mapa')}
          >
            <MapPin size={17} className="text-red-400 shrink-0" />
            <span className="text-xs font-semibold text-slate-200">Mapa</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onComment(item, 'report');
            }}
            className="flex items-center justify-center gap-1.5 py-2 px-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/90 hover:text-amber-300 active:scale-95 transition-all text-slate-300 border border-slate-700/70 min-h-[44px] touch-manipulation cursor-pointer shadow-sm group"
            title="Ver e adicionar comentários"
          >
            <MessageSquare size={17} className="text-amber-400 shrink-0 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-bold text-slate-200">{item.commentsCount || 0}</span>
            <span className="hidden md:inline text-[11px] text-slate-400">comentários</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onShare(item);
            }}
            className="flex items-center justify-center gap-1.5 py-2 px-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/90 hover:text-emerald-300 active:scale-95 transition-all text-slate-300 border border-slate-700/70 min-h-[44px] touch-manipulation cursor-pointer shadow-sm group"
            title={t('common.share', 'Compartilhar')}
          >
            <Share2 size={17} className="text-emerald-400 shrink-0 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-semibold text-slate-200 truncate hidden xs:inline sm:inline">Compartilhar</span>
            <span className="text-xs font-semibold text-slate-200 xs:hidden sm:hidden">Enviar</span>
          </button>
        </div>
      </div>
    );
  }

  const currentLikesCount = item.likesCount ?? item.upvotes ?? (item.likedBy ? item.likedBy.length : 0) ?? 0;

  return (
    <div
      id={`post-${item.id}`}
      className={`bg-slate-800 p-4 rounded-2xl shadow-sm border ${
        isPrivateItem ? 'border-indigo-500/40' : 'border-slate-700'
      }`}
    >
      {/* Post Header */}
      <div className="flex justify-between items-start mb-3">
        <div className="flex gap-3">
          <img
            src={item.authorAvatar}
            alt={item.authorName}
            className={`w-10 h-10 rounded-full object-cover shrink-0 ${isPrivateItem ? 'border border-indigo-400/40' : ''}`}
            referrerPolicy="no-referrer"
          />
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-1.5 flex-wrap">
              {item.authorName || t('common.user', 'Usuário')}
              {item.verified && <ShieldCheck size={14} className="text-blue-400" />}
              {isPrivateItem ? (
                <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Lock size={10} /> {item.groupName || t('feed.privateNetworks', 'Rede Privada')}
                </span>
              ) : (
                <span className="bg-blue-500/10 text-blue-300 border border-blue-500/20 text-[10px] font-medium px-2 py-0.5 rounded-full flex items-center gap-1">
                  <span className="text-[10px]">🌐</span> {t('feed.publicPostBadge', 'Publicação Pública')}
                </span>
              )}
            </h4>
            <p className="text-xs text-slate-400 flex items-center gap-1.5 flex-wrap">
              <span>{formatTime(item.createdAt)}</span>
              {item.authorLevel && <span>• {formatLevel(item.authorLevel)}</span>}
            </p>
          </div>
        </div>
        {canModify ? (
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => onEdit(item)}
              className="text-slate-400 hover:text-white p-1"
            >
              <span className="text-xs bg-slate-700/50 px-2 py-1 rounded hover:bg-slate-700 transition-colors">
                {t('feed.edit', 'Corrigir')}
              </span>
            </button>
            <button
              className="text-slate-400 hover:text-red-400 p-1"
              onClick={() => onDelete(item.id, 'post')}
            >
              <span className="text-xs bg-slate-700/50 px-2 py-1 rounded hover:bg-red-500/20 transition-colors">
                {t('common.delete', 'Excluir')}
              </span>
            </button>
          </div>
        ) : (
          <button className="text-slate-500 hover:text-slate-300 shrink-0">
            <MoreHorizontal size={20} />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="mb-3">
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <span
            className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full ${
              isPrivateItem
                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                : item.type === 'Alerta' ? 'bg-red-500/10 text-red-400' : 'bg-blue-500/10 text-blue-400'
            }`}
          >
            {item.type}
          </span>
          <div className="flex items-center gap-1.5 min-w-0 flex-1 text-xs text-slate-400 max-w-full">
            {isPrivateItem ? <Lock size={12} className="text-indigo-400 shrink-0" /> : <AlertTriangle size={12} className="shrink-0" />}
            <span dir="auto" className="truncate text-slate-300 font-medium max-w-full inline-block">
              {item.location}
            </span>
          </div>
        </div>
        <p dir="auto" className="text-sm text-slate-200 leading-relaxed text-start">{item.content}</p>
        {item.audioUrl && (
          <div className="my-2.5">
            <AudioPlayer src={item.audioUrl} duration={item.audioDuration} />
          </div>
        )}
        {item.attachments && item.attachments.length > 0 && (
          <div onClick={(e) => e.stopPropagation()}>
            <AttachmentGallery attachments={item.attachments} />
          </div>
        )}
      </div>

      {/* Post Actions */}
      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-700/80">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onLikePost(item);
          }}
          className={`flex items-center justify-center gap-2 py-2 px-2 rounded-xl transition-all font-medium min-h-[44px] active:scale-95 touch-manipulation cursor-pointer border ${
            isLiked
              ? 'bg-red-500/20 text-red-400 border-red-500/40 shadow-sm'
              : 'bg-slate-800/80 hover:bg-slate-700/90 text-slate-300 border-slate-700/70'
          }`}
          title="Curtir publicação"
        >
          <Heart size={18} className={`shrink-0 ${isLiked ? 'fill-current text-red-500' : 'text-red-400'}`} />
          <span className="text-xs font-bold">{currentLikesCount}</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onComment(item, 'post');
          }}
          className="flex items-center justify-center gap-2 py-2 px-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/90 hover:text-amber-300 active:scale-95 transition-all text-slate-300 border border-slate-700/70 min-h-[44px] touch-manipulation cursor-pointer shadow-sm group"
          title="Ver e adicionar comentários"
        >
          <MessageSquare size={18} className="text-amber-400 shrink-0 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-bold text-slate-200">{item.commentsCount || 0}</span>
          <span className="text-xs font-semibold text-slate-300 hidden xs:inline">Comentar</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onShare(item);
          }}
          className="flex items-center justify-center gap-2 py-2 px-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/90 hover:text-emerald-300 active:scale-95 transition-all text-slate-300 border border-slate-700/70 min-h-[44px] touch-manipulation cursor-pointer shadow-sm group"
          title={t('common.share', 'Compartilhar')}
        >
          <Share2 size={18} className="text-emerald-400 shrink-0 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-semibold text-slate-200">{t('common.share', 'Compartilhar')}</span>
        </button>
      </div>
    </div>
  );
}
