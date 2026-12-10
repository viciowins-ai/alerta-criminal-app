import React from 'react';
import { LocateFixed, Maximize2, Moon, ShieldAlert } from 'lucide-react';

interface RouteMapControlsProps {
  hasRoutes: boolean;
  isSOSActive: boolean;
  onFitRoute: () => void;
  onActivatePanic: () => void;
  onTriggerSOS: () => void;
  onCenterGPS: () => void;
}

export function RouteMapControls({
  hasRoutes,
  isSOSActive,
  onFitRoute,
  onActivatePanic,
  onTriggerSOS,
  onCenterGPS,
}: RouteMapControlsProps) {
  const bottomOffsetClass = hasRoutes
    ? 'bottom-3'
    : 'bottom-[calc(6.25rem+env(safe-area-inset-bottom))]';

  return (
    <>
      {hasRoutes && (
        <button
          type="button"
          onClick={onFitRoute}
          className={`absolute left-3 ${bottomOffsetClass} z-10 bg-slate-950/90 backdrop-blur-md text-emerald-400 h-11 px-3.5 rounded-xl shadow-lg shadow-black/40 border border-slate-700/80 hover:bg-slate-800 hover:text-emerald-300 transition-all active:scale-95 flex items-center gap-2 touch-manipulation select-none cursor-pointer whitespace-nowrap`}
          aria-label="Enquadrar rota no mapa"
          title="Enquadrar rota no mapa"
        >
          <Maximize2 size={17} />
          <span className="text-xs font-semibold">Enquadrar</span>
        </button>
      )}

      <div
        className={`absolute right-3 ${bottomOffsetClass} flex flex-col gap-2 z-10 transition-all duration-200`}
      >
        <button
          type="button"
          onClick={onActivatePanic}
          className="bg-slate-950/90 backdrop-blur-md text-slate-200 w-11 h-11 rounded-xl shadow-lg shadow-black/40 border border-slate-700/80 hover:bg-slate-800 hover:text-white transition-all active:scale-95 flex items-center justify-center touch-manipulation select-none cursor-pointer"
          aria-label="Modo Pânico (Tela Escura)"
          title="Modo Pânico (Tela Escura)"
        >
          <Moon size={20} />
        </button>

        <button
          type="button"
          onClick={onTriggerSOS}
          disabled={isSOSActive}
          className={`bg-red-600 text-white w-11 h-11 rounded-xl shadow-lg shadow-red-950/50 border border-red-400/50 hover:bg-red-500 transition-all active:scale-95 flex flex-col items-center justify-center touch-manipulation select-none cursor-pointer ${
            isSOSActive ? 'opacity-50 cursor-not-allowed' : ''
          }`}
          aria-label="SOS Emergência"
          title="SOS Emergência"
        >
          <ShieldAlert size={18} />
          <span className="text-[9px] font-black tracking-wider leading-none mt-0.5">
            S.O.S
          </span>
        </button>

        <button
          type="button"
          onClick={onCenterGPS}
          className="bg-slate-950/90 backdrop-blur-md text-blue-400 w-11 h-11 rounded-xl shadow-lg shadow-black/40 border border-slate-700/80 hover:bg-slate-800 hover:text-blue-300 transition-all active:scale-95 flex items-center justify-center touch-manipulation select-none cursor-pointer"
          aria-label="Minha Localização"
          title="Minha Localização"
        >
          <LocateFixed size={20} />
        </button>
      </div>
    </>
  );
}
