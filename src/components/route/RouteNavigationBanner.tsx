import React from 'react';
import {
  AlertTriangle,
  ArrowUp,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  Loader2,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  RouteReport,
  RouteStep,
  formatMetersShort,
  getReportLabel,
} from '../../utils/routeUtils';

interface RouteNavigationBannerProps {
  currentStep: RouteStep | null;
  distanceToNextTurnMeters: number;
  hasArrived: boolean;
  isRecalculating: boolean;
  voiceEnabled: boolean;
  nearbyAlert: { report: RouteReport; distanceMeters: number } | null;
  onToggleVoice: () => void;
}

function getManeuverIcon(type?: string, modifier?: string, hasArrived?: boolean) {
  if (hasArrived || type === 'arrive') {
    return <Flag size={24} className="text-white" />;
  }
  const mod = (modifier || '').toLowerCase();
  if (mod.includes('uturn') || type === 'uturn') {
    return <RotateCcw size={24} className="text-white" />;
  }
  if (mod.includes('left')) {
    return <CornerUpLeft size={24} className="text-white" />;
  }
  if (mod.includes('right')) {
    return <CornerUpRight size={24} className="text-white" />;
  }
  return <ArrowUp size={24} className="text-white" />;
}

export function RouteNavigationBanner({
  currentStep,
  distanceToNextTurnMeters,
  hasArrived,
  isRecalculating,
  voiceEnabled,
  nearbyAlert,
  onToggleVoice,
}: RouteNavigationBannerProps) {
  const distanceLabel = hasArrived
    ? 'Destino alcançado'
    : formatMetersShort(distanceToNextTurnMeters);

  const instructionText = hasArrived
    ? 'Você chegou ao seu destino com segurança.'
    : currentStep?.instruction || 'Siga pela rota indicada';

  return (
    <div className="absolute top-3 left-3 right-3 z-30 flex flex-col gap-2 pointer-events-none">
      {/* Primary Turn-by-Turn Card */}
      <div className="pointer-events-auto bg-slate-950/95 backdrop-blur-xl border border-emerald-500/40 rounded-2xl shadow-2xl shadow-black/60 p-3 flex items-center gap-3">
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-lg ${
            hasArrived
              ? 'bg-emerald-600 shadow-emerald-950/50'
              : 'bg-blue-600 shadow-blue-950/50'
          }`}
        >
          {isRecalculating ? (
            <Loader2 size={22} className="text-white animate-spin" />
          ) : (
            getManeuverIcon(currentStep?.type, currentStep?.modifier, hasArrived)
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-extrabold text-emerald-400 tabular-nums whitespace-nowrap">
              {isRecalculating ? 'Recalculando rota...' : distanceLabel}
            </span>
            {currentStep?.name && !hasArrived && !isRecalculating && (
              <span className="text-[11px] text-slate-400 truncate">
                · {currentStep.name}
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-white leading-snug line-clamp-2 mt-0.5">
            {instructionText}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleVoice}
          className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
            voiceEnabled
              ? 'bg-slate-800/90 border-slate-700 text-blue-400 hover:text-white'
              : 'bg-slate-900/80 border-slate-800 text-slate-500 hover:text-slate-300'
          }`}
          aria-label={voiceEnabled ? 'Silenciar voz' : 'Ativar voz'}
          title={voiceEnabled ? 'Silenciar voz' : 'Ativar orientação por voz'}
        >
          {voiceEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
      </div>

      {/* Live Proximity Risk Alert while Navigating */}
      {nearbyAlert && !hasArrived && (
        <div className="pointer-events-auto bg-amber-950/95 backdrop-blur-md border border-amber-500/50 rounded-xl px-3.5 py-2 shadow-xl flex items-center gap-2.5">
          <AlertTriangle size={16} className="text-amber-400 shrink-0" />
          <p className="text-xs font-medium text-amber-100 leading-snug">
            <span className="font-bold text-amber-300">
              {getReportLabel(nearbyAlert.report.type)}
            </span>{' '}
            a cerca de{' '}
            <span className="font-bold tabular-nums">
              {nearbyAlert.distanceMeters} m
            </span>
            . Mantenha atenção redobrada.
          </p>
        </div>
      )}
    </div>
  );
}
