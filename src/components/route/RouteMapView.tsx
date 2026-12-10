import React, { useEffect, useMemo, useRef, useState } from 'react';
import Map, { Source, Layer, Marker, MapRef } from 'react-map-gl/mapbox';
import {
  AlertCircle,
  AlertTriangle,
  Eye,
  Flame,
  MapPin,
  Siren,
  X,
} from 'lucide-react';
import {
  CalculatedRoute,
  Coordinates,
  DestinationPlace,
  NormalizedReportType,
  RiskZone,
  RouteReport,
  TRAVEL_MODE_META,
  TravelMode,
  getReportLabel,
  normalizeReportType,
} from '../../utils/routeUtils';

const markerStyles: Record<
  NormalizedReportType,
  { border: string; pinBg: string; pointerBg: string; shadow: string }
> = {
  roubo: {
    border: 'border-white',
    pinBg: 'bg-red-600',
    pointerBg: 'bg-red-600',
    shadow: 'shadow-[0_0_16px_rgba(239,68,68,0.85)]',
  },
  suspeito: {
    border: 'border-white',
    pinBg: 'bg-orange-500',
    pointerBg: 'bg-orange-500',
    shadow: 'shadow-[0_0_16px_rgba(249,115,22,0.85)]',
  },
  zeladoria: {
    border: 'border-white',
    pinBg: 'bg-cyan-500',
    pointerBg: 'bg-cyan-500',
    shadow: 'shadow-[0_0_16px_rgba(6,182,212,0.85)]',
  },
  vandalismo: {
    border: 'border-slate-900',
    pinBg: 'bg-yellow-400',
    pointerBg: 'bg-yellow-400',
    shadow: 'shadow-[0_0_16px_rgba(234,179,8,0.85)]',
  },
  outro: {
    border: 'border-white',
    pinBg: 'bg-slate-600',
    pointerBg: 'bg-slate-600',
    shadow: 'shadow-[0_0_12px_rgba(148,163,184,0.7)]',
  },
};

function getMarkerIcon(normType: NormalizedReportType) {
  switch (normType) {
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
}

interface RouteMapViewProps {
  mapRef: React.RefObject<MapRef | null>;
  mapboxToken: string;
  isMapLoaded: boolean;
  onMapLoad: () => void;
  userLocation: Coordinates | null;
  destination: DestinationPlace | null;
  routes: CalculatedRoute[];
  selectedRouteIndex: number;
  reports: RouteReport[];
  riskZones: RiskZone[];
  isNavigating?: boolean;
  travelMode?: TravelMode;
  userBearing?: number;
  followUser?: boolean;
  onUserMapInteraction?: () => void;
  onMapTap?: () => void;
}

export function RouteMapView({
  mapRef,
  mapboxToken,
  isMapLoaded,
  onMapLoad,
  userLocation,
  destination,
  routes,
  selectedRouteIndex,
  reports,
  riskZones,
  isNavigating = false,
  travelMode = 'driving',
  userBearing = 0,
  followUser = true,
  onUserMapInteraction,
  onMapTap,
}: RouteMapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeReport, setActiveReport] = useState<RouteReport | null>(null);

  // Keep Mapbox canvas perfectly sized whenever the bottom sheet expands or collapses
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      mapRef.current?.resize();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [mapRef]);

  // Smoothly track user location and heading in 3D perspective during active navigation
  useEffect(() => {
    if (!isNavigating || !followUser || !userLocation || !mapRef.current) return;
    const modeMeta = TRAVEL_MODE_META[travelMode];
    mapRef.current.easeTo({
      center: [userLocation.lng, userLocation.lat],
      zoom: modeMeta.navZoom,
      pitch: modeMeta.navPitch,
      bearing: userBearing,
      duration: 650,
      essential: true,
    });
  }, [isNavigating, travelMode, followUser, userLocation, userBearing, mapRef]);

  const heatmapData = useMemo(() => {
    const features = riskZones
      .filter((z) => z.location?.lat && z.location?.lng)
      .map((zone) => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [zone.location.lng, zone.location.lat],
        },
        properties: { intensity: zone.intensity || 0.8 },
      }));

    return { type: 'FeatureCollection', features };
  }, [riskZones]);

  const markers = useMemo(() => {
    const now = Date.now();

    return reports
      .filter((r) => r.location?.lat && r.location?.lng)
      .map((report) => {
        const normType = normalizeReportType(report.type);
        const style = markerStyles[normType] || markerStyles.outro;
        const reportTime = report.createdAt?.toMillis
          ? report.createdAt.toMillis()
          : now;
        const ageInHours = (now - reportTime) / (1000 * 60 * 60);

        const isSelected = activeReport?.id === report.id;
        let opacityClass = 'opacity-100';
        let scaleClass = isSelected ? 'scale-125' : 'hover:scale-110';

        if (ageInHours > 24) {
          opacityClass = 'opacity-70 grayscale';
          scaleClass = isSelected ? 'scale-115' : 'scale-90 hover:scale-105';
        } else if (ageInHours > 2) {
          opacityClass = 'opacity-95';
        }

        const isGroup = report.visibility === 'group';

        return (
          <Marker
            key={report.id}
            longitude={report.location!.lng}
            latitude={report.location!.lat}
            anchor="bottom"
            style={{ zIndex: isSelected ? 8 : 2 }}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveReport(isSelected ? null : report);
              }}
              className={`flex flex-col items-center cursor-pointer transition-all duration-300 ${scaleClass} ${opacityClass}`}
              title={getReportLabel(report.type)}
              aria-label={getReportLabel(report.type)}
            >
              <div
                className={`relative w-8 h-8 rounded-full border-2 ${style.border} ${style.pinBg} ${style.shadow} flex items-center justify-center transition-all ${
                  isSelected ? 'ring-2 ring-white' : ''
                }`}
              >
                {getMarkerIcon(normType)}
                {isGroup && (
                  <span className="absolute -top-1 -right-1 text-[8px] bg-slate-900 border border-slate-700 rounded-full px-0.5 leading-none">
                    🔒
                  </span>
                )}
              </div>
              <div
                className={`w-2 h-2 -mt-1 rotate-45 ${style.pointerBg} border-r-2 border-b-2 ${style.border}`}
              />
            </button>
          </Marker>
        );
      });
  }, [reports, activeReport]);

  const alternativeRoutesGeoJson = useMemo(() => {
    const features = routes
      .map((route, idx) => ({ route, idx }))
      .filter(({ idx }) => idx !== selectedRouteIndex)
      .map(({ route, idx }) => ({
        type: 'Feature',
        properties: { idx },
        geometry: route.geometry,
      }));
    return { type: 'FeatureCollection', features };
  }, [routes, selectedRouteIndex]);

  const selectedRoute = routes[selectedRouteIndex];

  return (
    <div ref={containerRef} className="w-full h-full relative">
      <Map
        ref={mapRef}
        reuseMaps
        initialViewState={{
          longitude: userLocation?.lng || -46.6366,
          latitude: userLocation?.lat || -23.5552,
          zoom: 14.5,
          pitch: 0,
          bearing: 0,
        }}
        onLoad={onMapLoad}
        onDragStart={() => {
          if (isNavigating) {
            onUserMapInteraction?.();
          }
        }}
        onClick={() => {
          if (activeReport) {
            setActiveReport(null);
            return;
          }
          onMapTap?.();
        }}
        mapStyle="mapbox://styles/mapbox/streets-v12"
        mapboxAccessToken={mapboxToken}
        style={{ width: '100%', height: '100%' }}
        onError={(e) =>
          console.warn('Mapbox warning:', e.error?.message || 'Erro no mapa')
        }
      >
        {userLocation && (
          <Marker
            longitude={userLocation.lng}
            latitude={userLocation.lat}
            anchor="center"
            style={{ zIndex: 7 }}
          >
            {isNavigating ? (
              <div className="relative flex items-center justify-center">
                <div className="absolute w-12 h-12 bg-blue-500/25 rounded-full animate-ping" />
                <div
                  className="relative w-9 h-9 bg-blue-600 border-[2.5px] border-white rounded-full shadow-[0_0_18px_rgba(59,130,246,0.95)] flex items-center justify-center transition-transform duration-300"
                  style={{
                    transform: followUser ? 'rotate(0deg)' : `rotate(${userBearing}deg)`,
                  }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="white"
                    aria-hidden="true"
                  >
                    <path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z" />
                  </svg>
                </div>
              </div>
            ) : (
              <div className="relative flex items-center justify-center">
                <div className="absolute w-10 h-10 bg-blue-500/30 rounded-full animate-ping" />
                <div className="relative w-4 h-4 bg-blue-500 border-[2px] border-white rounded-full shadow-[0_0_15px_rgba(59,130,246,0.85)]" />
              </div>
            )}
          </Marker>
        )}

        {destination && (
          <Marker
            longitude={destination.lng}
            latitude={destination.lat}
            anchor="bottom"
            style={{ zIndex: 9 }}
          >
            <div className="flex flex-col items-center select-none">
              <div className="w-9 h-9 bg-red-600 border-2 border-white rounded-full shadow-[0_0_18px_rgba(239,68,68,0.85)] flex items-center justify-center text-white">
                <MapPin size={20} className="fill-white" />
              </div>
              <div className="w-2.5 h-2.5 -mt-1 rotate-45 bg-red-600 border-r-2 border-b-2 border-white" />
            </div>
          </Marker>
        )}

        {/* Unselected alternative routes rendered softly beneath */}
        {isMapLoaded && alternativeRoutesGeoJson.features.length > 0 && (
          <Source
            id="alternative-routes-source"
            type="geojson"
            data={alternativeRoutesGeoJson as any}
          >
            <Layer
              id="route-layer-alternatives"
              type="line"
              layout={{ 'line-join': 'round', 'line-cap': 'round' }}
              paint={{
                'line-color': '#64748B',
                'line-width': 5,
                'line-opacity': 0.55,
                'line-dasharray': [1.5, 1.5],
              }}
            />
          </Source>
        )}

        {/* Selected route highlighted on top */}
        {isMapLoaded && selectedRoute && (
          <Source
            id="selected-route-source"
            type="geojson"
            data={{
              type: 'Feature',
              properties: {},
              geometry: selectedRoute.geometry,
            } as any}
          >
            <Layer
              id="route-layer-selected-bg"
              type="line"
              layout={{ 'line-join': 'round', 'line-cap': 'round' }}
              paint={{
                'line-color':
                  selectedRouteIndex === 0
                    ? '#10B981'
                    : selectedRouteIndex === 1
                    ? '#F97316'
                    : '#3B82F6',
                'line-width': 8,
                'line-opacity': 0.9,
              }}
            />
            <Layer
              id="route-layer-selected-fg"
              type="line"
              layout={{ 'line-join': 'round', 'line-cap': 'round' }}
              paint={{
                'line-color': '#ffffff',
                'line-width': 2.5,
                'line-opacity': 0.65,
              }}
            />
          </Source>
        )}

        {isMapLoaded && (
          <Source
            id="route-heatmap-source"
            type="geojson"
            data={heatmapData as any}
          >
            <Layer
              id="heatmap-layer"
              type="heatmap"
              paint={{
                'heatmap-weight': ['get', 'intensity'],
                'heatmap-intensity': 1,
                'heatmap-color': [
                  'interpolate',
                  ['linear'],
                  ['heatmap-density'],
                  0,
                  'rgba(0,0,0,0)',
                  0.2,
                  'rgba(220,38,38,0.2)',
                  0.4,
                  'rgba(239,68,68,0.4)',
                  0.6,
                  'rgba(248,113,113,0.6)',
                  0.8,
                  'rgba(252,165,165,0.8)',
                  1,
                  'rgba(254,226,226,1)',
                ],
                'heatmap-radius': 45,
                'heatmap-opacity': 0.6,
              }}
            />
          </Source>
        )}

        {markers}
      </Map>

      {/* Lightweight tapped incident info card */}
      {activeReport && (
        <div
          className={`absolute ${
            isNavigating ? 'top-[108px]' : 'top-[122px]'
          } left-3 right-3 z-20 bg-slate-950/95 backdrop-blur-md border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-xl flex items-center justify-between gap-3`}
        >
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate">
              {getReportLabel(activeReport.type)}
            </p>
            {activeReport.location?.address && (
              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                {activeReport.location.address}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setActiveReport(null)}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-white rounded-lg cursor-pointer shrink-0"
            aria-label="Fechar aviso"
          >
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
