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

export interface RouteStep {
  instruction: string;
  name: string;
  distance: number;
  duration: number;
  location: [number, number]; // [lng, lat]
  type: string;
  modifier?: string;
}

export interface CalculatedRoute {
  duration: number;
  distance: number;
  geometry: {
    type: string;
    coordinates: [number, number][];
  };
  steps: RouteStep[];
  riskScore: number;
  incidentsOnRoute: number;
  isFastest?: boolean;
  isSafest?: boolean;
  isCompletelySafe?: boolean;
}

export type TravelMode = 'driving' | 'motorcycle' | 'cycling' | 'walking';

export const TRAVEL_MODE_META: Record<
  TravelMode,
  {
    label: string;
    shortLabel: string;
    mapboxProfile: 'driving' | 'cycling' | 'walking';
    durationMultiplier: number;
    navZoom: number;
    navPitch: number;
    arrivalMeters: number;
    offRouteMeters: number;
    stepAdvanceMeters: number;
  }
> = {
  driving: {
    label: 'De carro',
    shortLabel: 'Carro',
    mapboxProfile: 'driving',
    durationMultiplier: 1,
    navZoom: 17.0,
    navPitch: 48,
    arrivalMeters: 35,
    offRouteMeters: 85,
    stepAdvanceMeters: 35,
  },
  motorcycle: {
    label: 'De moto',
    shortLabel: 'Moto',
    mapboxProfile: 'driving',
    durationMultiplier: 0.85,
    navZoom: 17.2,
    navPitch: 48,
    arrivalMeters: 35,
    offRouteMeters: 85,
    stepAdvanceMeters: 35,
  },
  cycling: {
    label: 'De bicicleta',
    shortLabel: 'Bike',
    mapboxProfile: 'cycling',
    durationMultiplier: 1,
    navZoom: 17.5,
    navPitch: 45,
    arrivalMeters: 30,
    offRouteMeters: 65,
    stepAdvanceMeters: 28,
  },
  walking: {
    label: 'A pé',
    shortLabel: 'A pé',
    mapboxProfile: 'walking',
    durationMultiplier: 1,
    navZoom: 18.1,
    navPitch: 40,
    arrivalMeters: 22,
    offRouteMeters: 50,
    stepAdvanceMeters: 20,
  },
};

export interface NavigationProgress {
  currentStepIndex: number;
  distanceToNextTurnMeters: number;
  remainingDistanceMeters: number;
  remainingDurationSeconds: number;
  hasArrived: boolean;
  isOffRoute: boolean;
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

export function extractRouteSteps(rawRoute: any): RouteStep[] {
  const legs = Array.isArray(rawRoute?.legs) ? rawRoute.legs : [];
  const extracted: RouteStep[] = [];

  for (const leg of legs) {
    const legSteps = Array.isArray(leg?.steps) ? leg.steps : [];
    for (const s of legSteps) {
      if (!s?.maneuver?.location) continue;
      extracted.push({
        instruction:
          s.maneuver.instruction || (s.name ? `Siga por ${s.name}` : 'Siga em frente'),
        name: s.name || '',
        distance: typeof s.distance === 'number' ? s.distance : 0,
        duration: typeof s.duration === 'number' ? s.duration : 0,
        location: [s.maneuver.location[0], s.maneuver.location[1]],
        type: s.maneuver.type || 'turn',
        modifier: s.maneuver.modifier,
      });
    }
  }

  return extracted;
}

export async function fetchSafeRoutes(
  origin: Coordinates,
  dest: Coordinates,
  reports: RouteReport[],
  mapboxToken: string,
  travelMode: TravelMode = 'driving'
): Promise<CalculatedRoute[]> {
  if (!mapboxToken) {
    throw new Error('Token do Mapbox não configurado.');
  }

  const modeMeta = TRAVEL_MODE_META[travelMode];
  const profile = modeMeta.mapboxProfile;
  const durationFactor = modeMeta.durationMultiplier;

  const queryParams = `alternatives=true&geometries=geojson&overview=full&steps=true&language=pt-BR&access_token=${mapboxToken}`;
  const urlDirect = `https://api.mapbox.com/directions/v5/mapbox/${profile}/${origin.lng},${origin.lat};${dest.lng},${dest.lat}?${queryParams}`;

  const dx = dest.lng - origin.lng;
  const dy = dest.lat - origin.lat;
  const length = Math.sqrt(dx * dx + dy * dy);
  const urls = [urlDirect];

  if (length > 0.0015) {
    const midLng = origin.lng + dx * 0.5;
    const midLat = origin.lat + dy * 0.5;
    const minRadius = travelMode === 'walking' ? 0.0015 : 0.004;
    const radius = Math.max(minRadius, length * 0.4);
    const baseAngle = Math.atan2(dy, dx);
    const angles = [baseAngle + Math.PI / 2, baseAngle - Math.PI / 2];

    for (const angle of angles) {
      const wpLng = midLng + Math.cos(angle) * radius;
      const wpLat = midLat + Math.sin(angle) * radius;
      urls.push(
        `https://api.mapbox.com/directions/v5/mapbox/${profile}/${origin.lng},${origin.lat};${wpLng},${wpLat};${dest.lng},${dest.lat}?${queryParams}`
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

    const scaledSteps = extractRouteSteps(route).map((s) => ({
      ...s,
      duration: s.duration * durationFactor,
    }));

    return {
      duration: route.duration * durationFactor,
      distance: route.distance,
      geometry: route.geometry,
      steps: scaledSteps,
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

export function calculateBearing(from: Coordinates, to: Coordinates): number {
  const lat1 = deg2rad(from.lat);
  const lat2 = deg2rad(to.lat);
  const dLon = deg2rad(to.lng - from.lng);

  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  const brng = (Math.atan2(y, x) * 180) / Math.PI;
  return (brng + 360) % 360;
}

export function formatMetersShort(meters: number): string {
  const safe = Math.max(0, Math.round(meters));
  if (safe < 25) return 'Agora';
  if (safe < 1000) {
    const rounded = safe < 100 ? Math.round(safe / 10) * 10 : Math.round(safe / 50) * 50;
    return `${Math.max(10, rounded)} m`;
  }
  return `${(safe / 1000).toFixed(1)} km`;
}

export function formatArrivalTime(remainingSeconds: number): string {
  const arrival = new Date(Date.now() + Math.max(0, remainingSeconds) * 1000);
  return arrival.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getNavigationProgress(
  userLocation: Coordinates,
  route: CalculatedRoute,
  previousStepIndex: number,
  travelMode: TravelMode = 'driving'
): NavigationProgress {
  const modeMeta = TRAVEL_MODE_META[travelMode];
  const coords = route.geometry.coordinates;
  const steps = route.steps || [];

  // Distance to final destination
  const destCoord = coords[coords.length - 1];
  const distToDestMeters = destCoord
    ? getDistanceFromLatLonInKm(
        userLocation.lat,
        userLocation.lng,
        destCoord[1],
        destCoord[0]
      ) * 1000
    : 0;

  // Minimum distance to route polyline (off-route detection scaled to travel mode)
  let minDistToRouteMeters = Infinity;
  for (let i = 0; i < coords.length; i += 2) {
    const d =
      getDistanceFromLatLonInKm(
        userLocation.lat,
        userLocation.lng,
        coords[i][1],
        coords[i][0]
      ) * 1000;
    if (d < minDistToRouteMeters) minDistToRouteMeters = d;
  }

  const hasArrived = distToDestMeters <= modeMeta.arrivalMeters;
  const isOffRoute = !hasArrived && minDistToRouteMeters > modeMeta.offRouteMeters;

  if (steps.length === 0) {
    return {
      currentStepIndex: 0,
      distanceToNextTurnMeters: distToDestMeters,
      remainingDistanceMeters: distToDestMeters,
      remainingDurationSeconds: route.duration,
      hasArrived,
      isOffRoute,
    };
  }

  // Advance step index when user passes close to the upcoming step maneuver
  let nextStepIdx = Math.min(
    Math.max(1, previousStepIndex),
    steps.length - 1
  );

  // If route just started and there are >= 2 steps, aim for step 1 (first turn after depart)
  if (steps.length > 1 && nextStepIdx < steps.length - 1) {
    const target = steps[nextStepIdx];
    const distToManeuver =
      getDistanceFromLatLonInKm(
        userLocation.lat,
        userLocation.lng,
        target.location[1],
        target.location[0]
      ) * 1000;

    if (distToManeuver <= modeMeta.stepAdvanceMeters) {
      nextStepIdx = Math.min(nextStepIdx + 1, steps.length - 1);
    } else {
      // Also check if user jumped further ahead along the route
      for (let idx = nextStepIdx + 1; idx < steps.length; idx++) {
        const dFuture =
          getDistanceFromLatLonInKm(
            userLocation.lat,
            userLocation.lng,
            steps[idx].location[1],
            steps[idx].location[0]
          ) * 1000;
        if (dFuture <= modeMeta.stepAdvanceMeters) {
          nextStepIdx = Math.min(idx + 1, steps.length - 1);
        }
      }
    }
  }

  if (hasArrived) {
    nextStepIdx = steps.length - 1;
  }

  const activeStep = steps[nextStepIdx];
  const distanceToNextTurnMeters = activeStep
    ? getDistanceFromLatLonInKm(
        userLocation.lat,
        userLocation.lng,
        activeStep.location[1],
        activeStep.location[0]
      ) * 1000
    : distToDestMeters;

  let remainingDistanceMeters = distanceToNextTurnMeters;
  let remainingDurationSeconds =
    activeStep && activeStep.distance > 0
      ? (Math.min(distanceToNextTurnMeters, activeStep.distance) /
          activeStep.distance) *
        activeStep.duration
      : 0;

  for (let i = nextStepIdx; i < steps.length; i++) {
    if (i > nextStepIdx) {
      remainingDistanceMeters += steps[i].distance;
      remainingDurationSeconds += steps[i].duration;
    }
  }

  return {
    currentStepIndex: nextStepIdx,
    distanceToNextTurnMeters,
    remainingDistanceMeters: Math.max(remainingDistanceMeters, distToDestMeters),
    remainingDurationSeconds: Math.max(0, remainingDurationSeconds),
    hasArrived,
    isOffRoute,
  };
}

export function findNearbyUpcomingAlert(
  userLocation: Coordinates,
  reports: RouteReport[],
  maxDistanceMeters = 250
): { report: RouteReport; distanceMeters: number } | null {
  let closest: { report: RouteReport; distanceMeters: number } | null = null;

  for (const report of reports) {
    if (!report.location?.lat || !report.location?.lng) continue;
    const distMeters =
      getDistanceFromLatLonInKm(
        userLocation.lat,
        userLocation.lng,
        report.location.lat,
        report.location.lng
      ) * 1000;

    if (
      distMeters <= maxDistanceMeters &&
      (!closest || distMeters < closest.distanceMeters)
    ) {
      closest = { report, distanceMeters: Math.round(distMeters) };
    }
  }

  return closest;
}

export function speakNavigationInstruction(text: string, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'pt-BR';
    utterance.rate = 1.05;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors on restricted browsers
  }
}

export function stopNavigationSpeech() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}
