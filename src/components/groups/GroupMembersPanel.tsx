import React from 'react';
import { Crown, Shield, UserMinus, Users } from 'lucide-react';

export interface GroupMemberProfile {
  uid: string;
  name: string;
  avatar: string;
  level?: string;
}

interface GroupMembersPanelProps {
  group: any;
  currentUserId?: string;
  currentUserDisplayName?: string | null;
  currentUserPhotoURL?: string | null;
  membersMap: Record<string, GroupMemberProfile>;
  onRemoveMember: (groupId: string, memberUid: string, memberName: string) => void;
}

export function GroupMembersPanel({
  group,
  currentUserId,
  currentUserDisplayName,
  currentUserPhotoURL,
  membersMap,
  onRemoveMember,
}: GroupMembersPanelProps) {
  return (
    <div className="bg-slate-900/90 border border-blue-500/30 rounded-xl p-3 mb-4 animate-in fade-in">
      <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-slate-800">
        <span className="text-xs font-bold text-blue-400 flex items-center gap-1.5">
          <Users size={14} />
          Membros da Rede Privada ({group.members.length})
        </span>
        <span className="text-[10px] text-slate-400">Alertas restritos a este grupo</span>
      </div>
      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {group.members.map((uid: string) => {
          const mProfile = membersMap[uid];
          const isMe = uid === currentUserId;
          const isGroupCreator = group.createdBy === uid;
          const avatarUrl = mProfile?.avatar || (isMe && currentUserPhotoURL) || `https://i.pravatar.cc/150?u=${uid}`;
          const memberName = isMe
            ? `${mProfile?.name || currentUserDisplayName || 'Você'} (Você)`
            : (mProfile?.name || 'Membro do Grupo');

          return (
            <div key={uid} className="flex items-center justify-between p-2 rounded-lg bg-slate-800/80 border border-slate-700/60">
              <div className="flex items-center gap-2.5">
                <img
                  src={avatarUrl}
                  alt={memberName}
                  className="w-8 h-8 rounded-full object-cover border border-slate-600 shadow-sm"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <p className="text-xs font-bold text-white flex items-center gap-1.5">
                    {memberName}
                    {isMe && <span className="text-[9px] text-blue-400 font-normal bg-blue-500/10 px-1.5 py-0.2 rounded border border-blue-500/20">Você</span>}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {mProfile?.level || 'Membro'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {isGroupCreator ? (
                  <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Crown size={10} /> Criador
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400 bg-slate-700/50 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Shield size={10} className="text-slate-400" /> Membro
                  </span>
                )}
                {(group.createdBy === currentUserId && !isMe) && (
                  <button
                    type="button"
                    onClick={() => onRemoveMember(group.id, uid, memberName)}
                    title={`Remover ${memberName} deste grupo`}
                    className="text-red-400 hover:text-red-300 hover:bg-red-500/20 text-[10px] font-bold px-2 py-1 rounded border border-red-500/30 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <UserMinus size={11} />
                    Remover
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
