import i18n from '../i18n/config';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface DestinationPlace {
  lat: number;
  lng: number;
  name: string;
}

export interface SearchSuggestion {
  id: string;
  text: string;
  place_name: string;
  center: [number, number];
  relevance: number;
  source: 'osm' | 'mapbox';
}

export interface RouteReport {
  id: string;
  type: string;
  location?: {
    lat: number;
    lng: number;
    address?: string;
  };
  createdAt?: any;
  visibility?: string;
  groupId?: string;
  groupName?: string;
  authorId?: string;
  status?: string;
}

export interface RiskZone {
  id: string;
  location: Coordinates;
  intensity?: number;
}

export interface CalculatedRoute {
  duration: number;
  distance: number;
  geometry: {
    type: string;
    coordinates: [number, number][];
  };
  riskScore: number;
  incidentsOnRoute: number;
  isFastest?: boolean;
  isSafest?: boolean;
  isCompletelySafe?: boolean;
}

export function deg2rad(deg: number): number {
  return deg * (Math.PI / 180);
}

export function getDistanceFromLatLonInKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) *
      Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export type NormalizedReportType =
  | 'roubo'
  | 'suspeito'
  | 'zeladoria'
  | 'vandalismo'
  | 'outro';

export function normalizeReportType(type?: string): NormalizedReportType {
  if (!type) return 'outro';
  const t = type.toLowerCase().trim();
  if (t === 'roubo' || t === 'furto' || t === 'assalto' || t === 'roubo/furto') {
    return 'roubo';
  }
  if (
    t === 'suspeito' ||
    t === 'atividade_suspeita' ||
    t === 'atitude_suspeita'
  ) {
    return 'suspeito';
  }
  if (
    t === 'zeladoria' ||
    t === 'risco' ||
    t === 'alagamento' ||
    t === 'perigo' ||
    t === 'hazard'
  ) {
    return 'zeladoria';
  }
  if (t === 'vandalismo' || t === 'pichacao' || t === 'depredacao') {
    return 'vandalismo';
  }
  return 'outro';
}

export function getReportLabel(type: string): string {
  const norm = normalizeReportType(type);
  switch (norm) {
    case 'roubo':
      return i18n.t('report.types.roubo', 'Roubo/Furto');
    case 'suspeito':
      return i18n.t('report.types.suspeito', 'Atividade Suspeita');
    case 'zeladoria':
      return i18n.t('report.types.zeladoria', 'Zeladoria / Risco');
    case 'vandalismo':
      return i18n.t('report.types.vandalismo', 'Vandalismo');
    default:
      return i18n.t('report.types.outro', 'Outro');
  }
}

export function formatRouteDuration(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}min` : `${h}h`;
  }
  return `${mins} min`;
}

export function formatRouteDistance(meters: number): string {
  const km = Math.round(meters / 100) / 10;
  return `${km.toFixed(1)} km`;
}

export function getRouteRiskMeta(incidentsOnRoute: number) {
  if (incidentsOnRoute === 0) {
    return {
      label: 'Baixo risco',
      textClass: 'text-emerald-400',
      level: 'low' as const,
    };
  }
  if (incidentsOnRoute <= 3) {
    return {
      label: 'Risco moderado',
      textClass: 'text-amber-400',
      level: 'moderate' as const,
    };
  }
  return {
    label: 'Risco elevado',
    textClass: 'text-red-400',
    level: 'high' as const,
  };
}

export function getRouteBounds(
  coords: [number, number][]
): [[number, number], [number, number]] | null {
  if (!coords || coords.length === 0) return null;
  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (const [lng, lat] of coords) {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }

  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}

export async function searchRouteDestinations(
  searchQuery: string,
  userLocation: Coordinates | null,
  mapboxToken: string
): Promise<SearchSuggestion[]> {
  const trimmed = searchQuery.trim();
  if (trimmed.length < 3) return [];

  const normalizedTerms = trimmed
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/\s+/)
    .filter(Boolean);

  const proximity = userLocation
    ? `&proximity=${userLocation.lng},${userLocation.lat}`
    : '';
  const viewbox = userLocation
    ? `&viewbox=${userLocation.lng - 0.5},${userLocation.lat + 0.5},${userLocation.lng + 0.5},${userLocation.lat - 0.5}&bounded=0`
    : '';

  const promises: Promise<SearchSuggestion[]>[] = [];

  promises.push(
    fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(trimmed)}&countrycodes=br&limit=6&addressdetails=1${viewbox}`
    )
      .then((r) => (r.ok ? r.json() : []))
      .then((data) =>
        Array.isArray(data)
          ? data.map((item: any) => ({
              id: `osm-${item.place_id}`,
              text:
                item.name ||
                (item.display_name ? item.display_name.split(',')[0] : trimmed),
              place_name: item.display_name,
              center: [parseFloat(item.lon), parseFloat(item.lat)] as [
                number,
                number,
              ],
              relevance: 1.0,
              source: 'osm' as const,
            }))
          : []
      )
      .catch(() => [])
  );

  if (mapboxToken) {
    promises.push(
      fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(trimmed)}.json?access_token=${mapboxToken}&country=br${proximity}`
      )
        .then((r) => (r.ok ? r.json() : { features: [] }))
        .then((data) =>
          (data.features || []).map((feat: any) => ({
            id: feat.id,
            text: feat.text,
            place_name: feat.place_name,
            center: feat.center as [number, number],
            relevance: feat.relevance || 0.8,
            source: 'mapbox' as const,
          }))
        )
        .catch(() => [])
    );
  }

  const settled = await Promise.all(promises);
  const allResults = settled.flat();

  allResults.sort((a, b) => {
    const aText = `${a.text} ${a.place_name}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const bText = `${b.text} ${b.place_name}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const aMatches = normalizedTerms.filter((t) => aText.includes(t)).length;
    const bMatches = normalizedTerms.filter((t) => bText.includes(t)).length;
    if (aMatches !== bMatches) return bMatches - aMatches;
    return (b.relevance || 0.8) - (a.relevance || 0.8);
  });

  const uniqueResults: SearchSuggestion[] = [];
  for (const item of allResults) {
    const isDup = uniqueResults.some((u) => {
      const dLng = Math.abs(u.center[0] - item.center[0]);
      const dLat = Math.abs(u.center[1] - item.center[1]);
      return dLng < 0.002 && dLat < 0.002;
    });
    if (!isDup) uniqueResults.push(item);
  }

  return uniqueResults.slice(0, 8);
}

export async function fetchSafeRoutes(
  origin: Coordinates,
  dest: Coordinates,
  reports: RouteReport[],
  mapboxToken: string
): Promise<CalculatedRoute[]> {
  if (!mapboxToken) {
    throw new Error('Token do Mapbox não configurado.');
  }

  const urlDirect = `https://api.mapbox.com/directions/v5/mapbox/driving/${origin.lng},${origin.lat};${dest.lng},${dest.lat}?alternatives=true&geometries=geojson&overview=full&access_token=${mapboxToken}`;

  const dx = dest.lng - origin.lng;
  const dy = dest.lat - origin.lat;
  const length = Math.sqrt(dx * dx + dy * dy);
  const urls = [urlDirect];

  if (length > 0.002) {
    const midLng = origin.lng + dx * 0.5;
    const midLat = origin.lat + dy * 0.5;
    const radius = Math.max(0.004, length * 0.4);
    const baseAngle = Math.atan2(dy, dx);
    const angles = [baseAngle + Math.PI / 2, baseAngle - Math.PI / 2];

    for (const angle of angles) {
      const wpLng = midLng + Math.cos(angle) * radius;
      const wpLat = midLat + Math.sin(angle) * radius;
      urls.push(
        `https://api.mapbox.com/directions/v5/mapbox/driving/${origin.lng},${origin.lat};${wpLng},${wpLat};${dest.lng},${dest.lat}?alternatives=true&geometries=geojson&overview=full&access_token=${mapboxToken}`
      );
    }
  }

  const responses = await Promise.all(
    urls.map((url) => fetch(url).catch(() => null))
  );

  let allRoutes: any[] = [];
  for (const res of responses) {
    if (res && res.ok) {
      const data = await res.json();
      if (data.routes) {
        allRoutes = [...allRoutes, ...data.routes];
      }
    }
  }

  if (allRoutes.length === 0) return [];

  const routesWithRisk: CalculatedRoute[] = allRoutes.map((route: any) => {
    let riskScore = 0;
    const encounteredReports = new Set<string>();
    const coords = route.geometry.coordinates;

    for (let i = 0; i < coords.length; i += 3) {
      const [lng, lat] = coords[i];
      for (const report of reports) {
        if (report.location) {
          const dist = getDistanceFromLatLonInKm(
            lat,
            lng,
            report.location.lat,
            report.location.lng
          );
          if (dist < 0.5) {
            let penalty = 0;
            if (dist < 0.15) penalty = 1000000;
            else if (dist < 0.3) penalty = 10000;
            else penalty = Math.pow(10, (0.5 - dist) * 5);

            const normType = normalizeReportType(report.type);
            const multiplier =
              normType === 'roubo' ? 5 : normType === 'suspeito' ? 3 : 1;
            riskScore += penalty * multiplier;
            encounteredReports.add(report.id);
          }
        }
      }
    }

    return {
      ...route,
      riskScore,
      incidentsOnRoute: encounteredReports.size,
    };
  });

  routesWithRisk.sort((a, b) => {
    if (a.riskScore !== b.riskScore) {
      return a.riskScore - b.riskScore;
    }
    return a.duration - b.duration;
  });

  const uniqueRoutes: CalculatedRoute[] = [];
  const seenGeometries = new Set<string>();

  for (const r of routesWithRisk) {
    const midPoint =
      r.geometry.coordinates[Math.floor(r.geometry.coordinates.length / 2)];
    const signature = `${Math.round(midPoint[0] * 100)},${Math.round(midPoint[1] * 100)}-${Math.round(r.duration / 60)}`;
    if (!seenGeometries.has(signature)) {
      seenGeometries.add(signature);
      uniqueRoutes.push(r);
    }
    if (uniqueRoutes.length >= 3) break;
  }

  const finalRoutes =
    uniqueRoutes.length > 0 ? uniqueRoutes : routesWithRisk.slice(0, 3);
  const safestRoute = finalRoutes[0];
  const fastestRoute = [...finalRoutes].sort(
    (a, b) => a.duration - b.duration
  )[0];

  finalRoutes.forEach((r) => {
    r.isFastest = r === fastestRoute;
    r.isSafest = r === safestRoute;
    r.isCompletelySafe = r.incidentsOnRoute === 0;
  });

  return finalRoutes;
}
