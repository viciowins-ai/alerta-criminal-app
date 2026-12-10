import React, { useState, useEffect } from 'react';
import { TopBar } from '../components/TopBar';
import { MessageSquare, Lock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { collection, onSnapshot, query, orderBy, serverTimestamp, doc, getDoc, deleteDoc, updateDoc, increment, where, limit, writeBatch, arrayUnion, arrayRemove } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CommentsModal } from '../components/CommentsModal';
import { PrivateNetworkBanner } from '../components/feed/PrivateNetworkBanner';
import { FeedItemCard } from '../components/feed/FeedItemCard';
import { FeedEditModal } from '../components/feed/FeedEditModal';
import { useTranslation } from 'react-i18next';

export function FeedPage() {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [posts, setPosts] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [privateReports, setPrivateReports] = useState<any[]>([]);
  const [privatePosts, setPrivatePosts] = useState<any[]>([]);
  const [userGroups, setUserGroups] = useState<any[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [editingItem, setEditingItem] = useState<any>(null);
  const [editType, setEditType] = useState<string>('');
  const [editDescription, setEditDescription] = useState<string>('');
  const [editVisibility, setEditVisibility] = useState<'public' | 'group'>('public');
  const [editGroupId, setEditGroupId] = useState<string>('');
  const [feedFilter, setFeedFilter] = useState<'reports' | 'private'>('reports');
  const [activeCommentItem, setActiveCommentItem] = useState<{id: string, type: 'post' | 'report', authorName: string} | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);

  const openEditModal = (item: any) => {
    setEditingItem(item);
    setEditType(item.type || 'outro');
    setEditDescription(item.description || item.content || '');
    const isPrivate = item.visibility === 'group' || item.visibility === 'private' || Boolean(item.groupId);
    setEditVisibility(isPrivate ? 'group' : 'public');
    setEditGroupId(item.groupId || (userGroups.length > 0 ? userGroups[0].id : ''));
  };

  useEffect(() => {
    const timer = setTimeout(() => setInitialLoading(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  // Listen to user groups and public posts
  useEffect(() => {
    if (!user) return;

    // Listen to user groups
    const qGroups = query(collection(db, 'groups'), where('members', 'array-contains', user.uid));
    const unsubscribeGroups = onSnapshot(qGroups, (snapshot) => {
      const groupsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUserGroups(groupsData);
      if (groupsData.length > 0 && selectedGroupId === 'all') {
        setSelectedGroupId(groupsData[0].id);
      }
    }, (error) => {
      console.error("Error fetching user groups:", error);
    });

    // Listen to public posts
    const qPosts = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(100));
    const unsubscribePosts = onSnapshot(qPosts, (snapshot) => {
      let postsData = snapshot.docs.map(doc => ({
        id: doc.id,
        feedType: 'post',
        ...(doc.data() as any)
      }));

      // Apenas postagens públicas no feed geral
      postsData = postsData.filter((p: any) => {
        const isPrivate = p.visibility === 'group' || p.visibility === 'private' || p.visibility === 'privado' || Boolean(p.groupId) || Boolean(p.groupName);
        return !isPrivate;
      });

      setPosts(postsData);
      if (!snapshot.metadata.fromCache || postsData.length > 0) setInitialLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'posts');
    });

    // Listen to public reports
    const qReports = query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(100));
    const unsubscribeReports = onSnapshot(qReports, (snapshot) => {
      let reportsData = snapshot.docs.map(doc => ({
        id: doc.id,
        feedType: 'report',
        ...(doc.data() as any)
      }));
      
      // TRAVA DE PRIVACIDADE:
      // Ocorrências de Rede Privada NUNCA aparecem no feed público geral.
      reportsData = reportsData.filter((r: any) => {
        const isPrivate = 
          r.visibility === 'group' || 
          r.visibility === 'private' || 
          r.visibility === 'privado' || 
          Boolean(r.groupId) || 
          Boolean(r.groupName);
        
        if (isPrivate) {
          return false;
        }
        return !r.visibility || r.visibility === 'public';
      });
      
      setReports(reportsData);
      if (!snapshot.metadata.fromCache || reportsData.length > 0) setInitialLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'reports');
    });

    // Listen to user's likes
    const likesQuery = query(collection(db, 'likes'), where('userId', '==', user.uid));
    const unsubscribeLikes = onSnapshot(likesQuery, (snapshot) => {
      const userLikes = new Set<string>();
      snapshot.docs.forEach(doc => {
        if (doc.data().userId === user.uid) {
          userLikes.add(doc.data().postId);
        }
      });
      setLikedPosts(userLikes);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'likes');
    });

    return () => {
      unsubscribeGroups();
      unsubscribePosts();
      unsubscribeReports();
      unsubscribeLikes();
    };
  }, [user]);

  // Listen to private reports & posts for user's groups
  useEffect(() => {
    if (!user || userGroups.length === 0) {
      setPrivateReports([]);
      setPrivatePosts([]);
      return;
    }

    const groupIdsToQuery = selectedGroupId === 'all' 
      ? userGroups.map(g => g.id).slice(0, 10) 
      : [selectedGroupId];

    if (groupIdsToQuery.length === 0) return;

    // Listen to private reports
    const qPrivReports = query(
      collection(db, 'reports'), 
      where('groupId', 'in', groupIdsToQuery)
    );
    const unsubPrivReports = onSnapshot(qPrivReports, (snapshot) => {
      const reps = snapshot.docs.map(d => ({
        id: d.id,
        feedType: 'report',
        ...d.data()
      }));
      setPrivateReports(reps);
    }, (err) => {
      console.error("Error loading private reports in feed:", err);
    });

    // Listen to private posts
    const qPrivPosts = query(
      collection(db, 'posts'),
      where('groupId', 'in', groupIdsToQuery)
    );
    const unsubPrivPosts = onSnapshot(qPrivPosts, (snapshot) => {
      const psts = snapshot.docs.map(d => ({
        id: d.id,
        feedType: 'post',
        ...d.data()
      }));
      setPrivatePosts(psts);
    }, (err) => {
      console.error("Error loading private posts in feed:", err);
    });

    return () => {
      unsubPrivReports();
      unsubPrivPosts();
    };
  }, [user, userGroups, selectedGroupId]);

  const handleLike = async (item: any) => {
    if (!user) return;
    
    const postId = typeof item === 'string' ? item : item.id;
    const isLiked = likedPosts.has(postId) || (item.likedBy || item.upvotedBy || []).includes(user.uid);
    
    const likeId = `${user.uid}_${postId}`;
    const likeRef = doc(db, 'likes', likeId);
    const postRef = doc(db, 'posts', postId);

    // Optimistic UI updates
    setLikedPosts(prev => {
      const next = new Set(prev);
      if (isLiked) {
        next.delete(postId);
      } else {
        next.add(postId);
      }
      return next;
    });

    const updatePostList = (prevList: any[]) =>
      prevList.map(p => {
        if (p.id !== postId) return p;
        const currentCount = p.likesCount || p.upvotes || 0;
        const currentLikedBy = p.likedBy || p.upvotedBy || [];
        return {
          ...p,
          likesCount: Math.max(0, currentCount + (isLiked ? -1 : 1)),
          upvotes: Math.max(0, currentCount + (isLiked ? -1 : 1)),
          likedBy: isLiked ? currentLikedBy.filter((id: string) => id !== user.uid) : [...currentLikedBy, user.uid],
          upvotedBy: isLiked ? currentLikedBy.filter((id: string) => id !== user.uid) : [...currentLikedBy, user.uid],
        };
      });

    setPosts(updatePostList);
    setPrivatePosts(updatePostList);

    try {
      const batch = writeBatch(db);
      
      if (isLiked) {
        batch.delete(likeRef);
        batch.update(postRef, {
          likesCount: increment(-1),
          upvotes: increment(-1),
          likedBy: arrayRemove(user.uid),
          upvotedBy: arrayRemove(user.uid)
        });
      } else {
        batch.set(likeRef, {
          postId,
          userId: user.uid,
          createdAt: serverTimestamp()
        });
        batch.update(postRef, {
          likesCount: increment(1),
          upvotes: increment(1),
          likedBy: arrayUnion(user.uid),
          upvotedBy: arrayUnion(user.uid)
        });
      }
      
      await batch.commit();
    } catch (error) {
      console.error("Erro ao curtir publicação:", error);
      // Revert optimistic state on failure
      setLikedPosts(prev => {
        const next = new Set(prev);
        if (isLiked) {
          next.add(postId);
        } else {
          next.delete(postId);
        }
        return next;
      });
      handleFirestoreError(error, OperationType.WRITE, `posts/${postId}`);
    }
  };

  const handleDeleteItem = async (id: string, feedType: 'post' | 'report') => {
    if (!user) return;
    const isConfirmed = window.confirm(
      feedType === 'post' 
        ? "Tem certeza que deseja excluir esta publicação?" 
        : "Tem certeza que deseja excluir este alerta?"
    );
    
    if (!isConfirmed) return;

    try {
      if (feedType === 'post') {
        await deleteDoc(doc(db, 'posts', id));
        setPosts(prev => prev.filter(p => p.id !== id));
        setPrivatePosts(prev => prev.filter(p => p.id !== id));
      } else {
        await deleteDoc(doc(db, 'reports', id));
        setReports(prev => prev.filter(r => r.id !== id));
        setPrivateReports(prev => prev.filter(r => r.id !== id));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${feedType}s/${id}`);
    }
  };

  const handleShare = async (item: any) => {
    const isReport = item.feedType === 'report';
    const title = isReport 
      ? `Alerta: ${item.type?.toUpperCase()} em ${item.location?.address || 'Localização'}` 
      : `Publicação de ${item.authorName} no Alerta Criminal`;
    
    const text = isReport 
      ? `Atenção! Alerta registrado no bairro: "${item.description || item.type}". Confira no mapa do Alerta Criminal:` 
      : `Confira o relato de ${item.authorName}: "${item.content}". Acesse o Alerta Criminal:`;
      
    const url = window.location.origin + (isReport ? `/?reportId=${item.id}` : `/feed?postId=${item.id}`);

    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text,
          url
        });
        return;
      } catch (error: any) {
        if (error.name !== 'AbortError') {
          console.error('Erro ao compartilhar nativamente:', error);
        } else {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(`${title}\n\n${text}\n${url}`);
      window.dispatchEvent(new CustomEvent('show-toast', { 
        detail: { message: 'Link copiado para a área de transferência!' } 
      }));
    } catch (error) {
      console.error('Erro ao copiar link:', error);
    }
  };

  const handleComment = (item: any, type: 'post' | 'report') => {
    setActiveCommentItem({
      id: item.id,
      type,
      authorName: item.authorName || 'Usuário'
    });
  };

  const handleUpvoteReport = async (reportId: string, currentUpvotes: number = 0) => {
    if (!user) return;
    
    try {
      const reportRef = doc(db, 'reports', reportId);
      const reportDoc = await getDoc(reportRef);
      
      if (!reportDoc.exists()) return;
      
      const reportData = reportDoc.data();
      const upvotedBy = reportData.upvotedBy || [];
      const hasUpvoted = upvotedBy.includes(user.uid);
      
      if (hasUpvoted) {
        await updateDoc(reportRef, {
          upvotes: Math.max(0, currentUpvotes - 1),
          upvotedBy: upvotedBy.filter((id: string) => id !== user.uid)
        });
        
        try {
          const userRef = doc(db, 'users', user.uid);
          await updateDoc(userRef, {
            points: increment(-2)
          });
        } catch (pointsError) {
          console.warn("Could not update user points:", pointsError);
        }
      } else {
        await updateDoc(reportRef, {
          upvotes: currentUpvotes + 1,
          upvotedBy: [...upvotedBy, user.uid]
        });
        
        try {
          const userRef = doc(db, 'users', user.uid);
          await updateDoc(userRef, {
            points: increment(2)
          });
        } catch (pointsError) {
          console.warn("Could not update user points:", pointsError);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `reports/${reportId}`);
    }
  };

  const handleUpdateItem = async () => {
    if (!editingItem || !user) return;
    try {
      const isReport = editingItem.feedType === 'report';
      const isGroup = editVisibility === 'group';
      const targetGroup = userGroups.find(g => g.id === editGroupId) || userGroups[0];

      const updates: any = {
        visibility: editVisibility,
        groupId: isGroup && targetGroup ? targetGroup.id : null,
        groupName: isGroup && targetGroup ? targetGroup.name : null
      };

      if (isReport) {
        updates.type = editType;
        updates.description = editDescription.trim();
        await updateDoc(doc(db, 'reports', editingItem.id), updates);
      } else {
        updates.content = editDescription.trim();
        if (isGroup && targetGroup) {
          updates.location = targetGroup.name;
          updates.type = 'Aviso da Rede';
        }
        await updateDoc(doc(db, 'posts', editingItem.id), updates);
      }
      setEditingItem(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${editingItem.feedType}s/${editingItem.id}`);
    }
  };

  const currentSelectedGroup = React.useMemo(() => {
    if (selectedGroupId === 'all') return userGroups[0] || null;
    return userGroups.find(g => g.id === selectedGroupId) || null;
  }, [userGroups, selectedGroupId]);

  const feedItems = React.useMemo(() => {
    if (feedFilter === 'private') {
      const combined = [...privatePosts, ...privateReports];
      return combined.sort((a, b) => {
        const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return timeB - timeA;
      });
    }

    // Public feed (Alertas Públicos)
    let combined = [...posts, ...reports];

    // TRAVA DUPLA DE SEGURANÇA:
    // Garante categoricamente que nada de grupo privado passe para a aba pública
    combined = combined.filter((item: any) => {
      const isPrivate = 
        item.visibility === 'group' || 
        item.visibility === 'private' || 
        item.visibility === 'privado' || 
        Boolean(item.groupId) || 
        Boolean(item.groupName);
      return !isPrivate;
    });

    return combined.sort((a, b) => {
      const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : Date.now();
      const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : Date.now();
      return timeB - timeA;
    });
  }, [posts, reports, privatePosts, privateReports, feedFilter]);

  useEffect(() => {
    // Scroll to shared post if present
    const sharedPostId = searchParams.get('postId');
    if (sharedPostId && feedItems.length > 0) {
      setTimeout(() => {
        const element = document.getElementById(`post-${sharedPostId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          element.classList.add('ring-2', 'ring-blue-500', 'ring-offset-2', 'ring-offset-slate-900');
          setTimeout(() => {
            element.classList.remove('ring-2', 'ring-blue-500', 'ring-offset-2', 'ring-offset-slate-900');
          }, 3000);
        }
      }, 500);
    }
  }, [searchParams, feedItems]);

  return (
    <div className="flex flex-col h-full bg-slate-900">
      <TopBar title={t('feed.title', 'Rede Comunitária')} showBack={false} />
      
      {/* Filters / Tabs (Apenas Alertas Públicos e Redes Privadas) */}
      <div className="px-4 pt-3 pb-1">
        <div className="flex gap-2 bg-slate-800/90 p-1.5 rounded-xl border border-slate-700/60 shadow-inner">
          <button
            onClick={() => setFeedFilter('reports')}
            className={`flex-1 py-2 px-3 text-xs md:text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
              feedFilter === 'reports'
                ? 'bg-red-500/20 text-red-300 border border-red-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/40'
            }`}
          >
            <span className="text-base leading-none">🚨</span>
            <span className="whitespace-nowrap">{t('feed.publicAlerts', 'Alertas Públicos')}</span>
          </button>

          <button
            onClick={() => setFeedFilter('private')}
            className={`flex-1 py-2 px-3 text-xs md:text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
              feedFilter === 'private'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 border border-indigo-400/30'
                : 'text-indigo-400 hover:text-indigo-300 hover:bg-indigo-950/30'
            }`}
          >
            <span className="text-base leading-none">🔒</span>
            <span className="whitespace-nowrap">{t('feed.privateNetworks', 'Redes Privadas')}</span>
            {userGroups.length > 0 && (
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold leading-none ${isRTL ? 'mr-0.5' : 'ml-0.5'} ${
                feedFilter === 'private'
                  ? 'bg-indigo-900/90 text-indigo-100 border border-indigo-400/40'
                  : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
              }`}>
                {userGroups.length}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-24 pt-2">
        {/* Visual Seletor de Redes Privadas quando na aba Privada */}
        {feedFilter === 'private' && (
          <PrivateNetworkBanner
            userGroups={userGroups}
            selectedGroupId={selectedGroupId}
            onSelectGroup={setSelectedGroupId}
            currentSelectedGroup={currentSelectedGroup}
            isRTL={isRTL}
            onNavigate={navigate}
          />
        )}

        {/* Feed List */}
        {initialLoading ? (
          <div className="flex flex-col items-center justify-center p-10 text-center opacity-70 mt-10">
            <div className="w-10 h-10 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mb-4"></div>
            <p className="text-slate-400 text-sm font-medium">{t('feed.loading', 'Carregando feed...')}</p>
          </div>
        ) : feedItems.length === 0 && (
          <div className="flex flex-col items-center justify-center p-10 text-center space-y-4 opacity-70 mt-6">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center ${feedFilter === 'private' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-slate-800 text-slate-500'}`}>
              {feedFilter === 'private' ? <Lock size={32} /> : <MessageSquare size={32} />}
            </div>
            <h3 className="text-white font-bold text-lg">
              {feedFilter === 'private' ? t('feed.emptyPrivate', 'Nenhuma publicação nesta rede ainda') : t('feed.emptyPublic', 'Seu feed está vazio')}
            </h3>
            <p className="text-sm text-slate-400 max-w-xs">
              {feedFilter === 'private'
                ? t('feed.emptyPrivateDesc', 'Compartilhe um aviso ou relate uma ocorrência restrita aos seus vizinhos!')
                : t('feed.emptyPublicDesc', 'Seja o primeiro a publicar algo ou fazer um alerta para sua comunidade!')}
            </p>
          </div>
        )}

        {feedItems.map(item => {
          const isLiked = likedPosts.has(item.id) || (item.likedBy || item.upvotedBy || []).includes(user?.uid || '');
          return (
            <FeedItemCard
              key={`${item.feedType}-${item.id}`}
              item={item}
              currentUserId={user?.uid}
              currentUserEmail={user?.email}
              isLiked={isLiked}
              onEdit={openEditModal}
              onDelete={handleDeleteItem}
              onUpvoteReport={handleUpvoteReport}
              onLikePost={handleLike}
              onComment={handleComment}
              onShare={handleShare}
              onViewOnMap={(reportId) => navigate(`/?reportId=${reportId}`)}
            />
          );
        })}
      </div>

      <FeedEditModal
        editingItem={editingItem}
        editType={editType}
        onChangeType={setEditType}
        editDescription={editDescription}
        onChangeDescription={setEditDescription}
        editVisibility={editVisibility}
        onChangeVisibility={setEditVisibility}
        editGroupId={editGroupId}
        onChangeGroupId={setEditGroupId}
        userGroups={userGroups}
        onClose={() => setEditingItem(null)}
        onSave={handleUpdateItem}
      />

      {activeCommentItem && (
        <CommentsModal
          isOpen={true}
          onClose={() => setActiveCommentItem(null)}
          itemId={activeCommentItem.id}
          itemType={activeCommentItem.type}
          authorName={activeCommentItem.authorName}
        />
      )}
    </div>
  );
}
