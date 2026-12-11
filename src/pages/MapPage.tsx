import React, { useState, useCallback, useRef, useEffect } from 'react';
import Map, { MapRef } from 'react-map-gl/mapbox';
import { IncidentDetailSheet } from '../components/map/IncidentDetailSheet';
import { MapTopSearchBar } from '../components/map/MapTopSearchBar';
import { MapStatusBadges } from '../components/map/MapStatusBadges';
import { MapLayersOverlay, normalizeType } from '../components/map/MapLayersOverlay';
import { MapFloatingControls } from '../components/map/MapFloatingControls';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LanguageSelectorModal } from '../components/LanguageSelectorModal';
import { db } from '../firebase';
import { collection, query, onSnapshot, limit, orderBy, doc, updateDoc, arrayUnion, increment, setDoc, serverTimestamp, getDoc, where, deleteDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';
import { useAuth } from '../contexts/AuthContext';
import { SOSModal } from '../components/SOSModal';
import { PanicModeOverlay } from '../components/PanicModeOverlay';
import { GuardianModeOverlay } from '../components/GuardianModeOverlay';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { getDefaultCoordinates, safeWatchPosition, safeGetCurrentPosition, safeClearWatch } from '../utils/geoUtils';
import { getDistanceFromLatLonInKm } from '../utils/routeUtils';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || '';

export function MapPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { isRecording, secondsLeft, startRecording, stopRecording } = useAudioRecorder();
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [isLangModalOpen, setIsLangModalOpen] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [selectedSearchPlace, setSelectedSearchPlace] = useState<{
    center: [number, number];
    text: string;
    place_name: string;
  } | null>(null);
  const [guideRoute, setGuideRoute] = useState<{
    coordinates: [number, number][];
    distanceMeters: number;
    durationSeconds?: number;
    isDirectFallback?: boolean;
  } | null>(null);
  const lastGuideOriginRef = useRef<{ lat: number; lng: number; placeKey: string } | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [highlightedReportIds, setHighlightedReportIds] = useState<string[]>([]);
  const [showFilteredList, setShowFilteredList] = useState(false);
  const [rawReports, setRawReports] = useState<any[]>([]);
  const [activePatrols, setActivePatrols] = useState<any[]>([]);

  // Carregar Patrulhas Ativas
  useEffect(() => {
    const q = query(
      collection(db, 'users'), 
      where('isPatrolling', '==', true)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const patrols = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setActivePatrols(patrols);
    }, (error) => {
      console.error("Erro ao carregar patrulhas", error);
    });
    return () => unsubscribe();
  }, []);
  const [riskZones, setRiskZones] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<any | null>(null);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(getDefaultCoordinates);
  const [isSOSActive, setIsSOSActive] = useState(false);
  const [isPanicMode, setIsPanicMode] = useState(false);
  const [isGuardianMode, setIsGuardianMode] = useState(false);
  const [sosModalData, setSosModalData] = useState<{
    isOpen: boolean;
    contacts: any[];
    location: any | null;
    alertId?: string | null;
    audioData?: string | null;
  }>({ isOpen: false, contacts: [], location: null, alertId: null, audioData: null });

  const mapRef = useRef<MapRef>(null);
  const initialCenterDone = useRef(false);

  useEffect(() => {
    const watchId = safeWatchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        
        // Only center on user if there's no shared report to center on
        const hasSharedReport = new URLSearchParams(window.location.search).get('reportId');
        if (!initialCenterDone.current && mapRef.current && !hasSharedReport) {
          mapRef.current.flyTo({
            center: [longitude, latitude],
            zoom: 16,
            pitch: 0,
            bearing: 0,
            duration: 2000,
            essential: true
          });
          initialCenterDone.current = true;
        }

        try {
          sessionStorage.setItem('lastKnownLocation', JSON.stringify({ lat: latitude, lng: longitude }));
        } catch (e) {}

        setUserLocation(prev => {
          if (!prev) return { lat: latitude, lng: longitude };
          
          const R = 6371e3;
          const p1 = prev.lat * Math.PI/180;
          const p2 = latitude * Math.PI/180;
          const dp = (latitude-prev.lat) * Math.PI/180;
          const dl = (longitude-prev.lng) * Math.PI/180;
          const a = Math.sin(dp/2) * Math.sin(dp/2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl/2) * Math.sin(dl/2);
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
          const d = R * c;
          
          if (d > 5) return { lat: latitude, lng: longitude };
          return prev;
        });
      },
      (error) => {
        let errorMessage = 'Erro ao buscar localização GPS.';
        if (error && error.code === 1) errorMessage = 'Permissão negada. Autorize o uso do GPS.';
        else if (error && error.code === 2) errorMessage = 'Sinal de GPS indisponível no momento.';
        else if (error && error.code === 3) errorMessage = 'Tempo limite excedido ao buscar GPS.';
        
        if (error && error.code !== 1) {
          setGeoError(errorMessage);
          setTimeout(() => setGeoError(null), 6000);
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );

    return () => {
      safeClearWatch(watchId);
    };
  }, []);

  const [userGroupIds, setUserGroupIds] = useState<string[]>([]);

  useEffect(() => {
    if (!user) {
      setUserGroupIds([]);
      return;
    }
    const qGroups = query(collection(db, 'groups'), where('members', 'array-contains', user.uid));
    const unsubscribeGroups = onSnapshot(qGroups, (snap) => {
      setUserGroupIds(snap.docs.map(d => d.id));
    }, (e) => console.error(e));
    return () => unsubscribeGroups();
  }, [user]);

  useEffect(() => {
    const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(50));
    
    const unsubscribeReports = onSnapshot(q, (snapshot) => {
      const reportsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as any)
      }));
      setRawReports(reportsData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'reports');
    });

    const qZones = query(collection(db, 'risk_zones'), limit(500));
    const unsubscribeZones = onSnapshot(qZones, (snapshot) => {
      const zonesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as any)
      }));
      setRiskZones(zonesData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'risk_zones');
    });

    return () => {
      unsubscribeReports();
      unsubscribeZones();
    };
  }, []);

  const reports = React.useMemo(() => {
    return rawReports.filter(r => {
      const isPrivate = 
        r.visibility === 'group' || 
        r.visibility === 'private' || 
        r.visibility === 'privado' || 
        Boolean(r.groupId) || 
        Boolean(r.groupName);
      if (isPrivate) {
        return (r.authorId === user?.uid) || (r.groupId && userGroupIds.includes(r.groupId));
      }
      return !r.visibility || r.visibility === 'public';
    });
  }, [rawReports, user, userGroupIds]);

  useEffect(() => {
    const sharedReportId = searchParams.get('reportId');
    if (sharedReportId && reports.length > 0) {
      const sharedReport = reports.find(r => r.id === sharedReportId);
      if (sharedReport) {
        setSelectedLocation(sharedReport);
        if (mapRef.current) {
          mapRef.current.flyTo({
            center: [sharedReport.location.lng, sharedReport.location.lat],
            zoom: 16,
            duration: 1500,
            essential: true
          });
          initialCenterDone.current = true;
          searchParams.delete('reportId');
          setSearchParams(searchParams, { replace: true });
        }
      }
    }
  }, [searchParams, reports]);

  const filteredReports = React.useMemo(() => {
    if (!activeFilter) return reports;
    return reports.filter(report => normalizeType(report.type) === activeFilter);
  }, [reports, activeFilter]);

  // Gera as features geoespaciais térmicas para o Mapa de Calor
  const heatmapData = React.useMemo(() => {
    const features: any[] = [];
    
    // 1. Incluir todas as ocorrências (respeitando qualquer filtro ativo)
    filteredReports.forEach((report) => {
      if (!report.location || typeof report.location.lng !== 'number' || typeof report.location.lat !== 'number') return;
      
      const normType = normalizeType(report.type);
      // Peso térmico calibrado por gravidade de crime
      let baseWeight = 1.0;
      if (normType === 'roubo') baseWeight = 1.8;
      else if (normType === 'suspeito') baseWeight = 1.3;
      else if (normType === 'vandalismo') baseWeight = 1.1;
      else if (normType === 'zeladoria') baseWeight = 0.9;
      else baseWeight = 0.8;

      // Confirmações da comunidade amplificam a mancha
      const upvotesBonus = report.upvotes ? Math.min(report.upvotes, 10) * 0.15 : 0;
      const weight = baseWeight + upvotesBonus;

      features.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [report.location.lng, report.location.lat] },
        properties: { 
          weight: Math.max(0.8, weight),
          type: normType
        }
      });
    });

    // 2. Incluir zonas de risco complementares se não houver filtro restritivo de tipo
    if (!activeFilter && riskZones && riskZones.length > 0) {
      riskZones.forEach((zone) => {
        if (!zone.location || typeof zone.location.lng !== 'number' || typeof zone.location.lat !== 'number') return;
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [zone.location.lng, zone.location.lat] },
          properties: { 
            weight: zone.intensity ? zone.intensity * 2.0 : 1.5,
            type: 'zone'
          }
        });
      });
    }

    return { type: 'FeatureCollection', features };
  }, [filteredReports, riskZones, activeFilter]);

  // Função para enquadrar suavemente os alertas filtrados no mapa
  const focusReportsOnMap = useCallback((targetReports: any[]) => {
    if (!targetReports || targetReports.length === 0 || !mapRef.current) return;

    if (targetReports.length === 1) {
      const single = targetReports[0];
      if (single.location?.lng != null && single.location?.lat != null) {
        setSelectedLocation(single);
        mapRef.current.flyTo({
          center: [single.location.lng, single.location.lat],
          zoom: 16.5,
          duration: 1200,
          essential: true
        });
      }
      return;
    }

    let minLng = Infinity;
    let maxLng = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;
    let validCount = 0;

    targetReports.forEach(r => {
      if (r.location?.lng != null && r.location?.lat != null) {
        minLng = Math.min(minLng, r.location.lng);
        maxLng = Math.max(maxLng, r.location.lng);
        minLat = Math.min(minLat, r.location.lat);
        maxLat = Math.max(maxLat, r.location.lat);
        validCount++;
      }
    });

    if (validCount === 0 || !mapRef.current) return;

    if (Math.abs(maxLng - minLng) < 0.0001 && Math.abs(maxLat - minLat) < 0.0001) {
      mapRef.current.flyTo({
        center: [minLng, minLat],
        zoom: 16.5,
        duration: 1200,
        essential: true
      });
    } else {
      mapRef.current.fitBounds(
        [[minLng, minLat], [maxLng, maxLat]],
        {
          padding: { top: 140, bottom: 140, left: 70, right: 70 },
          maxZoom: 16.5,
          duration: 1300
        }
      );
    }

    setHighlightedReportIds(targetReports.map(r => r.id));
    setShowFilteredList(true);
    setTimeout(() => {
      setHighlightedReportIds([]);
    }, 6000);
  }, []);

  const handleFocusFilteredReports = useCallback(() => {
    focusReportsOnMap(filteredReports);
  }, [filteredReports, focusReportsOnMap]);

  const handleSelectFilter = (filterType: string | null) => {
    setActiveFilter(filterType);
    setShowFilters(false);
    if (filterType) {
      const matching = reports.filter(r => normalizeType(r.type) === filterType);
      if (matching.length > 0) {
        setTimeout(() => {
          focusReportsOnMap(matching);
        }, 150);
      } else {
        setShowFilteredList(false);
      }
    } else {
      setShowFilteredList(false);
      setHighlightedReportIds([]);
    }
  };

  const triggerGPS = () => {
    setGeoError("Buscando localização exata via GPS...");
    
    safeGetCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setUserLocation({ lat: latitude, lng: longitude });
        setGeoError(null);
        if (mapRef.current) {
          mapRef.current.flyTo({
            center: [longitude, latitude],
            zoom: 16.5,
            pitch: 0,
            bearing: 0,
            duration: 1500,
            essential: true
          });
        }
      },
      (error) => {
        let msg = "Não foi possível obter sinal de GPS com alta precisão.";
        if (error?.code === 1) msg = "Permissão de GPS negada no navegador. Autorize o acesso à localização.";
        else if (error?.code === 2) msg = "Sinal de GPS indisponível no momento. Verifique se o GPS está ativo.";
        else if (error?.code === 3) msg = "Tempo limite ao buscar GPS. Tente novamente em local aberto.";
        
        setGeoError(msg);
        setTimeout(() => setGeoError(null), 5000);

        if (userLocation && mapRef.current) {
          mapRef.current.flyTo({
            center: [userLocation.lng, userLocation.lat],
            zoom: 16,
            duration: 1200,
            essential: true
          });
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const onMapLoad = useCallback(() => {
    setIsMapLoaded(true);
    
    // Check if we have a shared report to center on
    const sharedReportId = searchParams.get('reportId');
    if (sharedReportId) {
      if (reports.length > 0) {
        const sharedReport = reports.find(r => r.id === sharedReportId);
        if (sharedReport && mapRef.current) {
          setSelectedLocation(sharedReport);
          mapRef.current.flyTo({
            center: [sharedReport.location.lng, sharedReport.location.lat],
            zoom: 16,
            pitch: 0,
            bearing: 0,
            duration: 2000,
            essential: true
          });
          initialCenterDone.current = true;
          searchParams.delete('reportId');
          setSearchParams(searchParams, { replace: true });
        }
      }
      return; // Don't center on user location if we're waiting for a report to load
    }

    if (userLocation && mapRef.current && !initialCenterDone.current) {
      mapRef.current.flyTo({
        center: [userLocation.lng, userLocation.lat],
        zoom: 16,
        pitch: 0,
        bearing: 0,
        duration: 2000,
        essential: true
      });
      initialCenterDone.current = true;
    }
  }, [userLocation, searchParams, reports, setSearchParams]);

  const handleSearchInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    setSelectedSearchPlace(null);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (value.trim().length < 3) {
      setSearchResults([]);
      setShowSearchDropdown(false);
      return;
    }

    setShowSearchDropdown(true);
    setIsSearching(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const token = MAPBOX_TOKEN;
        const normalizedTerms = value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/\s+/).filter(Boolean);

        const proximity = userLocation ? `&proximity=${userLocation.lng},${userLocation.lat}` : '';
        const viewbox = userLocation ? `&viewbox=${userLocation.lng - 0.5},${userLocation.lat + 0.5},${userLocation.lng + 0.5},${userLocation.lat - 0.5}&bounded=0` : '';

        const promises: Promise<any[]>[] = [];

        // 1. Busca Nominatim (OpenStreetMap) - excelente para terminais de ônibus, pontos de referência, praças, hospitais e estações
        promises.push(
          fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(value)}&countrycodes=br&limit=6&addressdetails=1${viewbox}`)
            .then(r => r.ok ? r.json() : [])
            .then(data => Array.isArray(data) ? data.map((item: any) => ({
              id: `osm-${item.place_id}`,
              text: item.name || (item.display_name ? item.display_name.split(',')[0] : value),
              place_name: item.display_name,
              center: [parseFloat(item.lon), parseFloat(item.lat)],
              relevance: 1.0,
              source: 'osm'
            })) : [])
            .catch(() => [])
        );

        // 2. Busca Mapbox se houver token - excelente para endereços de ruas e números
        if (token) {
          promises.push(
            fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(value)}.json?access_token=${token}&country=br${proximity}`)
              .then(r => r.ok ? r.json() : { features: [] })
              .then(data => (data.features || []).map((feat: any) => ({
                id: feat.id,
                text: feat.text,
                place_name: feat.place_name,
                center: feat.center,
                relevance: feat.relevance || 0.8,
                source: 'mapbox'
              })))
              .catch(() => [])
          );
        }

        const settled = await Promise.all(promises);
        const allResults: any[] = settled.flat();

        // Ordena por relevância real: resultados que contêm todas as palavras digitadas (ex: terminal, vila, angelica) vêm primeiro
        allResults.sort((a, b) => {
          const aText = `${a.text} ${a.place_name}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          const bText = `${b.text} ${b.place_name}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          const aMatches = normalizedTerms.filter(t => aText.includes(t)).length;
          const bMatches = normalizedTerms.filter(t => bText.includes(t)).length;
          if (aMatches !== bMatches) return bMatches - aMatches;
          return (b.relevance || 0.8) - (a.relevance || 0.8);
        });

        // Deduplica locais muito próximos geograficamente
        const uniqueResults: any[] = [];
        for (const item of allResults) {
          const isDup = uniqueResults.some(u => {
            const dLng = Math.abs(u.center[0] - item.center[0]);
            const dLat = Math.abs(u.center[1] - item.center[1]);
            return dLng < 0.002 && dLat < 0.002;
          });
          if (!isDup) uniqueResults.push(item);
        }

        setSearchResults(uniqueResults.slice(0, 8));
      } catch (error) {
        console.error("Error searching places:", error);
      } finally {
        setIsSearching(false);
      }
    }, 350);
  };

  // Build guide line from user's GPS position to the searched place
  useEffect(() => {
    if (!selectedSearchPlace || !userLocation) {
      setGuideRoute(null);
      lastGuideOriginRef.current = null;
      return;
    }

    const [destLng, destLat] = selectedSearchPlace.center;
    const placeKey = `${destLng.toFixed(6)},${destLat.toFixed(6)}`;
    const prev = lastGuideOriginRef.current;

    if (prev && prev.placeKey === placeKey) {
      const movedKm = getDistanceFromLatLonInKm(prev.lat, prev.lng, userLocation.lat, userLocation.lng);
      if (movedKm < 0.04) {
        return;
      }
    }

    lastGuideOriginRef.current = { lat: userLocation.lat, lng: userLocation.lng, placeKey };
    const directMeters =
      getDistanceFromLatLonInKm(userLocation.lat, userLocation.lng, destLat, destLng) * 1000;

    setGuideRoute((current) => {
      if (current && !current.isDirectFallback && prev?.placeKey === placeKey) {
        return current;
      }
      return {
        coordinates: [
          [userLocation.lng, userLocation.lat],
          [destLng, destLat],
        ],
        distanceMeters: directMeters,
        isDirectFallback: true,
      };
    });

    if (!MAPBOX_TOKEN) return;

    const controller = new AbortController();
    fetch(
      `https://api.mapbox.com/directions/v5/mapbox/driving/${userLocation.lng},${userLocation.lat};${destLng},${destLat}?geometries=geojson&overview=full&access_token=${MAPBOX_TOKEN}`,
      { signal: controller.signal }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const route = data?.routes?.[0];
        if (route?.geometry?.coordinates?.length >= 2) {
          setGuideRoute({
            coordinates: route.geometry.coordinates,
            distanceMeters: typeof route.distance === 'number' ? route.distance : directMeters,
            durationSeconds: typeof route.duration === 'number' ? route.duration : undefined,
            isDirectFallback: false,
          });
        }
      })
      .catch(() => {
        // Keep direct dashed guide line fallback when offline or aborted
      });

    return () => {
      controller.abort();
    };
  }, [selectedSearchPlace, userLocation]);

  const handleSelectPlace = (place: any) => {
    setSelectedSearchPlace(place);
    setSelectedLocation(null);
    setShowFilteredList(false);
    setSearchQuery(place.text || (place.place_name ? place.place_name.split(',')[0] : ''));
    setSearchResults([]);
    setShowSearchDropdown(false);
    searchInputRef.current?.blur();
    if (mapRef.current) {
      if (userLocation) {
        const minLng = Math.min(userLocation.lng, place.center[0]);
        const maxLng = Math.max(userLocation.lng, place.center[0]);
        const minLat = Math.min(userLocation.lat, place.center[1]);
        const maxLat = Math.max(userLocation.lat, place.center[1]);
        if (Math.abs(maxLng - minLng) > 0.0006 || Math.abs(maxLat - minLat) > 0.0006) {
          mapRef.current.fitBounds(
            [
              [minLng, minLat],
              [maxLng, maxLat],
            ],
            {
              padding: { top: 115, bottom: 185, left: 55, right: 80 },
              maxZoom: 16.5,
              duration: 1500,
              essential: true,
            }
          );
          return;
        }
      }
      mapRef.current.flyTo({
        center: place.center,
        zoom: 16.5,
        duration: 2000,
        essential: true
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      if (searchResults.length > 0) {
        handleSelectPlace(searchResults[0]);
      }
    }
  };

  const handleMarkerClick = useCallback((report: any) => {
    setSelectedLocation(report);
    if (mapRef.current) {
      mapRef.current.flyTo({
        center: [report.location.lng, report.location.lat],
        zoom: 16,
        duration: 1500,
        essential: true
      });
    }
  }, []);

  const handleSOS = async () => {
    if (!user) {
      setGeoError('Você precisa estar logado para usar o SOS.');
      setTimeout(() => setGeoError(null), 4000);
      return;
    }
    if (!userLocation) {
      setGeoError('Localização não disponível. Tente novamente em instantes.');
      setTimeout(() => setGeoError(null), 4000);
      return;
    }

    setIsSOSActive(true);
    try {
      // Cria ID síncrono imediatamente para garantir que alertId nunca seja nulo no WhatsApp
      const alertDocRef = doc(collection(db, 'emergencyAlerts'));
      const alertId = alertDocRef.id;

      const alertData = {
        userId: user.uid,
        userName: user.displayName || 'Vítima',
        location: {
          lat: userLocation.lat,
          lng: userLocation.lng
        },
        status: 'active',
        createdAt: serverTimestamp()
      };

      await setDoc(alertDocRef, alertData);

      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const trustedContacts = userDoc.data()?.trustedContacts || [];

      setSosModalData({
        isOpen: true,
        contacts: trustedContacts,
        location: userLocation,
        alertId: alertId,
        audioData: null
      });

      // Start audio recording asynchronously (10 segundos)
      startRecording(10000).then(async (audioBase64) => {
        if (audioBase64) {
          await updateDoc(alertDocRef, { audioData: audioBase64 });
          setSosModalData(prev => ({ ...prev, audioData: audioBase64 }));
        }
      }).catch(() => {});

    } catch (error) {
      console.error('Error in handleSOS:', error);
      setGeoError('Erro ao enviar SOS. Tente novamente.');
      setTimeout(() => setGeoError(null), 4000);
      try {
        handleFirestoreError(error, OperationType.CREATE, 'emergencyAlerts');
      } catch {
        // Prevent crash
      }
    } finally {
      setIsSOSActive(false);
    }
  };

  const handleUpvote = async (reportId: string) => {
    if (!user) {
      alert('Você precisa estar logado para confirmar uma ocorrência.');
      return;
    }
    
    try {
      const reportRef = doc(db, 'reports', reportId);
      
      if (selectedLocation?.upvotedBy?.includes(user.uid)) {
        // Remove upvote
        const upvotedBy = selectedLocation.upvotedBy.filter(id => id !== user.uid);
        await updateDoc(reportRef, {
          upvotes: Math.max(0, (selectedLocation.upvotes || 1) - 1),
          upvotedBy: upvotedBy
        });
        
        // Remove points from user
        const userRef = doc(db, 'users', user.uid);
        await updateDoc(userRef, {
          points: increment(-2)
        });

        // Update local state to reflect immediately
        setSelectedLocation(prev => prev ? {
          ...prev,
          upvotes: Math.max(0, (prev.upvotes || 1) - 1),
          upvotedBy: upvotedBy
        } : null);
      } else {
        // Add upvote
        await updateDoc(reportRef, {
          upvotes: increment(1),
          upvotedBy: arrayUnion(user.uid)
        });
        
        // Add points to user
        const userRef = doc(db, 'users', user.uid);
        await updateDoc(userRef, {
          points: increment(2)
        });

        // Update local state to reflect immediately
        setSelectedLocation(prev => prev ? {
          ...prev,
          upvotes: (prev.upvotes || 0) + 1,
          upvotedBy: [...(prev.upvotedBy || []), user.uid]
        } : null);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `reports/${reportId}`);
    }
  };

  const handleDeleteReport = async () => {
    if (!selectedLocation || !user || (selectedLocation.authorId !== user.uid && user.email !== 'viciowins@gmail.com')) return;
    if (window.confirm("Deseja realmente excluir sua ocorrência do mapa?")) {
      try {
        await deleteDoc(doc(db, 'reports', selectedLocation.id));
        setSelectedLocation(null);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `reports/${selectedLocation.id}`);
      }
    }
  };

  const handleShareLocation = async () => {
    if (!selectedLocation) return;
    
    const url = `${window.location.origin}/?reportId=${selectedLocation.id}`;
    const title = selectedLocation.location.address || getLabel(selectedLocation.type);
    const text = `Alerta Criminal: ${title}. Nível de risco: ${getRiskLevel(selectedLocation.type)}. Veja os detalhes no aplicativo:`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Alerta Criminal',
          text: text,
          url: url,
        });
      } catch (error) {
        console.error('Error sharing:', error);
      }
    } else {
      navigator.clipboard.writeText(`${text} ${url}`);
      alert('Link copiado para a área de transferência!');
    }
  };

  const getRiskLevel = useCallback((type: string) => {
    const norm = normalizeType(type);
    switch (norm) {
      case 'roubo': return t('map.riskLevels.critical', 'Crítico');
      case 'zeladoria': return t('map.riskLevels.medium', 'Atenção');
      case 'suspeito': return t('map.riskLevels.high', 'Alto');
      case 'vandalismo': return t('map.riskLevels.medium', 'Médio');
      default: return t('map.riskLevels.low', 'Baixo');
    }
  }, [t]);

  const getLabel = useCallback((type: string) => {
    const norm = normalizeType(type);
    switch (norm) {
      case 'roubo': return t('report.types.roubo', 'Roubo/Furto');
      case 'zeladoria': return t('report.types.zeladoria', 'Zeladoria / Risco');
      case 'suspeito': return t('report.types.suspeito', 'Atividade Suspeita');
      case 'vandalismo': return t('report.types.vandalismo', 'Vandalismo');
      default: return t('report.types.outro', 'Outro');
    }
  }, [t]);

  const isRTL = i18n.language === 'ar' || (typeof document !== 'undefined' && document.documentElement.dir === 'rtl');

  return (
    <div className="relative w-full h-full bg-slate-900">
      <MapTopSearchBar
        searchInputRef={searchInputRef}
        searchQuery={searchQuery}
        searchResults={searchResults}
        isSearching={isSearching}
        showSearchDropdown={showSearchDropdown}
        selectedSearchPlace={selectedSearchPlace}
        activeFilter={activeFilter}
        showFilters={showFilters}
        showHeatmap={showHeatmap}
        isRTL={isRTL}
        onSearchInput={handleSearchInput}
        onFocusSearch={() => {
          if (searchResults.length > 0 || (searchQuery.trim().length >= 3 && !selectedSearchPlace)) {
            setShowSearchDropdown(true);
          }
        }}
        onKeyDown={handleKeyDown}
        onClearSearch={() => {
          setSearchQuery('');
          setSearchResults([]);
          setShowSearchDropdown(false);
          setSelectedSearchPlace(null);
        }}
        onCloseDropdown={() => setShowSearchDropdown(false)}
        onSelectPlace={handleSelectPlace}
        onOpenLangModal={() => setIsLangModalOpen(true)}
        onToggleFilters={() => setShowFilters(!showFilters)}
        onCloseFilters={() => setShowFilters(false)}
        onSelectFilter={(type) => {
          handleSelectFilter(type);
          setShowFilters(false);
        }}
        onClearFilter={() => {
          setActiveFilter(null);
          setShowFilters(false);
        }}
        onToggleHeatmap={() => {
          setShowHeatmap(!showHeatmap);
          setShowFilters(false);
        }}
      />

      <MapStatusBadges
        geoError={geoError}
        activeFilter={activeFilter}
        showHeatmap={showHeatmap}
        showFilteredList={showFilteredList}
        hasSelectedLocation={Boolean(selectedLocation)}
        filteredReports={filteredReports}
        selectedSearchPlace={selectedSearchPlace}
        guideInfo={guideRoute}
        onFocusFilteredReports={handleFocusFilteredReports}
        onDisableHeatmap={() => setShowHeatmap(false)}
        onCloseFilteredList={() => setShowFilteredList(false)}
        onSelectFilteredReport={handleMarkerClick}
        onClearSearchPlace={() => setSelectedSearchPlace(null)}
        onNavigateSearchPlace={(destination) =>
          navigate(`/route?destination=${encodeURIComponent(destination)}`)
        }
        getLabel={getLabel}
      />

      <Map
        ref={mapRef}
        reuseMaps
        initialViewState={{
          longitude: userLocation?.lng || -46.6333,
          latitude: userLocation?.lat || -23.5505,
          zoom: 15.5,
          pitch: 0,
          bearing: 0
        }}
        onLoad={onMapLoad}
        mapStyle="mapbox://styles/mapbox/streets-v12"
        mapboxAccessToken={MAPBOX_TOKEN}
        style={{ width: '100%', height: '100%' }}
        onError={(e) => console.warn('Mapbox warning:', e.error?.message || 'Erro no mapa')}
      >
        <MapLayersOverlay
          userLocation={userLocation}
          isMapLoaded={isMapLoaded}
          showHeatmap={showHeatmap}
          heatmapData={heatmapData}
          filteredReports={filteredReports}
          selectedLocation={selectedLocation}
          highlightedReportIds={highlightedReportIds}
          selectedSearchPlace={selectedSearchPlace}
          guideRouteCoordinates={guideRoute?.coordinates || null}
          activePatrols={activePatrols}
          onMarkerClick={handleMarkerClick}
          onClearSearchPlace={() => setSelectedSearchPlace(null)}
          getLabel={getLabel}
        />
      </Map>

      <MapFloatingControls
        hasSelectedLocation={Boolean(selectedLocation)}
        isSOSActive={isSOSActive}
        onOpenGuardian={() => setIsGuardianMode(true)}
        onOpenPanic={() => setIsPanicMode(true)}
        onTriggerSOS={handleSOS}
        onTriggerGPS={triggerGPS}
      />

      <PanicModeOverlay
        isActive={isPanicMode}
        onDeactivate={() => setIsPanicMode(false)}
        onTriggerSOS={() => {
          setIsPanicMode(false);
          handleSOS();
        }}
      />

      <GuardianModeOverlay
        isActive={isGuardianMode}
        onDeactivate={() => setIsGuardianMode(false)}
        location={userLocation}
      />

      {/* Bottom Sheet Summary */}
      <IncidentDetailSheet
        selectedLocation={selectedLocation}
        currentUserId={user?.uid}
        currentUserEmail={user?.email}
        onClose={() => setSelectedLocation(null)}
        onNavigateRoute={(address) => navigate(`/route?destination=${encodeURIComponent(address)}`)}
        onUpvote={handleUpvote}
        onShare={handleShareLocation}
        onDelete={handleDeleteReport}
        getRiskLevel={getRiskLevel}
        getLabel={getLabel}
      />

      <SOSModal 
        isOpen={sosModalData.isOpen}
        onClose={() => setSosModalData(prev => ({ ...prev, isOpen: false }))}
        contacts={sosModalData.contacts}
        location={sosModalData.location}
        isRecordingAudio={isRecording}
        secondsLeft={secondsLeft}
        audioData={sosModalData.audioData}
        alertId={sosModalData.alertId}
        onStopRecording={async () => {
          const audio = await stopRecording();
          if (audio && sosModalData.alertId) {
            await updateDoc(doc(db, 'emergencyAlerts', sosModalData.alertId), { audioData: audio });
            setSosModalData(prev => ({ ...prev, audioData: audio }));
          }
        }}
        onVideoUpload={() => {
          alert('Vídeo anexado com sucesso! (Simulado - Requer Firebase Storage para envio real)');
        }}
      />

      <LanguageSelectorModal
        isOpen={isLangModalOpen}
        onClose={() => setIsLangModalOpen(false)}
      />
    </div>
  );
}
