import React from 'react';
import { Source, Layer, Marker } from 'react-map-gl/mapbox';
import { AlertCircle, AlertTriangle, Bike, Car, Eye, Flame, MapPin, Siren, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const markerStyles: Record<string, { border: string; bg: string; shadow: string; pinBg: string; pointerBg: string; textColor: string }> = {
  roubo: {
    border: 'border-white',
    bg: 'bg-red-600',
    shadow: 'shadow-[0_0_16px_rgba(239,68,68,0.85)]',
    pinBg: 'bg-red-600',
    pointerBg: 'bg-red-600',
    textColor: 'text-red-400',
  },
  suspeito: {
    border: 'border-white',
    bg: 'bg-orange-500',
    shadow: 'shadow-[0_0_16px_rgba(249,115,22,0.85)]',
    pinBg: 'bg-orange-500',
    pointerBg: 'bg-orange-500',
    textColor: 'text-orange-400',
  },
  zeladoria: {
    border: 'border-white',
    bg: 'bg-cyan-500',
    shadow: 'shadow-[0_0_16px_rgba(6,182,212,0.85)]',
    pinBg: 'bg-cyan-500',
    pointerBg: 'bg-cyan-500',
    textColor: 'text-cyan-400',
  },
  vandalismo: {
    border: 'border-slate-900',
    bg: 'bg-yellow-400',
    shadow: 'shadow-[0_0_16px_rgba(234,179,8,0.85)]',
    pinBg: 'bg-yellow-400',
    pointerBg: 'bg-yellow-400',
    textColor: 'text-yellow-400',
  },
  outro: {
    border: 'border-white',
    bg: 'bg-slate-600',
    shadow: 'shadow-[0_0_12px_rgba(148,163,184,0.7)]',
    pinBg: 'bg-slate-600',
    pointerBg: 'bg-slate-600',
    textColor: 'text-slate-300',
  },
};

export const normalizeType = (type?: string) => {
  if (!type) return 'outro';
  const t = type.toLowerCase().trim();
  if (t === 'roubo' || t === 'furto' || t === 'assalto' || t === 'roubo/furto') return 'roubo';
  if (t === 'suspeito' || t === 'atividade_suspeita' || t === 'atitude_suspeita') return 'suspeito';
  if (t === 'zeladoria' || t === 'risco' || t === 'alagamento' || t === 'perigo' || t === 'hazard') return 'zeladoria';
  if (t === 'vandalismo' || t === 'pichacao' || t === 'depredacao') return 'vandalismo';
  return 'outro';
};

const getMarkerIcon = (type: string) => {
  const norm = normalizeType(type);
  switch (norm) {
    case 'roubo':
      return <Siren size={15} className="text-white drop-shadow-sm" />;
    case 'suspeito':
      return <Eye size={15} className="text-white drop-shadow-sm" />;
    case 'zeladoria':
      return <AlertTriangle size={15} className="text-white drop-shadow-sm" />;
    case 'vandalismo':
      return <Flame size={15} className="text-slate-950 drop-shadow-sm" />;
    default:
      return <AlertCircle size={15} className="text-white drop-shadow-sm" />;
  }
};

interface MapLayersOverlayProps {
  userLocation: { lat: number; lng: number } | null;
  isMapLoaded: boolean;
  showHeatmap: boolean;
  heatmapData: any;
  filteredReports: any[];
  selectedLocation: any | null;
  highlightedReportIds: string[];
  selectedSearchPlace: { center: [number, number]; text: string; place_name: string } | null;
  guideRouteCoordinates?: [number, number][] | null;
  activePatrols: any[];
  onMarkerClick: (report: any) => void;
  onClearSearchPlace: () => void;
  getLabel: (type: string) => string;
}

export function MapLayersOverlay({
  userLocation,
  isMapLoaded,
  showHeatmap,
  heatmapData,
  filteredReports,
  selectedLocation,
  highlightedReportIds,
  selectedSearchPlace,
  guideRouteCoordinates,
  activePatrols,
  onMarkerClick,
  onClearSearchPlace,
  getLabel,
}: MapLayersOverlayProps) {
  const { t } = useTranslation();

  const guideLineGeoJson = React.useMemo(() => {
    if (!guideRouteCoordinates || guideRouteCoordinates.length < 2) return null;
    return {
      type: 'FeatureCollection' as const,
      features: [
        {
          type: 'Feature' as const,
          properties: {},
          geometry: {
            type: 'LineString' as const,
            coordinates: guideRouteCoordinates,
          },
        },
      ],
    };
  }, [guideRouteCoordinates]);

  const markers = React.useMemo(() => {
    const now = new Date().getTime();

    return filteredReports.map((report) => {
      const isSelected = selectedLocation?.id === report.id;
      const isHighlighted = highlightedReportIds.includes(report.id);
      const normType = normalizeType(report.type);
      const style = markerStyles[normType] || markerStyles['outro'];

      const reportTime = report.createdAt?.toMillis ? report.createdAt.toMillis() : now;
      const ageInHours = (now - reportTime) / (1000 * 60 * 60);

      let opacityClass = 'opacity-100';
      let scaleClass = isSelected ? 'scale-125 z-40' : isHighlighted ? 'scale-125 z-30' : 'hover:scale-110 z-10';

      if (ageInHours > 24) {
        opacityClass = isHighlighted ? 'opacity-90' : 'opacity-70 grayscale';
        scaleClass = isSelected ? 'scale-115 z-40' : isHighlighted ? 'scale-115 z-30' : 'scale-90 hover:scale-105 z-0';
      } else if (ageInHours > 2) {
        opacityClass = 'opacity-95';
      }

      const isGroup = report.visibility === 'group';
      return (
        <Marker
          key={report.id}
          longitude={report.location.lng}
          latitude={report.location.lat}
          anchor="bottom"
          onClick={(e) => {
            e.originalEvent.stopPropagation();
            onMarkerClick(report);
          }}
        >
          <div className={`flex flex-col items-center cursor-pointer transition-all duration-300 ${scaleClass} ${opacityClass}`}>
            <div
              className={`relative w-8 h-8 rounded-full border-2 ${style.border} ${style.pinBg} ${style.shadow} flex items-center justify-center transition-all ${
                isHighlighted ? 'ring-4 ring-blue-400 ring-offset-2 ring-offset-slate-900 shadow-[0_0_24px_rgba(59,130,246,0.9)] animate-bounce' : ''
              }`}
            >
              {isHighlighted && (
                <span className="absolute -inset-3 rounded-full bg-blue-500/50 animate-ping pointer-events-none" />
              )}
              {getMarkerIcon(normType)}
              {isGroup && (
                <span className="absolute -top-1 -right-1 text-[8px] bg-slate-900 border border-slate-700 rounded-full px-0.5 leading-none">🔒</span>
              )}
            </div>
            <div className={`w-2 h-2 -mt-1 rotate-45 ${style.pointerBg} border-r-2 border-b-2 ${style.border}`} />

            {isSelected ? (
              <span className="mt-1 text-[10px] font-bold text-white drop-shadow-md bg-slate-950/95 px-2 py-0.5 rounded-md border border-slate-700 whitespace-nowrap animate-fade-in pointer-events-none">
                {isGroup ? `🔒 ${getLabel(normType)}` : getLabel(normType)}
              </span>
            ) : isHighlighted ? (
              <span className="mt-1 text-[10px] font-bold text-blue-200 drop-shadow-md bg-slate-950/95 px-2 py-0.5 rounded-full border border-blue-500/70 whitespace-nowrap animate-fade-in pointer-events-none flex items-center gap-1 shadow-xl">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                {report.location?.address?.split(',')[0] || getLabel(normType)}
              </span>
            ) : null}
          </div>
        </Marker>
      );
    });
  }, [filteredReports, selectedLocation, highlightedReportIds, onMarkerClick, getLabel]);

  return (
    <>
      {userLocation && (
        <Marker longitude={userLocation.lng} latitude={userLocation.lat} anchor="center">
          <div className="relative flex items-center justify-center">
            <div className="absolute w-12 h-12 bg-blue-500/30 rounded-full animate-ping" />
            <div className="relative w-4 h-4 bg-blue-500 border-[2px] border-white rounded-full shadow-[0_0_15px_rgba(59,130,246,0.8)]" />
          </div>
        </Marker>
      )}

      {isMapLoaded && showHeatmap && (
        <Source id="heatmap-source" type="geojson" data={heatmapData}>
          <Layer
            id="heatmap-layer"
            type="heatmap"
            paint={{
              'heatmap-weight': [
                'interpolate',
                ['linear'],
                ['get', 'weight'],
                0, 0.4,
                1, 1.2,
                2, 2.2,
              ],
              'heatmap-intensity': [
                'interpolate',
                ['linear'],
                ['zoom'],
                0, 1.3,
                9, 2.0,
                13, 3.2,
                15, 4.8,
                18, 6.5,
              ],
              'heatmap-color': [
                'interpolate',
                ['linear'],
                ['heatmap-density'],
                0, 'rgba(0,0,0,0)',
                0.12, 'rgba(37,99,235,0.3)',
                0.25, 'rgba(234,179,8,0.7)',
                0.45, 'rgba(249,115,22,0.92)',
                0.70, 'rgba(239,68,68,0.98)',
                0.90, 'rgba(220,38,38,1)',
                1.0, 'rgba(153,27,27,1)',
              ],
              'heatmap-radius': [
                'interpolate',
                ['linear'],
                ['zoom'],
                0, 12,
                9, 26,
                12, 45,
                14, 65,
                16, 90,
                18, 120,
              ],
              'heatmap-opacity': 0.88,
            }}
          />
        </Source>
      )}

      {isMapLoaded && guideLineGeoJson && (
        <Source id="map-guide-line-source" type="geojson" data={guideLineGeoJson}>
          <Layer
            id="map-guide-line-glow"
            type="line"
            layout={{ 'line-join': 'round', 'line-cap': 'round' }}
            paint={{
              'line-color': '#38bdf8',
              'line-width': 9,
              'line-opacity': 0.28,
              'line-blur': 3,
            }}
          />
          <Layer
            id="map-guide-line-dash"
            type="line"
            layout={{ 'line-join': 'round', 'line-cap': 'round' }}
            paint={{
              'line-color': '#38bdf8',
              'line-width': 4.5,
              'line-dasharray': [2.2, 1.4],
              'line-opacity': 0.95,
            }}
          />
        </Source>
      )}

      {markers}

      {selectedSearchPlace && (
        <Marker
          longitude={selectedSearchPlace.center[0]}
          latitude={selectedSearchPlace.center[1]}
          anchor="bottom"
          style={{ zIndex: 60 }}
        >
          <div className="relative flex flex-col items-center group cursor-pointer animate-fade-in select-none">
            <div className="w-10 h-10 bg-blue-600 border-2 border-white rounded-full shadow-[0_0_20px_rgba(37,99,235,0.9)] flex items-center justify-center text-white">
              <MapPin size={22} className="fill-white" />
            </div>
            <div className="w-2.5 h-2.5 -mt-1 rotate-45 bg-blue-600 border-r-2 border-b-2 border-white" />
            <div className="mt-1 bg-slate-950/95 text-white text-xs font-bold px-3 py-1 rounded-lg border border-blue-500/60 shadow-xl flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
              <span className="max-w-[200px] truncate">{selectedSearchPlace.text}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onClearSearchPlace();
                }}
                className="ml-1 text-slate-400 hover:text-white p-0.5 rounded hover:bg-slate-800"
                title="Remover ponto"
              >
                <X size={12} />
              </button>
            </div>
          </div>
        </Marker>
      )}

      {activePatrols.map((patrol) => {
        if (!patrol.location || !patrol.location.lat || !patrol.location.lng) return null;
        return (
          <Marker
            key={patrol.id}
            longitude={patrol.location.lng}
            latitude={patrol.location.lat}
            anchor="center"
            style={{ zIndex: 50 }}
          >
            <div className="relative flex flex-col items-center justify-center">
              <div className="absolute w-12 h-12 bg-blue-500/30 rounded-full animate-ping" />
              <div className="relative w-10 h-10 bg-slate-900 border-2 border-blue-500 rounded-full shadow-[0_0_15px_rgba(59,130,246,0.8)] flex items-center justify-center">
                {patrol.vehicleType === 'motorcycle' ? (
                  <Bike size={20} className="text-blue-400" />
                ) : (
                  <Car size={20} className="text-blue-400" />
                )}
              </div>
              <span className="mt-1 bg-slate-900/90 text-blue-400 text-[9px] font-bold px-2 py-0.5 rounded border border-blue-500/50 uppercase">
                {patrol.vehicleType === 'motorcycle' ? t('map.patrolMotorcycle', 'Tático Móvel') : t('map.patrolCar', 'Viatura')}
              </span>
            </div>
          </Marker>
        );
      })}
    </>
  );
}
