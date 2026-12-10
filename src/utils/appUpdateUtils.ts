const SEEN_BUILD_ID_KEY = 'alertaCriminal:seenBuildId';
export const UPDATE_AVAILABLE_EVENT = 'alertaCriminal:updateAvailable';

export const APP_BUILD_ID: string =
  typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev';

export interface UpdateAvailableDetail {
  waitingWorker?: ServiceWorker | null;
}

export function hasPriorAppUsage(): boolean {
  try {
    if (localStorage.getItem('appUserLanguage')) return true;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('alertaCriminal:') || key.startsWith('firebase:'))) {
        return true;
      }
    }
    if (typeof navigator !== 'undefined' && navigator.serviceWorker?.controller) {
      return true;
    }
  } catch {
    // ignore storage errors
  }
  return false;
}

export function shouldPromptUpdateNotice(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const seenBuildId = localStorage.getItem(SEEN_BUILD_ID_KEY);
    if (!seenBuildId) {
      if (hasPriorAppUsage()) {
        return true;
      }
      localStorage.setItem(SEEN_BUILD_ID_KEY, APP_BUILD_ID);
      return false;
    }
    return seenBuildId !== APP_BUILD_ID;
  } catch {
    return false;
  }
}

export function markCurrentBuildSeen(): void {
  try {
    localStorage.setItem(SEEN_BUILD_ID_KEY, APP_BUILD_ID);
  } catch {
    // ignore storage errors
  }
}

export function emitUpdateAvailable(detail: UpdateAvailableDetail = {}): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<UpdateAvailableDetail>(UPDATE_AVAILABLE_EVENT, { detail }));
}

export async function clearAppCacheAndUpdate(
  waitingWorker?: ServiceWorker | null
): Promise<void> {
  markCurrentBuildSeen();

  try {
    if (typeof caches !== 'undefined') {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter((name) => name !== 'alerta-badge-state-v1')
          .map((name) => caches.delete(name))
      );
    }
  } catch {
    // ignore CacheStorage errors
  }

  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      const targetWaiting =
        waitingWorker || registrations.find((reg) => Boolean(reg.waiting))?.waiting || null;

      if (targetWaiting) {
        await new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            navigator.serviceWorker.removeEventListener('controllerchange', finish);
            resolve();
          };
          navigator.serviceWorker.addEventListener('controllerchange', finish);
          targetWaiting.postMessage({ type: 'SKIP_WAITING' });
          setTimeout(finish, 600);
        });
      }

      await Promise.all(
        registrations.map((reg) => reg.update().catch(() => undefined))
      );
    }
  } catch {
    // ignore ServiceWorker update errors
  }

  // Reload cleanly preserving login/IndexedDB session while bypassing cached assets
  window.location.reload();
}
