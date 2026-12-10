import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Plus, Users, LogOut, Copy, Check, ChevronDown, ChevronUp, Crown, Mic, RefreshCw, MessageCircle } from 'lucide-react';
import { TopBar } from '../components/TopBar';
import { CommentsModal } from '../components/CommentsModal';
import { GroupCreateJoinForms } from '../components/groups/GroupCreateJoinForms';
import { GroupMembersPanel } from '../components/groups/GroupMembersPanel';
import { GroupChatTimeline } from '../components/groups/GroupChatTimeline';
import { getLevelInfo } from '../utils/levelUtils';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { collection, addDoc, query, where, getDocs, doc, getDoc, updateDoc, deleteDoc, arrayUnion, arrayRemove, serverTimestamp, increment, onSnapshot, writeBatch } from 'firebase/firestore';

export function GroupsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [groups, setGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);
  const [expandedMembersGroupId, setExpandedMembersGroupId] = useState<string | null>(null);
  const [recordingGroupId, setRecordingGroupId] = useState<string | null>(null);
  const [isSubmittingVoice, setIsSubmittingVoice] = useState(false);
  const [groupReports, setGroupReports] = useState<Record<string, any[]>>({});
  const [loadingReports, setLoadingReports] = useState<Record<string, boolean>>({});
  const [membersMap, setMembersMap] = useState<Record<string, { uid: string; name: string; avatar: string; level?: string }>>({});
  const [activeCommentItem, setActiveCommentItem] = useState<{ id: string; type: 'post' | 'report'; authorName: string } | null>(null);
  const [groupMessageText, setGroupMessageText] = useState<Record<string, string>>({});
  const [isSendingMessage, setIsSendingMessage] = useState<Record<string, boolean>>({});
  const [groupTabFilter, setGroupTabFilter] = useState<Record<string, 'all' | 'messages' | 'reports'>>({});
  const [userProfile, setUserProfile] = useState<any>(null);

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, 'users', user.uid)).then(snap => {
      if (snap.exists()) setUserProfile(snap.data());
    }).catch(console.error);
  }, [user]);

  const fetchMemberProfiles = async (uids: string[]) => {
    const missing = uids.filter(uid => uid && !membersMap[uid]);
    if (missing.length === 0) return;

    const newProfiles: Record<string, any> = {};
    await Promise.all(
      missing.map(async (uid) => {
        try {
          const snap = await getDoc(doc(db, 'users', uid));
          if (snap.exists()) {
            const d = snap.data();
            newProfiles[uid] = {
              uid,
              name: d.name || 'Usuário',
              avatar: d.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(d.name || 'U')}&background=random`,
              level: d.level || 'Iniciante'
            };
            return;
          }
        } catch (err) {
          console.error("Erro ao buscar perfil de membro:", uid, err);
        }

        // Fallback profile
        newProfiles[uid] = {
          uid,
          name: uid === user?.uid ? (user?.displayName || 'Você') : 'Membro da Rede',
          avatar: uid === user?.uid && user?.photoURL ? user.photoURL : `https://i.pravatar.cc/150?u=${uid}`,
          level: 'Membro'
        };
      })
    );

    setMembersMap(prev => ({ ...prev, ...newProfiles }));
  };

  const toggleGroupReports = (groupId: string) => {
    if (expandedGroupId === groupId) {
      setExpandedGroupId(null);
    } else {
      setExpandedGroupId(groupId);
    }
  };

  // Real-time synchronization of posts and reports for the currently expanded group
  useEffect(() => {
    if (!expandedGroupId) return;
    setLoadingReports(prev => ({ ...prev, [expandedGroupId]: true }));

    let currentReports: any[] = [];
    let currentPosts: any[] = [];

    const syncCombined = () => {
      const combined = [...currentReports, ...currentPosts];
      combined.sort((a: any, b: any) => {
        const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (a.createdAt ? new Date(a.createdAt).getTime() : 0);
        const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (b.createdAt ? new Date(b.createdAt).getTime() : 0);
        return tB - tA;
      });
      setGroupReports(prev => ({ ...prev, [expandedGroupId]: combined }));
      setLoadingReports(prev => ({ ...prev, [expandedGroupId]: false }));

      const authorUids = combined.map((r: any) => r.authorId).filter(Boolean);
      if (authorUids.length > 0) {
        fetchMemberProfiles(authorUids);
      }
    };

    const qReports = query(collection(db, 'reports'), where('groupId', '==', expandedGroupId));
    const qPosts = query(collection(db, 'posts'), where('groupId', '==', expandedGroupId));

    const unsubReports = onSnapshot(qReports, (snapshot) => {
      currentReports = snapshot.docs.map(d => ({ id: d.id, feedType: 'report', ...d.data() }));
      syncCombined();
    }, (err) => {
      console.error("Erro ao sincronizar ocorrências da rede privada:", err);
      setLoadingReports(prev => ({ ...prev, [expandedGroupId]: false }));
    });

    const unsubPosts = onSnapshot(qPosts, (snapshot) => {
      currentPosts = snapshot.docs.map(d => ({ id: d.id, feedType: 'post', ...d.data() }));
      syncCombined();
    }, (err) => {
      console.error("Erro ao sincronizar mensagens da rede privada:", err);
      setLoadingReports(prev => ({ ...prev, [expandedGroupId]: false }));
    });

    return () => {
      unsubReports();
      unsubPosts();
    };
  }, [expandedGroupId]);

  const handleToggleLike = async (item: any) => {
    if (!user) return;
    const colName = item.feedType === 'report' ? 'reports' : 'posts';
    const isLiked = (item.likedBy || item.upvotedBy || []).includes(user.uid);
    try {
      const batch = writeBatch(db);
      const docRef = doc(db, colName, item.id);
      const likeId = `${user.uid}_${item.id}`;
      const likeRef = doc(db, 'likes', likeId);

      if (isLiked) {
        batch.delete(likeRef);
        batch.update(docRef, {
          likesCount: increment(-1),
          upvotes: increment(-1),
          likedBy: arrayRemove(user.uid),
          upvotedBy: arrayRemove(user.uid)
        });
      } else {
        batch.set(likeRef, {
          postId: item.id,
          userId: user.uid,
          createdAt: serverTimestamp()
        });
        batch.update(docRef, {
          likesCount: increment(1),
          upvotes: increment(1),
          likedBy: arrayUnion(user.uid),
          upvotedBy: arrayUnion(user.uid)
        });
      }

      await batch.commit();
    } catch (err) {
      console.error("Erro ao curtir:", err);
    }
  };

  const handleDeleteItem = async (groupId: string, itemId: string, feedType: 'post' | 'report') => {
    if (!window.confirm(feedType === 'post' ? 'Tem certeza de que deseja excluir esta mensagem deste grupo?' : 'Tem certeza de que deseja excluir esta ocorrência deste grupo privado?')) return;
    try {
      await deleteDoc(doc(db, feedType === 'post' ? 'posts' : 'reports', itemId));
      setGroupReports(prev => ({
        ...prev,
        [groupId]: (prev[groupId] || []).filter(r => r.id !== itemId)
      }));
    } catch (err) {
      console.error("Erro ao excluir item:", err);
      alert("Não foi possível excluir.");
    }
  };

  const handleSendTextMessage = async (group: any) => {
    const text = (groupMessageText[group.id] || '').trim();
    if (!text || !user) return;

    setIsSendingMessage(prev => ({ ...prev, [group.id]: true }));
    try {
      const levelInfo = getLevelInfo(userProfile?.points || 0);
      const groupName = group?.name || 'Rede Privada';
      const authorName = userProfile?.name || user.displayName || 'Morador da Rede';
      const authorAvatar = userProfile?.avatar || user.photoURL || `https://i.pravatar.cc/150?u=${user.uid}`;

      const postPayload: any = {
        authorId: user.uid,
        authorName: authorName,
        authorAvatar: authorAvatar,
        authorLevel: levelInfo?.name || 'Membro Ativo',
        verified: false,
        type: 'Aviso da Rede',
        content: text,
        location: groupName,
        visibility: 'group',
        groupId: group.id,
        groupName: groupName,
        likesCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp()
      };

      const docRef = await addDoc(collection(db, 'posts'), postPayload);

      // Add to local timeline immediately
      setGroupReports(prev => ({
        ...prev,
        [group.id]: [
          {
            id: docRef.id,
            feedType: 'post',
            ...postPayload,
            createdAt: { toMillis: () => Date.now() }
          },
          ...(prev[group.id] || [])
        ]
      }));

      // Ensure group timeline is expanded so user sees message
      setExpandedGroupId(group.id);
      setGroupMessageText(prev => ({ ...prev, [group.id]: '' }));

      // Broadcast push notification to group members
      try {
        const idToken = await user.getIdToken();
        await fetch('/api/push/broadcast', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`
          },
          body: JSON.stringify({
            title: `💬 [${groupName}] Nova mensagem de ${authorName}`,
            body: text.length > 80 ? `${text.slice(0, 80)}...` : text,
            url: `/groups`,
            visibility: 'group',
            groupId: group.id
          })
        });
      } catch (pushErr) {
        console.warn("Could not send push notification:", pushErr);
      }
    } catch (err: any) {
      console.error("Error sending message in group:", err);
      alert(`Não foi possível enviar a mensagem: ${err?.message || 'Tente novamente em instantes.'}`);
    } finally {
      setIsSendingMessage(prev => ({ ...prev, [group.id]: false }));
    }
  };

  const handleSendVoiceReport = async (group: any, audio: { url: string; duration: number }) => {
    if (!user || !audio) return;
    setIsSubmittingVoice(true);
    try {
      const timeFormatted = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      const levelInfo = getLevelInfo(userProfile?.points || 0);
      const groupName = group?.name || 'Rede Privada';
      const authorName = userProfile?.name || user.displayName || 'Morador da Rede';
      const authorAvatar = userProfile?.avatar || user.photoURL || `https://i.pravatar.cc/150?u=${user.uid}`;

      const postPayload: any = {
        authorId: user.uid,
        authorName: authorName,
        authorAvatar: authorAvatar,
        authorLevel: levelInfo?.name || 'Membro Ativo',
        verified: false,
        type: 'Aviso da Rede',
        content: `🎙️ Mensagem de voz gravada (${audio.duration}s)`,
        audioUrl: audio.url,
        audioDuration: audio.duration,
        location: groupName,
        visibility: 'group',
        groupId: group.id,
        groupName: groupName,
        likesCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp()
      };

      const docRef = await addDoc(collection(db, 'posts'), postPayload);
      
      setGroupReports(prev => ({
        ...prev,
        [group.id]: [
          {
            id: docRef.id,
            feedType: 'post',
            ...postPayload,
            createdAt: { toMillis: () => Date.now() }
          },
          ...(prev[group.id] || [])
        ]
      }));

      // Broadcast push notification to group members
      try {
        const idToken = await user.getIdToken();
        const shortProtocol = docRef.id.slice(0, 5).toUpperCase();
        await fetch('/api/push/broadcast', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`
          },
          body: JSON.stringify({
            title: `🔒 [${groupName}] Mensagem de Voz às ${timeFormatted} (#${shortProtocol})`,
            body: `🎙️ ${authorName} enviou um áudio (${audio.duration}s) no grupo`,
            url: `/groups`,
            visibility: 'group',
            groupId: group.id,
            reportId: docRef.id
          })
        });
      } catch (e) {
        console.error("Erro ao notificar grupo sobre mensagem de voz:", e);
      }

      setRecordingGroupId(null);
    } catch (err: any) {
      console.error("Erro ao enviar mensagem de voz no grupo:", err);
      alert(`Não foi possível enviar o áudio: ${err?.message || 'Tente novamente.'}`);
    } finally {
      setIsSubmittingVoice(false);
    }
  };

  const toggleMembersList = (groupId: string) => {
    setExpandedMembersGroupId(prev => prev === groupId ? null : groupId);
  };

  const fetchGroups = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const q = query(collection(db, 'groups'), where('members', 'array-contains', user.uid));
      const querySnapshot = await getDocs(q);
      const groupsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setGroups(groupsData);

      // Fetch profiles for all members in all groups
      const allMemberUids = Array.from(new Set(groupsData.flatMap((g: any) => g.members || [])));
      if (allMemberUids.length > 0) {
        fetchMemberProfiles(allMemberUids as string[]);
      }
    } catch (err) {
      console.error("Error fetching groups", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, [user]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newGroupName.trim()) return;
    
    // Generate a 6-character random alphanumeric code
    const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    try {
      const payload = {
        name: newGroupName.trim(),
        inviteCode,
        createdBy: user.uid,
        members: [user.uid],
        // @ts-ignore
        createdAt: serverTimestamp()
      };
      await addDoc(collection(db, 'groups'), payload);
      setNewGroupName('');
      setIsCreating(false);
      fetchGroups();
    } catch (err: any) {
      console.error("Error creating group", err);
      alert(`Erro ao criar o grupo privado. Tente novamente. Detalhes: ${err.message || err}`);
    }
  };

  const handleJoinGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !joinCode.trim()) return;
    
    const code = joinCode.trim().toUpperCase();
    
    try {
      const q = query(collection(db, 'groups'), where('inviteCode', '==', code));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        alert("Código de convite inválido ou grupo privado não encontrado.");
        return;
      }
      
      const groupDoc = querySnapshot.docs[0];
      const groupData = groupDoc.data();
      
      if (groupData.members.includes(user.uid)) {
        alert("Você já faz parte deste grupo privado!");
        return;
      }
      
      await updateDoc(doc(db, 'groups', groupDoc.id), {
        members: arrayUnion(user.uid)
      });
      
      setJoinCode('');
      setIsJoining(false);
      fetchGroups();
      alert(`Você entrou no grupo privado: ${groupData.name}`);
    } catch (err) {
      console.error("Error joining group", err);
      alert("Erro ao entrar no grupo privado. Tente novamente.");
    }
  };

  const handleLeaveGroup = async (groupId: string, groupName: string) => {
    if (!user) return;
    if (confirm(`Tem certeza que deseja sair do grupo privado "${groupName}"?`)) {
      try {
        await updateDoc(doc(db, 'groups', groupId), {
          members: arrayRemove(user.uid)
        });
        fetchGroups();
      } catch (err) {
        console.error("Error leaving group", err);
        alert("Erro ao sair do grupo privado.");
      }
    }
  };

  const handleRemoveMember = async (groupId: string, memberUid: string, memberName: string) => {
    if (!user) return;
    if (confirm(`Tem certeza de que deseja remover "${memberName}" deste grupo privado? Ele não terá mais acesso às ocorrências e mensagens deste grupo.`)) {
      try {
        await updateDoc(doc(db, 'groups', groupId), {
          members: arrayRemove(memberUid)
        });
        fetchGroups();
      } catch (err) {
        console.error("Erro ao remover membro do grupo:", err);
        alert("Erro ao remover o membro do grupo.");
      }
    }
  };

  const handleRegenerateInviteCode = async (groupId: string, groupName: string) => {
    if (!user) return;
    if (confirm(`Deseja gerar um novo código de convite para "${groupName}"? O código anterior deixará de funcionar imediatamente.`)) {
      try {
        const newCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        await updateDoc(doc(db, 'groups', groupId), {
          inviteCode: newCode
        });
        fetchGroups();
        alert(`Novo código gerado com sucesso: ${newCode}`);
      } catch (err) {
        console.error("Erro ao redefinir código:", err);
        alert("Não foi possível gerar novo código.");
      }
    }
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900">
      <TopBar title="Grupos Privados" showBack />
      
      <div className="flex-1 overflow-y-auto p-4 pb-20">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-white mb-2">Círculos de Confiança</h2>
          <p className="text-slate-400 text-sm">
            Crie ou entre em redes privadas para compartilhar alertas de segurança exclusivos com sua rua, condomínio ou bairro.
          </p>
        </div>

        <GroupCreateJoinForms
          isCreating={isCreating}
          isJoining={isJoining}
          newGroupName={newGroupName}
          joinCode={joinCode}
          onStartCreate={() => { setIsCreating(true); setIsJoining(false); }}
          onStartJoin={() => { setIsJoining(true); setIsCreating(false); }}
          onCancelCreate={() => setIsCreating(false)}
          onCancelJoin={() => setIsJoining(false)}
          onChangeNewGroupName={setNewGroupName}
          onChangeJoinCode={setJoinCode}
          onCreateGroup={handleCreateGroup}
          onJoinGroup={handleJoinGroup}
        />

        <h3 className="text-white font-bold mb-4 flex items-center gap-2">
          <Shield size={18} className="text-blue-500" />
          Seus Grupos Privados
        </h3>

        {loading ? (
          <div className="flex justify-center py-8">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : groups.length === 0 ? (
          <div className="bg-slate-800/50 rounded-xl p-8 text-center border border-slate-700/50">
            <Users size={48} className="text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400 font-medium">Você ainda não faz parte de nenhuma rede privada.</p>
            <p className="text-slate-500 text-sm mt-2">Crie um grupo privado ou peça um código de convite para um vizinho.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {groups.map(group => {
              const isCreator = group.createdBy === user?.uid;
              const isMembersOpen = expandedMembersGroupId === group.id;

              return (
                <div key={group.id} className="bg-slate-800 border border-slate-700 rounded-xl p-4 shadow-sm">
                  {/* Group Header */}
                  <div className="flex flex-col sm:flex-row justify-between items-start gap-2 mb-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-white font-bold text-lg">{group.name}</h4>
                        {isCreator && (
                          <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Crown size={11} className="text-amber-400" />
                            Criador
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">Rede Privada Segura</p>
                    </div>

                    {/* Member Avatars Stack & Toggle Button */}
                    <button 
                      onClick={() => toggleMembersList(group.id)}
                      className="flex items-center gap-2 bg-slate-900/80 hover:bg-slate-900 text-slate-300 border border-slate-700 rounded-lg p-1.5 px-2.5 transition-colors cursor-pointer group"
                      title="Clique para ver os membros do grupo"
                    >
                      <div className="flex items-center -space-x-2">
                        {group.members.slice(0, 4).map((uid: string) => {
                          const mProfile = membersMap[uid];
                          const isMe = uid === user?.uid;
                          const avatarUrl = mProfile?.avatar || (isMe && user?.photoURL) || `https://i.pravatar.cc/150?u=${uid}`;
                          const memberName = isMe ? `${mProfile?.name || user?.displayName || 'Você'} (Você)` : (mProfile?.name || 'Membro');
                          return (
                            <img 
                              key={uid}
                              src={avatarUrl}
                              alt={memberName}
                              title={memberName}
                              className="w-6 h-6 rounded-full border border-slate-900 object-cover ring-1 ring-blue-500/40"
                              referrerPolicy="no-referrer"
                            />
                          );
                        })}
                        {group.members.length > 4 && (
                          <div className="w-6 h-6 rounded-full bg-slate-700 border border-slate-900 flex items-center justify-center text-[9px] font-bold text-slate-300">
                            +{group.members.length - 4}
                          </div>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-slate-200">
                        {group.members.length} {group.members.length === 1 ? 'membro' : 'membros'}
                      </span>
                      {isMembersOpen ? (
                        <ChevronUp size={14} className="text-slate-400 group-hover:text-white transition-colors" />
                      ) : (
                        <ChevronDown size={14} className="text-slate-400 group-hover:text-white transition-colors" />
                      )}
                    </button>
                  </div>

                  {/* Expandable Members Details List */}
                  {isMembersOpen && (
                    <GroupMembersPanel
                      group={group}
                      currentUserId={user?.uid}
                      currentUserDisplayName={user?.displayName}
                      currentUserPhotoURL={user?.photoURL}
                      membersMap={membersMap}
                      onRemoveMember={handleRemoveMember}
                    />
                  )}
                  
                  <div className="mt-3 pt-3 border-t border-slate-700 flex flex-col gap-3">
                    {/* Invite Code */}
                    <div className="flex items-center justify-between bg-slate-900/60 p-2.5 rounded-lg border border-slate-700/60 flex-wrap gap-2">
                      <div>
                        <p className="text-[11px] text-slate-400">Código de Convite da Rede:</p>
                        <p className="text-white font-mono font-bold tracking-widest text-base">{group.inviteCode}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          type="button"
                          onClick={() => copyToClipboard(group.inviteCode)}
                          className="bg-slate-700 hover:bg-slate-600 text-white p-2 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                        >
                          {copiedCode === group.inviteCode ? (
                            <>
                              <Check size={14} className="text-green-400" />
                              <span className="text-green-400">Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy size={14} />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                        {group.createdBy === user?.uid && (
                          <button
                            type="button"
                            onClick={() => handleRegenerateInviteCode(group.id, group.name)}
                            title="Gerar novo código e cancelar o anterior"
                            className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 p-2 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                          >
                            <RefreshCw size={13} />
                            Novo Código
                          </button>
                        )}
                      </div>
                    </div>
                    
                    <GroupChatTimeline
                      group={group}
                      isExpanded={expandedGroupId === group.id}
                      isRecording={recordingGroupId === group.id}
                      isSubmittingVoice={isSubmittingVoice}
                      isLoadingReports={Boolean(loadingReports[group.id])}
                      isSendingMessage={Boolean(isSendingMessage[group.id])}
                      messageText={groupMessageText[group.id] || ''}
                      tabFilter={groupTabFilter[group.id] || 'all'}
                      items={groupReports[group.id] || []}
                      currentUserId={user?.uid}
                      currentUserEmail={user?.email}
                      currentUserDisplayName={user?.displayName}
                      currentUserPhotoURL={user?.photoURL}
                      userProfileAvatar={userProfile?.avatar}
                      membersMap={membersMap}
                      onToggleExpand={toggleGroupReports}
                      onToggleRecording={(gid) => setRecordingGroupId(prev => prev === gid ? null : gid)}
                      onCancelRecording={() => setRecordingGroupId(null)}
                      onChangeMessageText={(gid, text) => setGroupMessageText(prev => ({ ...prev, [gid]: text }))}
                      onSendTextMessage={handleSendTextMessage}
                      onSendVoiceReport={handleSendVoiceReport}
                      onChangeTabFilter={(gid, filter) => setGroupTabFilter(prev => ({ ...prev, [gid]: filter }))}
                      onToggleLike={handleToggleLike}
                      onOpenComments={setActiveCommentItem}
                      onDeleteItem={handleDeleteItem}
                      onViewOnMap={(reportId) => navigate(`/?reportId=${reportId}`)}
                    />

                    {/* Bottom Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-700/40">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => toggleGroupReports(group.id)}
                          className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                        >
                          <MessageCircle size={13} />
                          Conversar por Texto
                        </button>
                        <button
                          type="button"
                          onClick={() => setRecordingGroupId(prev => prev === group.id ? null : group.id)}
                          className="bg-slate-700 hover:bg-slate-600 text-white rounded-lg px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                        >
                          <Mic size={13} />
                          Áudio Rápido
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/report?groupId=${group.id}`)}
                          className="bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/30 rounded-lg px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Plus size={13} />
                          Novo Alerta
                        </button>
                      </div>
                      <button 
                        type="button"
                        onClick={() => handleLeaveGroup(group.id, group.name)}
                        className="text-red-400 hover:text-red-300 text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <LogOut size={14} /> Sair do Grupo
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Comments Modal for Group Posts and Reports */}
      {activeCommentItem && (
        <CommentsModal
          isOpen={Boolean(activeCommentItem)}
          onClose={() => setActiveCommentItem(null)}
          itemId={activeCommentItem.id}
          itemType={activeCommentItem.type}
          authorName={activeCommentItem.authorName}
        />
      )}
    </div>
  );
}
