import { useSignal, useComputed, effect } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import type { Hunt, Station, Riddle, PlaySession, RiddleType, HuntMode } from "@/lib/types.ts";

interface Props {
  hunt: Hunt;
  stations: Station[];
  riddles: Record<string, Riddle[]>;
  playerId: string;
}

type Phase = "solving-discovery" | "navigating" | "solving-challenge";

const ARRIVAL_RADIUS_M = 50;
const ROUTE_ACTIVE = "route-active";
const ROUTE_COMPLETED = "route-completed";
const ROUTE_ANIM_MS = 1500;

function initialPhase(mode: HuntMode): Phase {
  if (mode === "challenge") return "navigating";
  return "solving-discovery";
}

function riddleForPhase(
  phase: Phase,
  stationRiddles: Riddle[],
): Riddle | null {
  const type: RiddleType = phase === "solving-challenge" ? "challenge" : "discovery";
  return stationRiddles.find((r) => r.type === type) ?? stationRiddles[0] ?? null;
}

export default function HuntPlayer({ hunt, stations, riddles, playerId }: Props) {
  const session = useSignal<PlaySession | null>(null);
  const phase = useSignal<Phase>(initialPhase(hunt.mode));
  const answer = useSignal("");
  const feedback = useSignal<{ passed: boolean; feedback: string; hint?: string } | null>(null);
  const verifying = useSignal(false);
  const distanceM = useSignal<number | null>(null);
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const maplibreRef = useRef<any>(null);
  const markersRef = useRef<Map<string, any>>(new Map());
  const watchId = useRef<number | null>(null);
  const animFrameRef = useRef<number>(0);
  const completedSegmentsRef = useRef<[number, number][][]>([]);

  const completedSet = useComputed(() =>
    new Set(session.value?.completedStationIds ?? [])
  );

  const currentIndex = useComputed(() =>
    session.value?.currentStationIndex ?? 0
  );

  const currentStation = useComputed(() =>
    stations[currentIndex.value] ?? null
  );

  const currentRiddle = useComputed((): Riddle | null => {
    const station = currentStation.value;
    if (!station) return null;
    return riddleForPhase(phase.value, riddles[station.id] ?? []);
  });

  const isComplete = useComputed(() =>
    completedSet.value.size === stations.length
  );

  useEffect(() => {
    startSession();
    return () => {
      if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  useEffect(() => {
    initMap();
  }, []);

  useEffect(() => {
    const dispose = effect(() => {
      const completed = completedSet.value;
      const showCurrent = phase.value === "navigating" ? currentStation.value : null;
      syncMarkers(completed, showCurrent);
    });
    return dispose;
  }, []);

  // In challenge mode, start GPS navigation immediately
  useEffect(() => {
    if (hunt.mode === "challenge") {
      const dispose = effect(() => {
        if (session.value && phase.value === "navigating" && currentStation.value) {
          startNavigating();
        }
      });
      return dispose;
    }
  }, []);

  async function startSession() {
    const res = await fetch("/api/sessions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Player-Id": playerId,
      },
      body: JSON.stringify({ huntId: hunt.id }),
    });
    session.value = await res.json();
  }

  async function initMap() {
    if (!mapContainer.current) return;

    const { default: maplibregl } = await import("maplibre-gl");
    maplibreRef.current = maplibregl;

    const center: [number, number] = stations.length > 0
      ? [stations[0].lng, stations[0].lat]
      : [13.405, 52.52];

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
      center,
      zoom: 14,
    });

    mapRef.current = map;

    map.addControl(new maplibregl.NavigationControl(), "top-right");

    const geolocate = new maplibregl.GeolocateControl({
      positionOptions: { enableHighAccuracy: true },
      trackUserLocation: true,
    });
    map.addControl(geolocate, "top-right");

    map.on("load", () => {
      geolocate.trigger();

      const emptyLine = { type: "Feature" as const, geometry: { type: "LineString" as const, coordinates: [] as number[][] }, properties: {} };
      const emptyMulti = { type: "Feature" as const, geometry: { type: "MultiLineString" as const, coordinates: [] as number[][][] }, properties: {} };

      map.addSource(ROUTE_COMPLETED, { type: "geojson", data: emptyMulti });
      map.addLayer({
        id: "route-completed-layer",
        type: "line",
        source: ROUTE_COMPLETED,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#a8a29e", "line-width": 3, "line-dasharray": [0, 2.5], "line-opacity": 0.5 },
      });

      map.addSource(ROUTE_ACTIVE, { type: "geojson", data: emptyLine });
      map.addLayer({
        id: "route-active-layer",
        type: "line",
        source: ROUTE_ACTIVE,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#16a34a", "line-width": 3.5, "line-dasharray": [0, 2.5], "line-opacity": 0.85 },
      });
    });
  }

  function syncMarkers(completed: Set<string>, navigatingTo: Station | null) {
    const map = mapRef.current;
    const maplibregl = maplibreRef.current;
    if (!map || !maplibregl) return;

    const shouldShow = new Set<string>(completed);
    if (navigatingTo) shouldShow.add(navigatingTo.id);

    // In challenge mode, always show the current station
    if (hunt.mode === "challenge" && currentStation.value) {
      shouldShow.add(currentStation.value.id);
    }

    for (const [id, marker] of markersRef.current) {
      if (!shouldShow.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    }

    for (const station of stations) {
      if (!shouldShow.has(station.id)) continue;
      if (markersRef.current.has(station.id)) {
        const el = markersRef.current.get(station.id).getElement();
        const done = completed.has(station.id);
        el.style.background = done ? "#a8a29e" : "#16a34a";
        el.style.opacity = done ? "0.7" : "1";
        el.style.animation = done ? "none" : "pulse 2s infinite";
        continue;
      }

      const idx = stations.indexOf(station);
      const done = completed.has(station.id);
      const el = document.createElement("div");
      el.style.cssText = `
        width: 36px; height: 36px; border-radius: 50%;
        background: ${done ? "#a8a29e" : "#16a34a"};
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        display: flex; align-items: center; justify-content: center;
        color: white; font-weight: 700; font-size: 14px;
        opacity: ${done ? "0.7" : "1"};
        transition: background 300ms, opacity 300ms;
        ${done ? "" : "animation: pulse 2s infinite;"}
      `;
      el.textContent = String(idx + 1);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([station.lng, station.lat])
        .addTo(map);

      markersRef.current.set(station.id, marker);
    }
  }

  function animateRouteLine(from: [number, number], to: [number, number]) {
    const map = mapRef.current;
    if (!map || !map.getSource(ROUTE_ACTIVE)) return;

    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);

    const POINTS = 80;
    const allPoints: [number, number][] = [];
    for (let i = 0; i <= POINTS; i++) {
      const t = i / POINTS;
      allPoints.push([
        from[0] + (to[0] - from[0]) * t,
        from[1] + (to[1] - from[1]) * t,
      ]);
    }

    const start = performance.now();

    function tick() {
      const progress = Math.min((performance.now() - start) / ROUTE_ANIM_MS, 1);
      const eased = 1 - (1 - progress) ** 3;
      const n = Math.max(2, Math.ceil(eased * POINTS) + 1);

      const src = map.getSource(ROUTE_ACTIVE);
      if (src) {
        (src as any).setData({
          type: "Feature",
          geometry: { type: "LineString", coordinates: allPoints.slice(0, n) },
          properties: {},
        });
      }

      if (progress < 1) animFrameRef.current = requestAnimationFrame(tick);
    }

    animFrameRef.current = requestAnimationFrame(tick);
  }

  function transferRouteToCompleted(from: [number, number], to: [number, number]) {
    const map = mapRef.current;
    if (!map) return;

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = 0;
    }

    completedSegmentsRef.current.push([from, to]);

    const completedSrc = map.getSource(ROUTE_COMPLETED);
    if (completedSrc) {
      (completedSrc as any).setData({
        type: "Feature",
        geometry: { type: "MultiLineString", coordinates: completedSegmentsRef.current },
        properties: {},
      });
    }

    const activeSrc = map.getSource(ROUTE_ACTIVE);
    if (activeSrc) {
      (activeSrc as any).setData({
        type: "Feature",
        geometry: { type: "LineString", coordinates: [] },
        properties: {},
      });
    }
  }

  function startNavigating() {
    const station = currentStation.value;
    if (!station) return;

    phase.value = "navigating";
    feedback.value = null;
    answer.value = "";

    const map = mapRef.current;
    const idx = currentIndex.value;

    if (idx > 0 && map) {
      const prev = stations[idx - 1];
      const from: [number, number] = [prev.lng, prev.lat];
      const to: [number, number] = [station.lng, station.lat];

      map.fitBounds([from, to], {
        padding: { top: 80, bottom: 280, left: 60, right: 60 },
        duration: ROUTE_ANIM_MS,
      });
      animateRouteLine(from, to);
    } else if (map) {
      map.flyTo({ center: [station.lng, station.lat], zoom: 16, duration: ROUTE_ANIM_MS });
    }

    if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const d = haversineM(pos.coords.latitude, pos.coords.longitude, station.lat, station.lng);
        distanceM.value = Math.round(d);

        if (d <= ARRIVAL_RADIUS_M) {
          arriveAtStation();
        }
      },
      () => { distanceM.value = null; },
      { enableHighAccuracy: true, maximumAge: 3000 },
    );
  }

  function arriveAtStation() {
    if (watchId.current != null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }

    distanceM.value = null;
    feedback.value = null;

    if (hunt.mode === "discovery") {
      completeCurrentStation();
    } else {
      // Challenge or full mode: show the challenge riddle
      phase.value = "solving-challenge";
    }
  }

  function completeCurrentStation() {
    const s = session.value;
    const station = currentStation.value;
    if (!s || !station) return;

    const idx = currentIndex.value;
    if (idx > 0) {
      const prev = stations[idx - 1];
      transferRouteToCompleted(
        [prev.lng, prev.lat],
        [station.lng, station.lat],
      );
    }

    session.value = {
      ...s,
      completedStationIds: [...s.completedStationIds, station.id],
      currentStationIndex: s.currentStationIndex + 1,
    };

    fetch("/api/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        riddleId: currentRiddle.peek()?.id,
        sessionId: s.id,
        answer: "__gps_arrival__",
      }),
    });

    phase.value = initialPhase(hunt.mode);
    feedback.value = null;
  }

  async function submitAnswer() {
    const riddle = currentRiddle.value;
    if (!riddle || !answer.value.trim()) return;

    verifying.value = true;
    feedback.value = null;

    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          riddleId: riddle.id,
          sessionId: session.value?.id,
          answer: answer.value.trim(),
        }),
      });
      const result = await res.json();
      feedback.value = result;

      if (result.passed) {
        if (phase.value === "solving-discovery") {
          setTimeout(() => startNavigating(), 1200);
        } else if (phase.value === "solving-challenge") {
          setTimeout(() => completeCurrentStation(), 1200);
        }
      }
    } catch {
      feedback.value = { passed: false, feedback: "Something went wrong. Try again!" };
    } finally {
      verifying.value = false;
    }
  }

  function formatDistance(m: number): string {
    if (m >= 1000) return `${(m / 1000).toFixed(1)} km`;
    return `${m} m`;
  }

  function phaseLabel(): string {
    if (phase.value === "solving-discovery") return "Clue";
    if (phase.value === "solving-challenge") return "Challenge";
    return "Navigate";
  }

  return (
    <div style={{ position: "relative", height: "100vh", display: "flex", flexDirection: "column" }}>
      <style>{`
        @keyframes pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(22,163,74,0.4); }
          50% { box-shadow: 0 0 0 12px rgba(22,163,74,0); }
        }
      `}</style>

      {/* Header */}
      <div style={{
        padding: "0.75rem 1rem",
        background: "white",
        borderBottom: "1px solid #e7e5e4",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        zIndex: 10,
      }}>
        <div>
          <a href="/" style={{ color: "#16a34a", fontSize: "0.75rem", textDecoration: "none" }}>&larr; Back</a>
          <h1 style={{ fontSize: "1.125rem", fontWeight: 700 }}>{hunt.title}</h1>
        </div>
        <span class="badge">
          {completedSet.value.size}/{stations.length}
        </span>
      </div>

      {/* Map */}
      <div ref={mapContainer} style={{ flex: 1 }} />

      {/* Completion banner */}
      {isComplete.value && (
        <div style={{
          position: "absolute", bottom: 0, left: 0, right: 0,
          padding: "2rem", background: "rgba(22,163,74,0.95)", color: "white",
          textAlign: "center", zIndex: 20,
        }}>
          <h2 style={{ fontSize: "1.5rem", fontWeight: 700 }}>Treasure Found!</h2>
          <p style={{ marginTop: "0.5rem" }}>You found all {stations.length} stations.</p>
          <a href="/" class="btn" style={{ marginTop: "1rem", background: "white", color: "#16a34a" }}>
            Back to hunts
          </a>
        </div>
      )}

      {/* Bottom panel */}
      {!isComplete.value && (
        <div style={{
          position: "absolute", bottom: 0, left: 0, right: 0,
          background: "white", borderTop: "1px solid #e7e5e4",
          borderRadius: "1rem 1rem 0 0",
          padding: "1.25rem",
          maxHeight: "50vh",
          overflowY: "auto",
          boxShadow: "0 -4px 24px rgba(0,0,0,0.1)",
          zIndex: 20,
        }}>

          {/* Solving a riddle (discovery or challenge) */}
          {(phase.value === "solving-discovery" || phase.value === "solving-challenge") && currentRiddle.value && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#a8a29e", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  {phaseLabel()} {currentIndex.value + 1} of {stations.length}
                </span>
                {currentRiddle.value.difficulty && (
                  <span class="badge">{currentRiddle.value.difficulty}</span>
                )}
              </div>

              {phase.value === "solving-challenge" && currentStation.value && (
                <h2 style={{ fontSize: "1.125rem", fontWeight: 600, marginBottom: "0.5rem" }}>
                  {currentStation.value.name}
                </h2>
              )}

              <p style={{ fontSize: "1.0625rem", lineHeight: 1.6 }}>
                {currentRiddle.value.question}
              </p>

              {currentRiddle.value.answerType === "text" && (
                <div style={{ marginTop: "1rem" }}>
                  <input
                    class="input"
                    value={answer.value}
                    onInput={(e) => { answer.value = (e.target as HTMLInputElement).value; }}
                    placeholder={phase.value === "solving-discovery" ? "Where should you go?" : "Your answer..."}
                    onKeyDown={(e) => { if (e.key === "Enter") submitAnswer(); }}
                  />
                  <button
                    class="btn btn-primary"
                    style={{ marginTop: "0.75rem", width: "100%" }}
                    onClick={submitAnswer}
                    disabled={verifying.value || !answer.value.trim()}
                  >
                    {verifying.value ? "Checking..." : "Submit Answer"}
                  </button>
                </div>
              )}

              {feedback.value && (
                <div style={{
                  marginTop: "0.75rem",
                  padding: "0.75rem",
                  background: feedback.value.passed ? "#f0fdf4" : "#fef2f2",
                  borderRadius: "0.5rem",
                  fontSize: "0.875rem",
                }}>
                  <p style={{ fontWeight: 500, color: feedback.value.passed ? "#16a34a" : "#dc2626" }}>
                    {feedback.value.feedback}
                  </p>
                  {feedback.value.hint && !feedback.value.passed && (
                    <p style={{ color: "#78716c", marginTop: "0.25rem" }}>
                      Hint: {feedback.value.hint}
                    </p>
                  )}
                  {feedback.value.passed && phase.value === "solving-discovery" && (
                    <p style={{ color: "#16a34a", marginTop: "0.25rem" }}>
                      Location revealed — navigating...
                    </p>
                  )}
                  {feedback.value.passed && phase.value === "solving-challenge" && (
                    <p style={{ color: "#16a34a", marginTop: "0.25rem" }}>
                      Challenge complete!
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Navigating to the station */}
          {phase.value === "navigating" && currentStation.value && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#16a34a", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Navigate to station {currentIndex.value + 1}
                </span>
              </div>

              <h2 style={{ fontSize: "1.125rem", fontWeight: 600 }}>
                {currentStation.value.name}
              </h2>
              {currentStation.value.description && (
                <p style={{ fontSize: "0.875rem", color: "#78716c", marginTop: "0.25rem" }}>
                  {currentStation.value.description}
                </p>
              )}

              <div style={{
                marginTop: "1rem",
                padding: "1rem",
                background: distanceM.value != null && distanceM.value <= ARRIVAL_RADIUS_M ? "#f0fdf4" : "#fafaf9",
                borderRadius: "0.5rem",
                textAlign: "center",
              }}>
                {distanceM.value != null ? (
                  <div>
                    <p style={{
                      fontSize: "2rem",
                      fontWeight: 700,
                      color: distanceM.value <= ARRIVAL_RADIUS_M ? "#16a34a" : "#1c1917",
                    }}>
                      {formatDistance(distanceM.value)}
                    </p>
                    <p style={{ fontSize: "0.8125rem", color: "#78716c", marginTop: "0.25rem" }}>
                      {distanceM.value <= ARRIVAL_RADIUS_M
                        ? "You're here!"
                        : `Get within ${ARRIVAL_RADIUS_M}m to check in`}
                    </p>
                  </div>
                ) : (
                  <p style={{ fontSize: "0.875rem", color: "#a8a29e" }}>
                    Waiting for GPS signal...
                  </p>
                )}
              </div>

              <button
                class="btn btn-secondary"
                style={{ marginTop: "0.75rem", width: "100%", fontSize: "0.8125rem" }}
                onClick={arriveAtStation}
              >
                I'm here (manual check-in)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function haversineM(
  lat1: number, lng1: number,
  lat2: number, lng2: number,
): number {
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg: number): number {
  return deg * Math.PI / 180;
}
