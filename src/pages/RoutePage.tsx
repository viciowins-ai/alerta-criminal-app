import React, { useState, useCallback, useRef, useEffect } from 'react';
import { TopBar } from '../components/TopBar';
import { MapRef } from 'react-map-gl/mapbox';
import { AlertTriangle, Loader2 } from 'lucide-react';
import {
  collection,
  query,
  where,
  onSnapshot,
  setDoc,
  serverTimestamp,
  getDoc,
  doc,
  updateDoc,
  limit,
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';
import { SOSModal } from '../components/SOSModal';
import { PanicModeOverlay } from '../components/PanicModeOverlay';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { safeWatchPosition, safeClearWatch } from '../utils/geoUtils';
import { useSearchParams } from 'react-router-dom';
import {
  CalculatedRoute,
  Coordinates,
  DestinationPlace,
  NavigationProgress,
  RiskZone,
  RouteReport,
  SearchSuggestion,
  TRAVEL_MODE_META,
  TravelMode,
  calculateBearing,
  fetchSafeRoutes,
  findNearbyUpcomingAlert,
  getNavigationProgress,
  getRouteBounds,
  searchRouteDestinations,
  speakNavigationInstruction,
  stopNavigationSpeech,
} from '../utils/routeUtils';
import { RouteSearchBar } from '../components/route/RouteSearchBar';
import { RouteMapControls } from '../components/route/RouteMapControls';
import { RouteMapView } from '../components/route/RouteMapView';
import { RouteSummarySheet } from '../components/route/RouteSummarySheet';
import { RouteNavigationBanner } from '../components/route/RouteNavigationBanner';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || '';

export function RoutePage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isRecording, secondsLeft, startRecording, stopRecording } =
    useAudioRecorder();

  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [isSOSActive, setIsSOSActive] = useState(false);
  const [isPanicMode, setIsPanicMode] = useState(false);
  const [sosModalData, setSosModalData] = useState<{
    isOpen: boolean;
    contacts: any[];
    location: Coordinates | null;
    alertId?: string | null;
    audioData?: string | null;
  }>({
    isOpen: false,
    contacts: [],
    location: null,
    alertId: null,
    audioData: null,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [destination, setDestination] = useState<DestinationPlace | null>(null);
  const [routes, setRoutes] = useState<CalculatedRoute[]>([]);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState<number>(0);
  const [isSheetExpanded, setIsSheetExpanded] = useState<boolean>(true);
  const [reports, setReports] = useState<RouteReport[]>([]);
  const [riskZones, setRiskZones] = useState<RiskZone[]>([]);
  const [isCalculating, setIsCalculating] = useState(false);
  const [userGroupIds, setUserGroupIds] = useState<string[]>([]);

  // In-app turn-by-turn navigation state
  const [travelMode, setTravelMode] = useState<TravelMode>('driving');
  const [isNavigating, setIsNavigating] = useState(false);
  const [followUser, setFollowUser] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [userBearing, setUserBearing] = useState(0);
  const [currentStepIndex, setCurrentStepIndex] = useState(1);
  const [navProgress, setNavProgress] = useState<NavigationProgress | null>(
    null
  );
  const [isRecalculating, setIsRecalculating] = useState(false);

  const mapRef = useRef<MapRef>(null);
  const initialCenterDone = useRef(false);
  const skipSearchRef = useRef(false);
  const handledUrlDestinationRef = useRef<string | null>(null);
  const lastSpokenStepRef = useRef<number>(-1);
  const arrivedSpokenRef = useRef(false);
  const lastRecalculateAtRef = useRef(0);
  const isRecalculatingRef = useRef(false);

  // Load user's private groups for privacy filtering
  useEffect(() => {
    if (!user) {
      setUserGroupIds([]);
      return;
    }
    const qGroups = query(
      collection(db, 'groups'),
      where('members', 'array-contains', user.uid)
    );
    const unsubscribeGroups = onSnapshot(
      qGroups,
      (snap) => setUserGroupIds(snap.docs.map((d) => d.id)),
      (e) => console.error('Error loading user groups in RoutePage', e)
    );
    return () => unsubscribeGroups();
  }, [user]);

  // Fetch active reports and risk zones with strict private group filtering
  useEffect(() => {
    const q = query(
      collection(db, 'reports'),
      where('status', 'in', ['pending', 'verified'])
    );
    const unsubscribeReports = onSnapshot(q, (snapshot) => {
      let reps = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as any),
      })) as RouteReport[];

      reps = reps.filter((r) => {
        const isPrivate =
          r.visibility === 'group' ||
          r.visibility === 'private' ||
          r.visibility === 'privado' ||
          Boolean(r.groupId) ||
          Boolean(r.groupName);
        if (isPrivate) {
          return Boolean(
            user &&
              (r.authorId === user.uid ||
                (r.groupId && userGroupIds.includes(r.groupId)))
          );
        }
        return !r.visibility || r.visibility === 'public';
      });
      setReports(reps);
    });

    const qZones = query(collection(db, 'risk_zones'), limit(500));
    const unsubscribeZones = onSnapshot(qZones, (snapshot) => {
      const zones = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as any),
      })) as RiskZone[];
      setRiskZones(zones);
    });

    return () => {
      unsubscribeReports();
      unsubscribeZones();
    };
  }, [user, userGroupIds]);

  // Geolocation watcher
  useEffect(() => {
    const watchId = safeWatchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;

        if (!initialCenterDone.current && mapRef.current) {
          mapRef.current.flyTo({
            center: [longitude, latitude],
            zoom: 15,
            duration: 1800,
            essential: true,
          });
          initialCenterDone.current = true;
        }

        if (typeof position.coords.heading === 'number' && !Number.isNaN(position.coords.heading)) {
          setUserBearing(position.coords.heading);
        }

        setUserLocation((prev) => {
          if (!prev) {
            return { lat: latitude, lng: longitude };
          }
          const R = 6371e3;
          const p1 = (prev.lat * Math.PI) / 180;
          const p2 = (latitude * Math.PI) / 180;
          const dp = ((latitude - prev.lat) * Math.PI) / 180;
          const dl = ((longitude - prev.lng) * Math.PI) / 180;
          const a =
            Math.sin(dp / 2) * Math.sin(dp / 2) +
            Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          if (R * c > 5) {
            const nextCoord = { lat: latitude, lng: longitude };
            if (typeof position.coords.heading !== 'number' || Number.isNaN(position.coords.heading)) {
              setUserBearing(calculateBearing(prev, nextCoord));
            }
            return nextCoord;
          }
          return prev;
        });
      },
      (error) => {
        if (error && error.code !== 1) {
          setGeoError('Não foi possível obter sua localização.');
          setTimeout(() => setGeoError(null), 6000);
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );

    return () => {
      safeClearWatch(watchId);
      stopNavigationSpeech();
    };
  }, []);

  useEffect(() => {
    if (userLocation && mapRef.current && !initialCenterDone.current) {
      mapRef.current.flyTo({
        center: [userLocation.lng, userLocation.lat],
        zoom: 15,
        duration: 1800,
        essential: true,
      });
      initialCenterDone.current = true;
    }
  }, [userLocation]);

  const fitRouteBounds = useCallback(
    (routeList: CalculatedRoute[], routeIndex: number) => {
      const targetRoute = routeList[routeIndex] || routeList[0];
      if (!targetRoute || !mapRef.current) return;
      const bounds = getRouteBounds(targetRoute.geometry.coordinates);
      if (!bounds) return;

      mapRef.current.fitBounds(bounds, {
        padding: { top: 144, bottom: 64, left: 44, right: 72 },
        pitch: 0,
        bearing: 0,
        duration: 850,
      });
    },
    []
  );

  const calculateRoutes = useCallback(
    async (dest: Coordinates, modeOverride?: TravelMode) => {
      if (!userLocation) {
        setGeoError('Localização de origem não encontrada. Aguarde o GPS.');
        setTimeout(() => setGeoError(null), 5000);
        return;
      }
      if (!MAPBOX_TOKEN) {
        setGeoError('Token do Mapbox não configurado.');
        return;
      }

      const modeToUse = modeOverride ?? travelMode;
      setIsCalculating(true);
      try {
        const finalRoutes = await fetchSafeRoutes(
          userLocation,
          dest,
          reports,
          MAPBOX_TOKEN,
          modeToUse
        );

        if (finalRoutes.length > 0) {
          setRoutes(finalRoutes);
          const safestIndex = finalRoutes.findIndex((r) => r.isSafest);
          const activeIndex = safestIndex >= 0 ? safestIndex : 0;
          setSelectedRouteIndex(activeIndex);
          setIsSheetExpanded(true);

          setTimeout(() => {
            mapRef.current?.resize();
            fitRouteBounds(finalRoutes, activeIndex);
          }, 120);
        } else {
          setGeoError('Nenhuma rota disponível para este destino.');
          setTimeout(() => setGeoError(null), 5000);
        }
      } catch (e) {
        console.error(e);
        setGeoError('Erro ao calcular rotas.');
        setTimeout(() => setGeoError(null), 5000);
      } finally {
        setIsCalculating(false);
      }
    },
    [userLocation, reports, travelMode, fitRouteBounds]
  );

  // Live Turn-by-Turn Navigation Progress, Voice Guidance & Off-route Rerouting
  useEffect(() => {
    if (!isNavigating || !userLocation) return;
    const activeRoute = routes[selectedRouteIndex];
    if (!activeRoute) return;

    const progress = getNavigationProgress(
      userLocation,
      activeRoute,
      currentStepIndex,
      travelMode
    );
    setNavProgress(progress);

    if (progress.currentStepIndex !== currentStepIndex) {
      setCurrentStepIndex(progress.currentStepIndex);
    }

    if (progress.hasArrived) {
      if (!arrivedSpokenRef.current) {
        arrivedSpokenRef.current = true;
        speakNavigationInstruction(
          'Você chegou ao seu destino com segurança.',
          voiceEnabled
        );
      }
      return;
    }

    if (
      progress.currentStepIndex !== lastSpokenStepRef.current &&
      activeRoute.steps[progress.currentStepIndex]
    ) {
      lastSpokenStepRef.current = progress.currentStepIndex;
      speakNavigationInstruction(
        activeRoute.steps[progress.currentStepIndex].instruction,
        voiceEnabled
      );
    }

    // Automatic off-route recalculation with 12s cooldown
    const now = Date.now();
    if (
      progress.isOffRoute &&
      destination &&
      MAPBOX_TOKEN &&
      !isRecalculatingRef.current &&
      now - lastRecalculateAtRef.current > 12000
    ) {
      isRecalculatingRef.current = true;
      lastRecalculateAtRef.current = now;
      setIsRecalculating(true);
      speakNavigationInstruction('Recalculando rota segura.', voiceEnabled);

      fetchSafeRoutes(
        userLocation,
        { lat: destination.lat, lng: destination.lng },
        reports,
        MAPBOX_TOKEN,
        travelMode
      )
        .then((updatedRoutes) => {
          if (updatedRoutes.length > 0) {
            setRoutes(updatedRoutes);
            setSelectedRouteIndex(0);
            const firstStep = updatedRoutes[0].steps.length > 1 ? 1 : 0;
            setCurrentStepIndex(firstStep);
            lastSpokenStepRef.current = firstStep;
            if (updatedRoutes[0].steps[firstStep]) {
              speakNavigationInstruction(
                updatedRoutes[0].steps[firstStep].instruction,
                voiceEnabled
              );
            }
          }
        })
        .catch((err) => console.error('Off-route recalculation failed:', err))
        .finally(() => {
          isRecalculatingRef.current = false;
          setIsRecalculating(false);
        });
    }
  }, [
    isNavigating,
    travelMode,
    userLocation,
    routes,
    selectedRouteIndex,
    currentStepIndex,
    voiceEnabled,
    destination,
    reports,
  ]);

  // Support deep link from MapPage: /route?destination=...
  useEffect(() => {
    const destParam = searchParams.get('destination');
    if (
      !destParam ||
      !userLocation ||
      handledUrlDestinationRef.current === destParam
    ) {
      return;
    }

    handledUrlDestinationRef.current = destParam;
    skipSearchRef.current = true;
    setSearchQuery(destParam);

    searchRouteDestinations(destParam, userLocation, MAPBOX_TOKEN)
      .then((results) => {
        if (results.length > 0) {
          const top = results[0];
          skipSearchRef.current = true;
          setDestination({
            lat: top.center[1],
            lng: top.center[0],
            name: top.place_name,
          });
          setSearchQuery(top.place_name);
          setSearchResults([]);
          calculateRoutes({ lat: top.center[1], lng: top.center[0] });
        }
      })
      .catch((e) => console.error('Failed to resolve destination param:', e));
  }, [searchParams, userLocation, calculateRoutes]);

  // Search Destination autocomplete
  useEffect(() => {
    if (skipSearchRef.current) {
      skipSearchRef.current = false;
      return;
    }

    if (destination && searchQuery === destination.name) {
      return;
    }

    if (searchQuery.trim().length > 2) {
      setIsSearching(true);
      const delayDebounceFn = setTimeout(async () => {
        try {
          const results = await searchRouteDestinations(
            searchQuery,
            userLocation,
            MAPBOX_TOKEN
          );
          setSearchResults(results);
        } catch (e) {
          console.error('Search error:', e);
        } finally {
          setIsSearching(false);
        }
      }, 350);

      return () => clearTimeout(delayDebounceFn);
    } else {
      setSearchResults([]);
      setIsSearching(false);
    }
  }, [searchQuery, userLocation, destination]);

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
      const alertDocRef = doc(collection(db, 'emergencyAlerts'));
      const alertId = alertDocRef.id;

      await setDoc(alertDocRef, {
        userId: user.uid,
        userName: user.displayName || 'Vítima',
        location: { lat: userLocation.lat, lng: userLocation.lng },
        status: 'active',
        createdAt: serverTimestamp(),
      });

      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const trustedContacts = userDoc.data()?.trustedContacts || [];

      setSosModalData({
        isOpen: true,
        contacts: trustedContacts,
        location: userLocation,
        alertId,
        audioData: null,
      });

      startRecording(10000)
        .then(async (audioBase64) => {
          if (audioBase64) {
            await updateDoc(alertDocRef, { audioData: audioBase64 });
            setSosModalData((prev) => ({ ...prev, audioData: audioBase64 }));
          }
        })
        .catch((e) => console.log('Audio recording skipped/failed', e));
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

  const handleClearRoute = () => {
    stopNavigationSpeech();
    setIsNavigating(false);
    setNavProgress(null);
    setSearchQuery('');
    setSearchResults([]);
    setDestination(null);
    setRoutes([]);
    if (searchParams.has('destination')) {
      setSearchParams({}, { replace: true });
    }
  };

  const handleSelectSuggestion = (result: SearchSuggestion) => {
    skipSearchRef.current = true;
    setIsNavigating(false);
    setNavProgress(null);
    const dest = {
      lat: result.center[1],
      lng: result.center[0],
      name: result.place_name,
    };
    setDestination(dest);
    setSearchQuery(result.place_name);
    setSearchResults([]);
    calculateRoutes({ lat: dest.lat, lng: dest.lng });
  };

  const handleSelectRoute = (idx: number) => {
    setSelectedRouteIndex(idx);
    fitRouteBounds(routes, idx);
  };

  const handleTravelModeChange = (nextMode: TravelMode) => {
    if (nextMode === travelMode) return;
    setTravelMode(nextMode);
    if (destination) {
      calculateRoutes({ lat: destination.lat, lng: destination.lng }, nextMode);
    }
  };

  const handleStartNavigation = () => {
    const activeRoute = routes[selectedRouteIndex];
    if (!activeRoute) return;

    const initialStepIdx = activeRoute.steps.length > 1 ? 1 : 0;
    lastSpokenStepRef.current = initialStepIdx;
    arrivedSpokenRef.current = false;
    setCurrentStepIndex(initialStepIdx);

    // Orient camera along initial segment if heading hasn't settled yet
    if (userLocation && activeRoute.geometry.coordinates.length > 1) {
      const lookAhead = activeRoute.geometry.coordinates[Math.min(3, activeRoute.geometry.coordinates.length - 1)];
      setUserBearing(
        calculateBearing(userLocation, { lat: lookAhead[1], lng: lookAhead[0] })
      );
      setNavProgress(
        getNavigationProgress(userLocation, activeRoute, initialStepIdx, travelMode)
      );
    }

    setFollowUser(true);
    setIsNavigating(true);

    const modeLabel = TRAVEL_MODE_META[travelMode].label.toLowerCase();
    const firstInstruction =
      activeRoute.steps[initialStepIdx]?.instruction ||
      'Siga pela rota segura indicada no mapa.';
    speakNavigationInstruction(
      `Navegação ${modeLabel} iniciada. ${firstInstruction}`,
      voiceEnabled
    );

    setTimeout(() => {
      mapRef.current?.resize();
    }, 150);
  };

  const handleStopNavigation = () => {
    stopNavigationSpeech();
    setIsNavigating(false);
    setNavProgress(null);
    setFollowUser(true);
    setTimeout(() => {
      mapRef.current?.resize();
      fitRouteBounds(routes, selectedRouteIndex);
    }, 150);
  };

  const handleToggleSheet = () => {
    setIsSheetExpanded((prev) => {
      const next = !prev;
      setTimeout(() => {
        mapRef.current?.resize();
        fitRouteBounds(routes, selectedRouteIndex);
      }, 220);
      return next;
    });
  };

  const triggerGPS = () => {
    if (isNavigating) {
      setFollowUser(true);
    }
    if (userLocation && mapRef.current) {
      const modeMeta = TRAVEL_MODE_META[travelMode];
      mapRef.current.easeTo({
        center: [userLocation.lng, userLocation.lat],
        zoom: isNavigating ? modeMeta.navZoom : 15,
        pitch: isNavigating ? modeMeta.navPitch : 0,
        bearing: isNavigating ? userBearing : 0,
        duration: 900,
        essential: true,
      });
    }
  };

  const activeRoute = routes[selectedRouteIndex];
  const activeStep = activeRoute?.steps?.[currentStepIndex] || null;
  const nearbyAlert =
    isNavigating && userLocation
      ? findNearbyUpcomingAlert(userLocation, reports, 250)
      : null;

  return (
    <div className="flex flex-col h-full bg-slate-900 relative overflow-hidden">
      <TopBar title="Rotas Seguras" />

      {/* Map Viewport Wrapper — resizes smoothly above the collapsible bottom sheet */}
      <div className="flex-1 relative min-h-0">
        {isNavigating ? (
          <RouteNavigationBanner
            currentStep={activeStep}
            distanceToNextTurnMeters={
              navProgress?.distanceToNextTurnMeters ?? activeStep?.distance ?? 0
            }
            hasArrived={Boolean(navProgress?.hasArrived)}
            isRecalculating={isRecalculating}
            voiceEnabled={voiceEnabled}
            nearbyAlert={nearbyAlert}
            onToggleVoice={() => {
              setVoiceEnabled((prev) => {
                const next = !prev;
                if (!next) stopNavigationSpeech();
                return next;
              });
            }}
          />
        ) : (
          <RouteSearchBar
            searchQuery={searchQuery}
            searchResults={searchResults}
            isSearching={isSearching}
            travelMode={travelMode}
            onTravelModeChange={handleTravelModeChange}
            onSearchChange={(val) => {
              setSearchQuery(val);
              if (val === '') {
                handleClearRoute();
              }
            }}
            onClear={handleClearRoute}
            onSelectResult={handleSelectSuggestion}
            onDismissResults={() => setSearchResults([])}
          />
        )}

        {geoError && (
          <div
            className={`absolute ${
              isNavigating ? 'top-[108px]' : 'top-[122px]'
            } left-3 right-3 z-30 bg-red-950/95 border border-red-500/60 text-red-200 px-3.5 py-2.5 rounded-xl shadow-lg flex items-center gap-2.5`}
          >
            <AlertTriangle size={18} className="text-red-400 shrink-0" />
            <p className="text-xs font-medium">{geoError}</p>
          </div>
        )}

        <RouteMapView
          mapRef={mapRef}
          mapboxToken={MAPBOX_TOKEN}
          isMapLoaded={isMapLoaded}
          onMapLoad={() => setIsMapLoaded(true)}
          userLocation={userLocation}
          destination={destination}
          routes={routes}
          selectedRouteIndex={selectedRouteIndex}
          reports={reports}
          riskZones={riskZones}
          isNavigating={isNavigating}
          travelMode={travelMode}
          userBearing={userBearing}
          followUser={followUser}
          onUserMapInteraction={() => setFollowUser(false)}
          onMapTap={() => {
            if (isNavigating) return;
            if (searchResults.length > 0) {
              setSearchResults([]);
            } else if (routes.length > 0 && isSheetExpanded) {
              handleToggleSheet();
            }
          }}
        />

        {isCalculating && (
          <div className="absolute inset-0 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center z-20">
            <div className="bg-slate-800 px-5 py-4 rounded-2xl shadow-xl flex flex-col items-center gap-2.5 border border-slate-700">
              <Loader2 size={28} className="text-blue-400 animate-spin" />
              <p className="text-xs text-white font-medium">
                Analisando rotas seguras...
              </p>
            </div>
          </div>
        )}

        <RouteMapControls
          hasRoutes={routes.length > 0}
          isNavigating={isNavigating}
          isFollowPaused={isNavigating && !followUser}
          isSOSActive={isSOSActive}
          onFitRoute={() => {
            if (isNavigating) {
              setFollowUser(false);
            }
            fitRouteBounds(routes, selectedRouteIndex);
          }}
          onActivatePanic={() => setIsPanicMode(true)}
          onTriggerSOS={handleSOS}
          onCenterGPS={triggerGPS}
        />
      </div>

      {/* Collapsible Route Summary / Live Navigation HUD docked above bottom navigation */}
      <RouteSummarySheet
        routes={routes}
        selectedRouteIndex={selectedRouteIndex}
        isExpanded={isSheetExpanded}
        isNavigating={isNavigating}
        travelMode={travelMode}
        remainingDistanceMeters={navProgress?.remainingDistanceMeters}
        remainingDurationSeconds={navProgress?.remainingDurationSeconds}
        hasArrived={Boolean(navProgress?.hasArrived)}
        onToggleExpand={handleToggleSheet}
        onSelectRoute={handleSelectRoute}
        onStartNavigation={handleStartNavigation}
        onStopNavigation={handleStopNavigation}
      />

      <PanicModeOverlay
        isActive={isPanicMode}
        onDeactivate={() => setIsPanicMode(false)}
        onTriggerSOS={() => {
          setIsPanicMode(false);
          handleSOS();
        }}
      />

      <SOSModal
        isOpen={sosModalData.isOpen}
        onClose={() =>
          setSosModalData((prev) => ({ ...prev, isOpen: false }))
        }
        contacts={sosModalData.contacts}
        location={sosModalData.location}
        isRecordingAudio={isRecording}
        secondsLeft={secondsLeft}
        audioData={sosModalData.audioData}
        alertId={sosModalData.alertId}
        onStopRecording={async () => {
          const audio = await stopRecording();
          if (audio && sosModalData.alertId) {
            await updateDoc(doc(db, 'emergencyAlerts', sosModalData.alertId), {
              audioData: audio,
            });
            setSosModalData((prev) => ({ ...prev, audioData: audio }));
          }
        }}
        onVideoUpload={() => {
          alert(
            'Vídeo anexado com sucesso! (Simulado - Requer Firebase Storage para envio real)'
          );
        }}
      />
    </div>
  );
}
