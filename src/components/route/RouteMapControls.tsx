import React from 'react';
import { LocateFixed, Maximize2, Moon, ShieldAlert } from 'lucide-react';

interface RouteMapControlsProps {
  hasRoutes: boolean;
  isNavigating?: boolean;
  isFollowPaused?: boolean;
  isSOSActive: boolean;
  onFitRoute: () => void;
  onActivatePanic: () => void;
  onTriggerSOS: () => void;
  onCenterGPS: () => void;
}

export function RouteMapControls({
  hasRoutes,
  isNavigating = false,
  isFollowPaused = false,
  isSOSActive,
  onFitRoute,
  onActivatePanic,
  onTriggerSOS,
  onCenterGPS,
}: RouteMapControlsProps) {
  const bottomOffsetClass = hasRoutes
    ? 'bottom-3'
    : 'bottom-[calc(1.25rem+env(safe-area-inset-bottom))]';

  return (
    <>
      {hasRoutes && (
        <button
          type="button"
          onClick={onFitRoute}
          className={`absolute left-3.5 ${bottomOffsetClass} z-10 bg-slate-900/95 backdrop-blur-md text-emerald-400 h-14 px-4 rounded-2xl shadow-xl shadow-black/50 border border-slate-700/80 hover:bg-slate-800 hover:text-emerald-300 transition-all active:scale-90 flex items-center gap-2 touch-manipulation select-none cursor-pointer whitespace-nowrap`}
          aria-label={isNavigating ? 'Visão geral da rota' : 'Enquadrar rota no mapa'}
          title={isNavigating ? 'Visão geral da rota' : 'Enquadrar rota no mapa'}
        >
          <Maximize2 size={20} className="drop-shadow-sm" />
          <span className="text-xs font-semibold">
            {isNavigating ? 'Visão geral' : 'Enquadrar'}
          </span>
        </button>
      )}

      <div
        className={`absolute right-3.5 ${bottomOffsetClass} flex flex-col gap-3 z-10 items-center transition-all duration-200`}
      >
        <button
          type="button"
          onClick={onActivatePanic}
          className="bg-slate-900/95 backdrop-blur-md text-slate-200 w-14 h-14 rounded-2xl shadow-xl shadow-black/50 border border-slate-700/80 hover:bg-slate-800 hover:text-white transition-all active:scale-90 flex items-center justify-center touch-manipulation select-none cursor-pointer"
          aria-label="Modo Pânico (Tela Escura)"
          title="Modo Pânico (Tela Escura)"
        >
          <Moon size={26} className="drop-shadow-sm" />
        </button>

        <button
          type="button"
          onClick={onTriggerSOS}
          disabled={isSOSActive}
          className={`bg-red-600 text-white w-14 h-14 rounded-2xl shadow-xl shadow-red-950/50 border border-red-400/50 hover:bg-red-500 transition-all active:scale-90 flex flex-col items-center justify-center touch-manipulation select-none cursor-pointer ${
            isSOSActive
              ? 'opacity-50 cursor-not-allowed'
              : 'animate-pulse ring-2 ring-red-500/40'
          }`}
          aria-label="SOS Emergência"
          title="SOS Emergência"
        >
          <ShieldAlert size={22} className="drop-shadow-sm" />
          <span className="text-[10px] font-black tracking-wider leading-none mt-1">
            S.O.S
          </span>
        </button>

        <button
          type="button"
          onClick={onCenterGPS}
          className={`bg-slate-900/95 backdrop-blur-md text-blue-400 w-14 h-14 rounded-2xl shadow-xl shadow-black/50 border hover:bg-slate-800 hover:text-blue-300 transition-all active:scale-90 flex items-center justify-center touch-manipulation select-none cursor-pointer ${
            isNavigating && isFollowPaused
              ? 'border-blue-400 ring-2 ring-blue-500/60 animate-pulse'
              : 'border-slate-700/80'
          }`}
          aria-label={isNavigating ? 'Recentrar navegação' : 'Minha Localização'}
          title={isNavigating ? 'Recentrar navegação' : 'Minha Localização'}
        >
          <LocateFixed size={28} className="drop-shadow-sm" />
        </button>
      </div>
    </>
  );
}
