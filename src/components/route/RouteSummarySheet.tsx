import React from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Navigation,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  CalculatedRoute,
  TRAVEL_MODE_META,
  TravelMode,
  formatArrivalTime,
  formatMetersShort,
  formatRouteDistance,
  formatRouteDuration,
  getRouteRiskMeta,
} from '../../utils/routeUtils';
import { TravelModeIcon } from './TravelModeIcon';

interface RouteSummarySheetProps {
  routes: CalculatedRoute[];
  selectedRouteIndex: number;
  isExpanded: boolean;
  isNavigating: boolean;
  travelMode: TravelMode;
  remainingDistanceMeters?: number;
  remainingDurationSeconds?: number;
  hasArrived?: boolean;
  onToggleExpand: () => void;
  onSelectRoute: (index: number) => void;
  onStartNavigation: () => void;
  onStopNavigation: () => void;
}

export function RouteSummarySheet({
  routes,
  selectedRouteIndex,
  isExpanded,
  isNavigating,
  travelMode,
  remainingDistanceMeters,
  remainingDurationSeconds,
  hasArrived = false,
  onToggleExpand,
  onSelectRoute,
  onStartNavigation,
  onStopNavigation,
}: RouteSummarySheetProps) {
  if (routes.length === 0) return null;

  const selectedRoute = routes[selectedRouteIndex] || routes[0];
  const riskMeta = getRouteRiskMeta(selectedRoute.incidentsOnRoute);
  const modeMeta = TRAVEL_MODE_META[travelMode];

  const getRouteLabel = (idx: number) =>
    idx === 0 ? 'Rota Segura' : `Alternativa ${idx + 1}`;

  const getRouteAccentColor = (idx: number) => {
    if (idx === 0) return 'text-emerald-400';
    if (idx === 1) return 'text-orange-400';
    return 'text-blue-400';
  };

  if (isNavigating) {
    const liveDuration =
      typeof remainingDurationSeconds === 'number'
        ? remainingDurationSeconds
        : selectedRoute.duration;
    const liveDistance =
      typeof remainingDistanceMeters === 'number'
        ? remainingDistanceMeters
        : selectedRoute.distance;

    return (
      <section
        aria-label="Navegação ativa"
        className="bg-slate-900/95 backdrop-blur-xl rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.45)] border-t border-slate-700/80 z-30 shrink-0 px-4 pt-3 pb-[calc(6.25rem+env(safe-area-inset-bottom))] transition-all duration-200"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold text-emerald-400 tabular-nums whitespace-nowrap">
                {hasArrived ? 'Chegou' : formatRouteDuration(liveDuration)}
              </span>
              <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
                · {formatMetersShort(liveDistance)}
              </span>
              {!hasArrived && (
                <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
                  · {formatArrivalTime(liveDuration)}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 truncate mt-0.5 flex items-center gap-1.5">
              <TravelModeIcon
                mode={travelMode}
                size={13}
                className="text-blue-400 shrink-0"
              />
              <span className="text-slate-200 font-medium">{modeMeta.shortLabel}</span>
              <span className="text-slate-500">·</span>
              <span className={`font-semibold ${getRouteAccentColor(selectedRouteIndex)}`}>
                {getRouteLabel(selectedRouteIndex)}
              </span>
              <span className="text-slate-500">·</span>
              <span className={riskMeta.textClass}>{riskMeta.label}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onStopNavigation}
            className={`h-11 px-4 rounded-xl text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0 ${
              hasArrived
                ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-950/50'
                : 'bg-red-600 hover:bg-red-500 shadow-red-950/50'
            }`}
          >
            <X size={15} />
            <span>{hasArrived ? 'Concluir' : 'Encerrar'}</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Resumo e seleção de rotas"
      className="bg-slate-900/95 backdrop-blur-xl rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.45)] border-t border-slate-700/80 z-30 shrink-0 px-4 pt-2 pb-[calc(6.25rem+env(safe-area-inset-bottom))] transition-all duration-200"
    >
      {/* Drag Handle & Collapse/Expand Toggle Row */}
      <div className="flex items-center justify-between mb-2">
        <button
          type="button"
          onClick={onToggleExpand}
          className="flex items-center gap-2 min-h-[36px] text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          aria-expanded={isExpanded}
        >
          <span className="w-8 h-1 rounded-full bg-slate-600 inline-block" />
          <span>{isExpanded ? 'Minimizar para ver mapa' : 'Ver opções de rota'}</span>
          {isExpanded ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
        </button>

        <span className={`text-xs font-semibold flex items-center gap-1 whitespace-nowrap ${riskMeta.textClass}`}>
          {selectedRoute.incidentsOnRoute === 0 ? (
            <ShieldCheck size={14} />
          ) : (
            <AlertTriangle size={14} />
          )}
          {riskMeta.label}
        </span>
      </div>

      {!isExpanded ? (
        /* Minimized / Map-First Dock (~75%+ viewport reserved for map) */
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onToggleExpand}
            className="min-w-0 flex-1 text-left py-1 cursor-pointer"
          >
            <div className="flex items-center gap-1.5">
              <span
                className={`text-sm font-bold truncate ${getRouteAccentColor(
                  selectedRouteIndex
                )}`}
              >
                {getRouteLabel(selectedRouteIndex)}
              </span>
              {selectedRouteIndex === 0 && (
                <ShieldCheck size={15} className="text-emerald-400 shrink-0" />
              )}
            </div>
            <p className="text-xs text-slate-300 tabular-nums truncate mt-0.5">
              {formatRouteDuration(selectedRoute.duration)} ·{' '}
              {formatRouteDistance(selectedRoute.distance)}
              {selectedRoute.incidentsOnRoute > 0
                ? ` · ${selectedRoute.incidentsOnRoute} alertas`
                : ' · Rota limpa'}
            </p>
          </button>

          <button
            type="button"
            onClick={onStartNavigation}
            className="h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-blue-950/50 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Navigation size={15} />
            <span>Navegar</span>
          </button>
        </div>
      ) : (
        /* Expanded Compact Comparison Drawer */
        <div className="space-y-2.5">
          {/* Selected Route Summary Header */}
          <div className="flex items-baseline justify-between gap-2">
            <h2
              className={`text-base font-bold flex items-center gap-1.5 ${getRouteAccentColor(
                selectedRouteIndex
              )}`}
            >
              {getRouteLabel(selectedRouteIndex)}
              {selectedRouteIndex === 0 && (
                <ShieldCheck size={17} className="shrink-0" />
              )}
            </h2>
            <p className="text-xs font-medium text-slate-300 tabular-nums whitespace-nowrap">
              {formatRouteDuration(selectedRoute.duration)} ·{' '}
              {formatRouteDistance(selectedRoute.distance)}
            </p>
          </div>

          {/* Route Alternatives Selector */}
          <div
            className={
              routes.length <= 3
                ? 'grid grid-cols-3 gap-2'
                : 'flex gap-2 overflow-x-auto pb-1 snap-x -mx-4 px-4'
            }
          >
            {routes.map((route, idx) => {
              const isSelected = selectedRouteIndex === idx;
              const borderColor =
                idx === 0
                  ? 'border-emerald-500/80 bg-emerald-500/10'
                  : idx === 1
                  ? 'border-orange-500/80 bg-orange-500/10'
                  : 'border-blue-500/80 bg-blue-500/10';

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectRoute(idx)}
                  className={`${
                    routes.length > 3 ? 'shrink-0 min-w-[120px] snap-start' : 'min-w-0'
                  } py-2 px-2 rounded-xl border transition-all flex flex-col items-start text-left cursor-pointer ${
                    isSelected
                      ? borderColor
                      : 'border-slate-700/80 bg-slate-800/70 hover:bg-slate-800'
                  }`}
                >
                  <span
                    className={`text-[11px] font-bold truncate w-full ${
                      isSelected ? getRouteAccentColor(idx) : 'text-slate-200'
                    }`}
                  >
                    {getRouteLabel(idx)}
                  </span>
                  <span className="text-[10.5px] text-slate-300 tabular-nums whitespace-nowrap mt-0.5 truncate w-full">
                    {formatRouteDuration(route.duration)} ·{' '}
                    {formatRouteDistance(route.distance)}
                  </span>
                  <span
                    className={`text-[10.5px] tabular-nums whitespace-nowrap mt-1 flex items-center gap-1 ${
                      route.incidentsOnRoute > 0
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {route.incidentsOnRoute > 0 ? (
                      <>
                        <AlertTriangle size={10} className="shrink-0" />
                        {route.incidentsOnRoute} alertas
                      </>
                    ) : (
                      <>
                        <ShieldCheck size={10} className="shrink-0" />
                        Limpa
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Compact Inline Safety Notice */}
          {selectedRoute.incidentsOnRoute > 0 && (
            <div className="flex items-center gap-2 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">
              <AlertTriangle size={15} className="text-amber-400 shrink-0" />
              <p className="leading-snug">
                {selectedRoute.incidentsOnRoute} alerta(s) próximos a este trajeto. Redobre a atenção.
              </p>
            </div>
          )}

          {/* Primary In-App Navigation CTA */}
          <button
            type="button"
            onClick={onStartNavigation}
            className="w-full h-11 bg-blue-600 hover:bg-blue-500 active:scale-[0.99] text-white text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-950/50 cursor-pointer whitespace-nowrap"
          >
            <TravelModeIcon mode={travelMode} size={17} />
            <span>Iniciar Navegação · {modeMeta.shortLabel}</span>
          </button>
        </div>
      )}
    </section>
  );
}
