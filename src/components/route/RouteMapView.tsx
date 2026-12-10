import React, { useEffect, useMemo, useRef, useState } from 'react';
import Map, { Source, Layer, Marker, MapRef } from 'react-map-gl/mapbox';
import { AlertCircle, MapPin, X } from 'lucide-react';
import {
  CalculatedRoute,
  Coordinates,
  DestinationPlace,
  RiskZone,
  RouteReport,
  getReportLabel,
} from '../../utils/routeUtils';

const colorStyles: Record<string, string> = {
  roubo: 'border-red-500 text-red-400 bg-slate-950 shadow-md shadow-red-950/50',
  suspeito:
    'border-orange-400 text-orange-400 bg-slate-950 shadow-md shadow-orange-950/40',
  vandalismo:
    'border-yellow-400 text-yellow-400 bg-slate-950 shadow-md shadow-yellow-950/40',
  zeladoria:
    'border-cyan-400 text-cyan-400 bg-slate-950 shadow-md shadow-cyan-950/40',
  outro:
    'border-slate-400 text-slate-300 bg-slate-950 shadow-md shadow-black/40',
};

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
        const colorClass = colorStyles[report.type] || colorStyles.outro;
        const reportTime = report.createdAt?.toMillis
          ? report.createdAt.toMillis()
          : now;
        const ageInHours = (now - reportTime) / (1000 * 60 * 60);

        let opacityClass = 'opacity-100';
        let scaleClass = 'hover:scale-110';

        if (ageInHours > 24) {
          opacityClass = 'opacity-50 grayscale';
          scaleClass = 'scale-90 hover:scale-100';
        } else if (ageInHours > 2) {
          opacityClass = 'opacity-85';
        }

        const isSelected = activeReport?.id === report.id;

        return (
          <Marker
            key={report.id}
            longitude={report.location!.lng}
            latitude={report.location!.lat}
            anchor="center"
            style={{ zIndex: isSelected ? 8 : 2 }}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveReport(isSelected ? null : report);
              }}
              className={`w-7 h-7 rounded-full border-2 flex items-center justify-center cursor-pointer transition-transform duration-200 ${colorClass} ${scaleClass} ${opacityClass} ${
                isSelected ? 'ring-2 ring-white scale-110' : ''
              }`}
              title={getReportLabel(report.type)}
              aria-label={getReportLabel(report.type)}
            >
              <AlertCircle size={13} />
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
            style={{ zIndex: 6 }}
          >
            <div className="relative flex items-center justify-center">
              <div className="absolute w-10 h-10 bg-blue-500/30 rounded-full animate-ping" />
              <div className="relative w-4 h-4 bg-blue-500 border-[2.5px] border-white rounded-full shadow-[0_0_14px_rgba(59,130,246,0.85)]" />
            </div>
          </Marker>
        )}

        {destination && (
          <Marker
            longitude={destination.lng}
            latitude={destination.lat}
            anchor="bottom"
            style={{ zIndex: 9 }}
          >
            <div className="flex flex-col items-center">
              <div className="w-9 h-9 bg-slate-950 rounded-full border-2 border-red-400 shadow-[0_0_14px_rgba(248,113,113,0.7)] flex items-center justify-center">
                <MapPin size={18} className="text-red-400" />
              </div>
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
        <div className="absolute top-[68px] left-3 right-3 z-20 bg-slate-950/95 backdrop-blur-md border border-slate-700/80 rounded-xl px-3.5 py-2.5 shadow-xl flex items-center justify-between gap-3">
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
