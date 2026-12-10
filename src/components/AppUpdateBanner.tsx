import React, { useEffect, useState } from 'react';
import { Loader2, RefreshCw, Sparkles, X } from 'lucide-react';
import {
  UPDATE_AVAILABLE_EVENT,
  UpdateAvailableDetail,
  clearAppCacheAndUpdate,
  markCurrentBuildSeen,
  shouldPromptUpdateNotice,
} from '../utils/appUpdateUtils';

export function AppUpdateBanner() {
  const [isVisible, setIsVisible] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (shouldPromptUpdateNotice()) {
      setIsVisible(true);
    }

    const handleUpdateEvent = (event: Event) => {
      const custom = event as CustomEvent<UpdateAvailableDetail>;
      if (custom.detail?.waitingWorker) {
        setWaitingWorker(custom.detail.waitingWorker);
      }
      setIsVisible(true);
    };

    window.addEventListener(UPDATE_AVAILABLE_EVENT, handleUpdateEvent);

    let cleanupSwListener: (() => void) | undefined;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => {
          if (reg.waiting) {
            setWaitingWorker(reg.waiting);
            setIsVisible(true);
          }

          const onUpdateFound = () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                setWaitingWorker(installing);
                setIsVisible(true);
              }
            });
          };

          reg.addEventListener('updatefound', onUpdateFound);
          cleanupSwListener = () => reg.removeEventListener('updatefound', onUpdateFound);
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener(UPDATE_AVAILABLE_EVENT, handleUpdateEvent);
      cleanupSwListener?.();
    };
  }, []);

  if (!isVisible) return null;

  const handleConfirmUpdate = async () => {
    if (isUpdating) return;
    setIsUpdating(true);
    await clearAppCacheAndUpdate(waitingWorker);
  };

  const handleDismiss = () => {
    markCurrentBuildSeen();
    setIsVisible(false);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-3 left-3 right-3 md:left-auto md:right-6 md:top-5 md:w-[26rem] bg-slate-900/95 backdrop-blur-xl border border-blue-500/40 p-4 rounded-2xl shadow-2xl shadow-black/60 z-[80] animate-in fade-in slide-in-from-top-4"
    >
      <div className="flex items-start gap-3">
        <div className="p-2.5 bg-blue-500/15 border border-blue-500/30 rounded-xl text-blue-400 shrink-0 mt-0.5">
          <Sparkles size={18} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold text-white text-sm leading-snug">
              Nova atualização disponível
            </h3>
            <button
              type="button"
              onClick={handleDismiss}
              disabled={isUpdating}
              className="text-slate-400 hover:text-white p-1 -mr-1 -mt-1 rounded-lg transition-colors cursor-pointer shrink-0"
              aria-label="Fechar aviso de atualização"
            >
              <X size={16} />
            </button>
          </div>

          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
            O aplicativo recebeu melhorias. Limpe o cache no celular para visualizar todas as novidades imediatamente (seu login continua salvo).
          </p>

          <div className="flex items-center gap-2 mt-3">
            <button
              type="button"
              onClick={handleConfirmUpdate}
              disabled={isUpdating}
              className="flex-1 h-9 px-3 bg-blue-600 hover:bg-blue-500 active:scale-[0.98] disabled:opacity-60 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-blue-950/50 cursor-pointer whitespace-nowrap"
            >
              {isUpdating ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Limpando cache...</span>
                </>
              ) : (
                <>
                  <RefreshCw size={14} />
                  <span>Limpar Cache e Atualizar</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              disabled={isUpdating}
              className="h-9 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              Depois
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
