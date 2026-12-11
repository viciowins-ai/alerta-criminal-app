import React from 'react';
import { Flame, MapPin, Navigation, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface MapStatusBadgesProps {
  geoError: string | null;
  activeFilter: string | null;
  showHeatmap: boolean;
  showFilteredList: boolean;
  hasSelectedLocation: boolean;
  filteredReports: any[];
  selectedSearchPlace: { center: [number, number]; text: string; place_name: string } | null;
  guideInfo: { distanceMeters: number; durationSeconds?: number; isDirectFallback?: boolean } | null;
  onFocusFilteredReports: () => void;
  onDisableHeatmap: () => void;
  onCloseFilteredList: () => void;
  onSelectFilteredReport: (report: any) => void;
  onClearSearchPlace: () => void;
  onNavigateSearchPlace: (destination: string) => void;
  getLabel: (type: string) => string;
}

export function MapStatusBadges({
  geoError,
  activeFilter,
  showHeatmap,
  showFilteredList,
  hasSelectedLocation,
  filteredReports,
  selectedSearchPlace,
  guideInfo,
  onFocusFilteredReports,
  onDisableHeatmap,
  onCloseFilteredList,
  onSelectFilteredReport,
  onClearSearchPlace,
  onNavigateSearchPlace,
  getLabel,
}: MapStatusBadgesProps) {
  const { t } = useTranslation();

  const filterDotClass =
    activeFilter === 'roubo'
      ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.9)]'
      : activeFilter === 'suspeito'
      ? 'bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.9)]'
      : activeFilter === 'zeladoria'
      ? 'bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.9)]'
      : activeFilter === 'vandalismo'
      ? 'bg-yellow-400 shadow-[0_0_8px_rgba(234,179,8,0.9)]'
      : 'bg-slate-400';

  return (
    <>
      {geoError && (
        <div className="absolute top-20 left-4 right-4 z-50 bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded shadow-md animate-fade-in">
          <p className="font-bold">{t('map.gpsError', 'Erro de GPS')}</p>
          <p className="text-sm">{geoError}</p>
        </div>
      )}

      {activeFilter && (
        <div className="absolute top-[calc(4.5rem+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-20 animate-fade-in pointer-events-auto">
          <button
            onClick={onFocusFilteredReports}
            disabled={filteredReports.length === 0}
            className={`group bg-slate-950/95 backdrop-blur-md border px-3.5 py-1.5 rounded-full shadow-2xl flex items-center gap-2 text-xs transition-all duration-200 select-none ${
              filteredReports.length > 0
                ? 'cursor-pointer hover:scale-105 active:scale-95 hover:bg-slate-900 border-slate-700/80 hover:border-blue-500/70 shadow-blue-950/30'
                : 'opacity-75 cursor-default border-slate-800'
            }`}
            title={filteredReports.length > 0 ? t('map.tapToLocate', 'Toque para enquadrar no mapa') : undefined}
          >
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 animate-pulse ${filterDotClass}`} />
            <span className="text-slate-200 font-medium whitespace-nowrap">
              {filteredReports.length === 0
                ? t('map.noReportsInFilter', 'Nenhum alerta deste tipo nesta área')
                : `${filteredReports.length} ${
                    filteredReports.length === 1
                      ? t('map.reportCountOne', 'alerta exibido')
                      : t('map.reportCountMany', 'alertas exibidos')
                  }`}
            </span>
            {filteredReports.length > 0 && (
              <span className="flex items-center gap-1 pl-1 text-[11px] text-blue-400 group-hover:text-blue-300 font-semibold border-l border-slate-700/70">
                <MapPin size={12} className="shrink-0 transition-transform group-hover:-translate-y-0.5" />
                <span className="hidden xs:inline sm:inline">{t('map.viewOnMap', 'Ver no mapa')}</span>
              </span>
            )}
          </button>
        </div>
      )}

      {showHeatmap && !activeFilter && (
        <div className="absolute top-[calc(4.5rem+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-20 animate-fade-in pointer-events-auto">
          <div className="bg-slate-950/95 backdrop-blur-md border border-orange-500/50 px-3.5 py-1.5 rounded-full shadow-xl shadow-orange-950/30 flex items-center gap-2 text-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.9)] animate-pulse" />
            <span className="text-white font-semibold flex items-center gap-1.5 whitespace-nowrap">
              <Flame size={14} className="text-orange-400" />
              Mapa de Calor Ativo
            </span>
            <div className="hidden sm:flex items-center gap-1 text-[10px] pl-1.5 border-l border-slate-700">
              <span className="w-2 h-2 rounded-full bg-yellow-400 inline-block" />
              <span className="text-slate-300">Atenção</span>
              <span className="w-2 h-2 rounded-full bg-orange-500 inline-block ml-1" />
              <span className="text-orange-300">Risco</span>
              <span className="w-2 h-2 rounded-full bg-red-600 inline-block ml-1" />
              <span className="text-red-400 font-bold">Alto Perigo</span>
            </div>
            <button
              onClick={onDisableHeatmap}
              className="text-slate-400 hover:text-white ml-1 p-0.5 rounded hover:bg-slate-800 transition-colors"
              title="Desativar Mapa de Calor"
            >
              <X size={12} />
            </button>
          </div>
        </div>
      )}

      {showFilteredList && filteredReports.length > 1 && !hasSelectedLocation && (
        <div className="absolute bottom-[calc(5.75rem+env(safe-area-inset-bottom))] left-4 right-20 max-w-sm z-30 bg-slate-950/95 backdrop-blur-md border border-slate-700/80 rounded-2xl p-3 shadow-2xl animate-fade-in">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${activeFilter ? filterDotClass : 'bg-blue-400'}`} />
              <span className="text-xs font-bold text-white truncate">
                {filteredReports.length} {t('map.alertsFoundOnMap', 'alertas localizados no mapa')}
              </span>
            </div>
            <button
              onClick={onCloseFilteredList}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors shrink-0"
              title="Fechar"
            >
              <X size={14} />
            </button>
          </div>

          <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto pr-1">
            {filteredReports.map((report, idx) => (
              <button
                key={report.id}
                onClick={() => onSelectFilteredReport(report)}
                className="w-full text-left p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-blue-500/50 transition-all flex items-center justify-between group cursor-pointer"
              >
                <div className="min-w-0 flex-1 pr-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 shrink-0">
                      #{idx + 1}
                    </span>
                    <p className="text-xs font-semibold text-slate-200 truncate group-hover:text-white">
                      {report.location?.address || getLabel(report.type)}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 flex items-center gap-1 text-[11px] font-semibold text-blue-400 group-hover:text-blue-300">
                  <span>{t('map.view', 'Ver')}</span>
                  <Navigation size={12} />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
      {selectedSearchPlace && !hasSelectedLocation && !(showFilteredList && filteredReports.length > 1) && (
        <div className="absolute bottom-[calc(5.75rem+env(safe-area-inset-bottom))] left-3.5 right-20 max-w-sm z-30 bg-slate-950/95 backdrop-blur-xl border border-sky-500/40 rounded-2xl p-3.5 shadow-2xl shadow-black/60 animate-fade-in">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse shrink-0" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                  {t('map.guideLineTitle', 'Linha guia até o local')}
                </span>
              </div>
              <p className="text-sm font-bold text-white leading-snug break-words mt-0.5">
                {selectedSearchPlace.text}
              </p>
              {guideInfo ? (
                <p className="text-xs text-slate-300 mt-1 flex items-center gap-1.5 flex-wrap">
                  <span className="font-semibold text-sky-300">
                    {guideInfo.distanceMeters < 1000
                      ? `${Math.round(guideInfo.distanceMeters)} m`
                      : `${(guideInfo.distanceMeters / 1000).toFixed(1)} km`}
                  </span>
                  {typeof guideInfo.durationSeconds === 'number' && guideInfo.durationSeconds > 0 && (
                    <>
                      <span className="text-slate-600">•</span>
                      <span>
                        ~{Math.max(1, Math.round(guideInfo.durationSeconds / 60))} min
                      </span>
                    </>
                  )}
                  {guideInfo.isDirectFallback && (
                    <span className="text-[11px] text-slate-400">(linha direta)</span>
                  )}
                </p>
              ) : (
                <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                  {selectedSearchPlace.place_name}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClearSearchPlace}
              className="text-slate-400 hover:text-white p-1.5 -mr-1 -mt-1 rounded-lg hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
              title={t('map.clearGuide', 'Limpar linha guia')}
              aria-label={t('map.clearGuide', 'Limpar linha guia')}
            >
              <X size={15} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigateSearchPlace(selectedSearchPlace.place_name || selectedSearchPlace.text)}
            className="mt-2.5 w-full h-9 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-blue-950/50 cursor-pointer"
          >
            <Navigation size={14} />
            <span>{t('map.openSafeRoute', 'Traçar Rota Segura')}</span>
          </button>
        </div>
      )}
    </>
  );
}
