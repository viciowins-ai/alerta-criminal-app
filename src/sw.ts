/// <reference lib="webworker" />
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';
import { clientsClaim } from 'workbox-core';

declare let self: ServiceWorkerGlobalScope;

const BADGE_CACHE_NAME = 'alerta-badge-state-v1';
const BADGE_STATE_URL = '/__badge-count__';

type BadgeWorkerNavigator = WorkerNavigator & {
  setAppBadge?: (count?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
};

async function readBadgeCount(): Promise<number> {
  try {
    const cache = await caches.open(BADGE_CACHE_NAME);
    const res = await cache.match(BADGE_STATE_URL);
    if (!res) return 0;
    const data = await res.json();
    const count = Number(data?.count || 0);
    return Number.isFinite(count) && count > 0 ? count : 0;
  } catch {
    return 0;
  }
}

async function writeBadgeCount(count: number): Promise<void> {
  const safeCount = Math.max(0, Math.floor(count));
  try {
    const cache = await caches.open(BADGE_CACHE_NAME);
    await cache.put(
      BADGE_STATE_URL,
      new Response(JSON.stringify({ count: safeCount }), {
        headers: { 'Content-Type': 'application/json' },
      })
    );
  } catch {
    // ignore cache failures
  }

  const nav = (self as unknown as { navigator?: BadgeWorkerNavigator }).navigator;
  try {
    if (safeCount > 0 && typeof nav?.setAppBadge === 'function') {
      await nav.setAppBadge(safeCount);
    } else if (safeCount === 0 && typeof nav?.clearAppBadge === 'function') {
      await nav.clearAppBadge();
    }
  } catch {
    // Badging API unavailable in this worker context
  }
}

async function syncSwBadgeFromNotifications(): Promise<void> {
  try {
    const active = await self.registration.getNotifications();
    await writeBadgeCount(active.length);
  } catch {
    await writeBadgeCount(0);
  }
}

// Force the service worker to activate immediately and take control of all clients
self.skipWaiting();
clientsClaim();

// Remove old precache buckets from previous deployments
cleanupOutdatedCaches();

// Precache resources
precacheAndRoute(self.__WB_MANIFEST || []);

// Handle incoming push events
self.addEventListener('push', (event) => {
  if (!event.data) return;

  try {
    const data = event.data.json();
    const title = data.title || 'Alerta Criminal';
    const tag = data.reportId
      ? `alerta-report-${data.reportId}`
      : data.url
      ? `alerta-${data.url}`
      : `alerta-${Date.now()}`;

    const options: any = {
      body: data.body || 'Nova notificação de segurança',
      icon: '/pwa-192x192.png',
      badge: '/favicon-32x32.png',
      tag,
      renotify: true,
      vibrate: [200, 100, 200, 100, 200],
      data: {
        url: data.url || '/',
        reportId: data.reportId || null,
      },
      actions: [
        {
          action: 'open',
          title: 'Ver Detalhes',
        },
      ],
    };

    event.waitUntil(
      (async () => {
        await self.registration.showNotification(title, options);

        const [storedCount, activeNotifications, clients] = await Promise.all([
          readBadgeCount(),
          self.registration.getNotifications().catch(() => []),
          self.clients.matchAll({ type: 'window', includeUncontrolled: true }),
        ]);

        const nextCount = Math.max(storedCount + 1, activeNotifications.length || 1);
        await writeBadgeCount(nextCount);

        clients.forEach((client) => {
          client.postMessage({ type: 'PUSH_RECEIVED', count: nextCount, url: data.url || '/' });
        });
      })()
    );
  } catch (error) {
    console.error('Error parsing push event data:', error);
  }
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const urlToOpen = event.notification.data?.url || '/';
  const targetHref = new URL(urlToOpen, self.location.origin).href;

  event.waitUntil(
    (async () => {
      await syncSwBadgeFromNotifications();

      const clientList = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      for (const client of clientList) {
        if (client.url === targetHref && 'focus' in client) {
          return client.focus();
        }
      }

      for (const client of clientList) {
        if ('focus' in client && 'navigate' in client) {
          await (client as WindowClient).navigate(urlToOpen);
          return client.focus();
        }
      }

      if (self.clients.openWindow) {
        return self.clients.openWindow(urlToOpen);
      }
    })()
  );
});

self.addEventListener('notificationclose', (event) => {
  event.waitUntil(syncSwBadgeFromNotifications());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'CLEAR_APP_BADGE') {
    event.waitUntil(writeBadgeCount(0));
  } else if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
