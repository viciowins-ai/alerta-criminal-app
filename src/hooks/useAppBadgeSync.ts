import { useEffect, useRef } from 'react';
import { collection, doc, getDoc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  clearAppBadgeCount,
  incrementAppBadgeCount,
  markReportsSeenNow,
  syncExistingPushSubscription,
} from '../utils/appBadgeUtils';

const PUSH_SYNC_SESSION_KEY = 'alertaCriminal:pushSyncedUid';

export function useAppBadgeSync() {
  const { user } = useAuth();
  const initializedRef = useRef(false);
  const seenIdsRef = useRef<Set<string>>(new Set());

  // Limpar selo/badge quando o usuário abre ou foca o aplicativo
  useEffect(() => {
    if (!user) return;

    clearAppBadgeCount();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        clearAppBadgeCount();
      }
    };

    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'PUSH_RECEIVED' && document.visibilityState === 'visible') {
        markReportsSeenNow();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
    };
  }, [user]);

  // Garantir que este aparelho tenha inscrição Push sincronizada caso a permissão já esteja concedida
  useEffect(() => {
    if (!user) return;
    try {
      if (sessionStorage.getItem(PUSH_SYNC_SESSION_KEY) === user.uid) return;
    } catch {
      // continue
    }

    let cancelled = false;
    const syncIfEnabled = async () => {
      try {
        const userSnap = await getDoc(doc(db, 'users', user.uid));
        if (cancelled) return;
        const pushEnabled = userSnap.exists()
          ? userSnap.data()?.notificationSettings?.push !== false
          : true;

        if (pushEnabled) {
          await syncExistingPushSubscription(() => user.getIdToken());
          try {
            sessionStorage.setItem(PUSH_SYNC_SESSION_KEY, user.uid);
          } catch {
            // ignore
          }
        }
      } catch {
        // non-blocking
      }
    };

    syncIfEnabled();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Incrementar badge em segundo plano quando chegarem novas ocorrências no Firestore
  useEffect(() => {
    if (!user) {
      initializedRef.current = false;
      seenIdsRef.current.clear();
      return;
    }

    const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(15));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (!initializedRef.current) {
          snapshot.docs.forEach((d) => seenIdsRef.current.add(d.id));
          initializedRef.current = true;
          return;
        }

        let newlyArrivedCount = 0;
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added' && !seenIdsRef.current.has(change.doc.id)) {
            seenIdsRef.current.add(change.doc.id);
            const data = change.doc.data() as any;
            if (data?.authorId !== user.uid) {
              newlyArrivedCount++;
            }
          }
        });

        if (newlyArrivedCount > 0 && document.visibilityState === 'hidden') {
          incrementAppBadgeCount(newlyArrivedCount);
        }
      },
      () => {
        // Ignore snapshot errors here; primary screens handle permissions
      }
    );

    return () => unsubscribe();
  }, [user]);
}
