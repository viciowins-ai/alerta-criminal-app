export const PUBLIC_VAPID_KEY =
  'BE_2bKQd-_sjqirzqxUyWDUzGXUMpsYdJAykxDmVySDs1wIfhDxZ7ngCaHFaZQslDjOHb3-vmechAxxMeqplwQE';

const BADGE_COUNT_STORAGE_KEY = 'alertaCriminal:unreadBadgeCount';
const LAST_SEEN_REPORT_STORAGE_KEY = 'alertaCriminal:lastSeenReportAt';

export type PushEnvironmentStatus =
  | 'supported-active'
  | 'permission-needed'
  | 'permission-denied'
  | 'iframe-blocked'
  | 'unsupported';

export interface PushStatusInfo {
  status: PushEnvironmentStatus;
  permission: NotificationPermission | 'unsupported';
  hasSubscription: boolean;
}

type BadgeNavigator = Navigator & {
  setAppBadge?: (contents?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
};

export function isBadgingSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as BadgeNavigator;
  return typeof nav.setAppBadge === 'function' && typeof nav.clearAppBadge === 'function';
}

export function getStoredBadgeCount(): number {
  try {
    const raw = localStorage.getItem(BADGE_COUNT_STORAGE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function getLastSeenReportTimestamp(): number {
  try {
    const raw = localStorage.getItem(LAST_SEEN_REPORT_STORAGE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : Date.now();
  } catch {
    return Date.now();
  }
}

export function markReportsSeenNow(): void {
  try {
    localStorage.setItem(LAST_SEEN_REPORT_STORAGE_KEY, String(Date.now()));
  } catch {
    // ignore storage failures
  }
}

export async function setAppBadgeCount(count: number): Promise<void> {
  const safeCount = Math.max(0, Math.floor(count));
  try {
    localStorage.setItem(BADGE_COUNT_STORAGE_KEY, String(safeCount));
  } catch {
    // ignore storage failures
  }

  if (typeof navigator === 'undefined') return;
  const nav = navigator as BadgeNavigator;
  try {
    if (safeCount > 0 && typeof nav.setAppBadge === 'function') {
      await nav.setAppBadge(safeCount);
    } else if (safeCount === 0 && typeof nav.clearAppBadge === 'function') {
      await nav.clearAppBadge();
    }
  } catch {
    // Badging API unsupported or disallowed in current context
  }
}

export async function incrementAppBadgeCount(delta = 1): Promise<number> {
  const next = getStoredBadgeCount() + Math.max(1, Math.floor(delta));
  await setAppBadgeCount(next);
  return next;
}

export async function clearAppBadgeCount(): Promise<void> {
  await setAppBadgeCount(0);
  markReportsSeenNow();

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      navigator.serviceWorker.controller?.postMessage({ type: 'CLEAR_APP_BADGE' });
      const reg = await navigator.serviceWorker.ready;
      reg.active?.postMessage({ type: 'CLEAR_APP_BADGE' });
    } catch {
      // ignore SW messaging errors
    }
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function getPushStatus(): Promise<PushStatusInfo> {
  if (typeof window === 'undefined') {
    return { status: 'unsupported', permission: 'unsupported', hasSubscription: false };
  }

  if (window.self !== window.top) {
    return {
      status: 'iframe-blocked',
      permission: 'Notification' in window ? Notification.permission : 'unsupported',
      hasSubscription: false,
    };
  }

  if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
    return { status: 'unsupported', permission: 'unsupported', hasSubscription: false };
  }

  const permission = Notification.permission;
  if (permission === 'denied') {
    return { status: 'permission-denied', permission, hasSubscription: false };
  }

  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (permission === 'granted' && sub) {
      return { status: 'supported-active', permission, hasSubscription: true };
    }
    return { status: 'permission-needed', permission, hasSubscription: Boolean(sub) };
  } catch {
    return { status: 'permission-needed', permission, hasSubscription: false };
  }
}

export async function subscribeDeviceToPush(
  getIdToken: () => Promise<string | undefined>
): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === 'undefined') {
    return { ok: false, error: 'Ambiente não suportado.' };
  }

  if (window.self !== window.top) {
    return {
      ok: false,
      error:
        'Notificações push não podem ser ativadas dentro desta visualização. Abra o aplicativo instalado ou em uma nova aba para ativar.',
    };
  }

  if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
    return { ok: false, error: 'Seu navegador não suporta notificações push.' };
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return {
        ok: false,
        error:
          permission === 'denied'
            ? 'Notificações bloqueadas nas configurações do navegador/Android para o Alerta Criminal. Libere a permissão e tente novamente.'
            : 'Permissão de notificações não concedida.',
      };
    }

    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(PUBLIC_VAPID_KEY),
      });
    }

    const idToken = await getIdToken();
    const response = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
      },
      body: JSON.stringify(subscription.toJSON ? subscription.toJSON() : subscription),
    });

    if (!response.ok) {
      return {
        ok: false,
        error: 'Não foi possível concluir o registro de notificações em tempo real no servidor.',
      };
    }

    return { ok: true };
  } catch (error: any) {
    return {
      ok: false,
      error: error?.message || 'Restrição do navegador ou permissão negada.',
    };
  }
}

export async function syncExistingPushSubscription(
  getIdToken: () => Promise<string | undefined>
): Promise<void> {
  if (
    typeof window === 'undefined' ||
    window.self !== window.top ||
    !('Notification' in window) ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window)
  ) {
    return;
  }

  if (Notification.permission !== 'granted') return;

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription =
      (await registration.pushManager.getSubscription()) ||
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(PUBLIC_VAPID_KEY),
      }));

    const idToken = await getIdToken();
    if (!idToken) return;

    await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(subscription.toJSON ? subscription.toJSON() : subscription),
    });
  } catch {
    // Non-fatal background sync
  }
}

export async function unsubscribeDeviceFromPush(
  getIdToken: () => Promise<string | undefined>
): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (!subscription) return;

    const endpoint = subscription.endpoint;
    await subscription.unsubscribe().catch(() => {});

    const idToken = await getIdToken();
    if (idToken && endpoint) {
      await fetch('/api/push/unsubscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ endpoint }),
      }).catch(() => {});
    }
  } catch {
    // ignore cleanup errors
  }
}

export async function showLocalTestNotification(): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { ok: false, error: 'Seu navegador não suporta notificações.' };
  }

  if (Notification.permission !== 'granted') {
    return { ok: false, error: 'Ative as notificações push primeiro neste aparelho.' };
  }

  const options: any = {
    body: 'Sua configuração de notificações e selo de alerta está funcionando!',
    icon: '/pwa-192x192.png',
    badge: '/favicon-32x32.png',
    tag: `test-alert-${Date.now()}`,
    renotify: true,
    vibrate: [200, 100, 200],
    data: { url: '/settings/notifications' },
  };

  try {
    await incrementAppBadgeCount(1);
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg) {
        await reg.showNotification('Alerta Criminal - Teste', options);
        return { ok: true };
      }
    }
    new Notification('Alerta Criminal - Teste', options);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Falha ao exibir notificação de teste.' };
  }
}
