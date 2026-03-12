import React, { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Polyline, Circle, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { vehicles, deliveryStops, congestionZones, warehouseLocation, hazardZones } from "@/data/mockData";
import { fetchRoute, buildWaypoints, buildWaypointsWithHazardAvoidance, buildWaypointsWithHazardAvoidanceAsync, RouteStep, HazardInfo } from "@/lib/routingService";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const vehicleIcon = (status: string, isSelected: boolean) =>
  L.divIcon({
    className: "custom-marker",
    html: `<div style="
      width: ${isSelected ? 40 : 32}px; height: ${isSelected ? 40 : 32}px; border-radius: 50%;
      background: ${status === "active" ? "linear-gradient(135deg, #0ea5e9, #a78bfa)" : "#94a3b8"};
      border: ${isSelected ? "4px" : "3px"} solid ${isSelected ? "#f59e0b" : "white"}; 
      box-shadow: ${isSelected ? "0 0 16px rgba(245,158,11,0.6)" : "0 2px 8px rgba(0,0,0,0.3)"};
      display: flex; align-items: center; justify-content: center;
      transition: all 0.3s ease;
    ">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
        <rect x="1" y="3" width="15" height="13" rx="2"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/>
        <circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>
      </svg>
    </div>`,
    iconSize: [isSelected ? 40 : 32, isSelected ? 40 : 32],
    iconAnchor: [isSelected ? 20 : 16, isSelected ? 20 : 16],
  });

const warehouseIcon = L.divIcon({
  className: "custom-marker",
  html: `<div style="
    width: 36px; height: 36px; border-radius: 8px;
    background: linear-gradient(135deg, #0ea5e9, #a78bfa);
    border: 3px solid white; box-shadow: 0 2px 12px rgba(0,0,0,0.3);
    display: flex; align-items: center; justify-content: center;
  ">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  </div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});

const stopIcon = (status: string, index?: number) =>
  L.divIcon({
    className: "custom-marker",
    html: `<div style="
      width: 24px; height: 24px; border-radius: 50%;
      background: ${status === "delivered" ? "#a855f7" : "#f59e0b"};
      border: 2px solid white; box-shadow: 0 1px 6px rgba(0,0,0,0.25);
      display: flex; align-items: center; justify-content: center;
      font-size: ${status === "delivered" ? "14px" : "10px"}; font-weight: 700; color: white;
    ">${status === "delivered" ? "✓" : (index !== undefined ? index + 1 : "")}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });

const routeColors = ["#0ea5e9", "#a78bfa", "#f59e0b", "#22c55e", "#ec4899", "#f97316", "#06b6d4"];

const congestionColors = {
  high: { color: "#ef4444", fillOpacity: 0.25 },
  medium: { color: "#f59e0b", fillOpacity: 0.18 },
  low: { color: "#22c55e", fillOpacity: 0.12 },
};

const hazardColors: Record<string, { color: string; fillColor: string; fillOpacity: number; icon: string }> = {
  accident: { color: "#dc2626", fillColor: "#dc2626", fillOpacity: 0.2, icon: "⚠️" },
  rain: { color: "#3b82f6", fillColor: "#3b82f6", fillOpacity: 0.15, icon: "🌧️" },
  construction: { color: "#f97316", fillColor: "#f97316", fillOpacity: 0.15, icon: "🚧" },
  flood: { color: "#6366f1", fillColor: "#6366f1", fillOpacity: 0.2, icon: "🌊" },
};

const hazardIcon = (type: string) =>
  L.divIcon({
    className: "custom-marker",
    html: `<div style="
      width: 28px; height: 28px; border-radius: 50%;
      background: ${hazardColors[type]?.color || "#ef4444"};
      border: 2px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      display: flex; align-items: center; justify-content: center;
      font-size: 14px; animation: pulse 2s infinite;
    ">${hazardColors[type]?.icon || "⚠️"}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });

function interpolate(p1: [number, number], p2: [number, number], t: number): [number, number] {
  return [p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t];
}

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface RoadRoute {
  vehicleId: string;
  geometry: [number, number][];
  steps: RouteStep[];
  totalDistance: string;
  totalDuration: string;
  reroutedStops?: string[];
  rerouteReason?: string;
  returnsToWarehouse?: boolean;
}

function AnimatedVehicles({
  selectedVehicle,
  onSelectVehicle,
  roadRoutes,
  onStopDelivered,
  deliveredStopIds,
  onVehiclePhaseChange,
  restartedVehicles,
  onCurrentStepChange,
  onReturnStepsLoaded,
  onReturnStepChange,
  onPhaseChange,
}: {
  selectedVehicle: string | null;
  onSelectVehicle: (id: string | null) => void;
  roadRoutes: Record<string, RoadRoute>;
  onStopDelivered?: (stopId: string) => void;
  deliveredStopIds: Set<string>;
  onVehiclePhaseChange?: (vehicleId: string, phase: string) => void;
  restartedVehicles?: Set<string>;
  onCurrentStepChange?: (vehicleId: string, stepIndex: number) => void;
  onReturnStepsLoaded?: (vehicleId: string, steps: RouteStep[]) => void;
  onReturnStepChange?: (vehicleId: string, stepIndex: number) => void;
  onPhaseChange?: (vehicleId: string, phase: string) => void;
}) {
  const map = useMap();
  const markersRef = useRef<L.Marker[]>([]);
  const progressRef = useRef<Record<string, number>>({});
  const phaseRef = useRef<Record<string, string>>({});
  const returnRouteRef = useRef<Record<string, [number, number][]>>({});
  const returnStepsRef = useRef<Record<string, RouteStep[]>>({});
  const returnFetchingRef = useRef<Set<string>>(new Set());
  const reportedPhaseRef = useRef<Record<string, string>>({});
  const currentStepRef = useRef<Record<string, number>>({});
  const returnStepRef = useRef<Record<string, number>>({});

  const reportPhase = (vehicleId: string, phase: string) => {
    if (reportedPhaseRef.current[vehicleId] !== phase) {
      reportedPhaseRef.current[vehicleId] = phase;
      onVehiclePhaseChange?.(vehicleId, phase);
    }
  };

  // Handle restart signals
  useEffect(() => {
    if (!restartedVehicles) return;
    restartedVehicles.forEach((vId) => {
      if (phaseRef.current[vId] === "idle") {
        phaseRef.current[vId] = "delivering";
        progressRef.current[vId] = 0;
        currentStepRef.current[vId] = 0;
        delete returnRouteRef.current[vId];
        delete returnStepsRef.current[vId];
        delete returnStepRef.current[vId];
        returnFetchingRef.current.delete(vId);
        reportPhase(vId, "delivering");
        onCurrentStepChange?.(vId, 0);
        onPhaseChange?.(vId, "delivering");
      }
    });
  }, [restartedVehicles]);

  useEffect(() => {
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    vehicles.forEach((v) => {
      // All vehicles start idle at warehouse
      if (!phaseRef.current[v.id]) phaseRef.current[v.id] = "idle";
      progressRef.current[v.id] = progressRef.current[v.id] || 0;

      const isIdle = phaseRef.current[v.id] === "idle";
      const startPos: [number, number] = isIdle ? warehouseLocation : [v.lat, v.lng];
      const marker = L.marker(startPos, {
        icon: vehicleIcon(isIdle ? "idle" : v.status, selectedVehicle === v.id),
        zIndexOffset: selectedVehicle === v.id ? 1000 : 0,
      })
        .addTo(map)
        .bindPopup(`
          <div style="font-family: 'Plus Jakarta Sans', sans-serif; min-width: 180px;">
            <strong style="font-size: 14px;">${v.name}</strong><br/>
            <span style="color: #64748b;">Driver: ${v.driver}</span><br/>
            <span style="color: #64748b;">Speed: ${v.speed} km/h</span><br/>
            <span style="color: #64748b;">ETA: ${v.eta}</span><br/>
            <span style="color: #64748b;">Fuel: ${v.fuel}%</span><br/>
            <span style="color: #64748b;">Deliveries: ${v.completedDeliveries}/${v.deliveries}</span>
          </div>
        `)
        .on("click", () => {
          onSelectVehicle(selectedVehicle === v.id ? null : v.id);
        });
      markersRef.current.push(marker);
    });

    // Report initial phases
    vehicles.forEach((v) => {
      reportPhase(v.id, phaseRef.current[v.id] || "idle");
    });

    const interval = setInterval(() => {
      vehicles.forEach((v, idx) => {
        if (v.status !== "active") return;
        const phase = phaseRef.current[v.id] || "delivering";
        if (phase === "idle") return;

        const roadRoute = roadRoutes[v.id];
        const deliveryRoute = roadRoute ? roadRoute.geometry : v.route;
        if (deliveryRoute.length < 2) return;

        const speed = roadRoute ? 0.0003 : 0.0008;
        let progress = progressRef.current[v.id] || 0;

        const vehicleStops = deliveryStops.filter((s) => s.assignedVehicle === v.id);
        const allDelivered = vehicleStops.every((s) => deliveredStopIds.has(s.id));

        if (phase === "delivering") {
          progress += speed + Math.random() * speed * 0.3;
          reportPhase(v.id, "delivering");

          if (allDelivered && !returnFetchingRef.current.has(v.id) && !returnRouteRef.current[v.id]) {
            const totalSegs = deliveryRoute.length - 1;
            const sf = Math.min(progress, 0.999) * totalSegs;
            const si = Math.min(Math.floor(sf), totalSegs - 1);
            const currentPos = interpolate(deliveryRoute[si], deliveryRoute[si + 1], sf - si);

            returnFetchingRef.current.add(v.id);
            fetchRoute([currentPos, warehouseLocation]).then((result) => {
              returnFetchingRef.current.delete(v.id);
              if (result && result.geometry.length >= 2) {
                returnRouteRef.current[v.id] = result.geometry;
                returnStepsRef.current[v.id] = result.steps || [];
                returnStepRef.current[v.id] = 0;
                phaseRef.current[v.id] = "returning";
                progressRef.current[v.id] = 0;
                reportPhase(v.id, "returning");
                onReturnStepsLoaded?.(v.id, result.steps || []);
                onReturnStepChange?.(v.id, 0);
                onPhaseChange?.(v.id, "returning");
              }
            });
          }

          if (!allDelivered && progress > 1) {
            progress = progress - 1;
          }

          progressRef.current[v.id] = progress;
          const totalSegs = deliveryRoute.length - 1;
          const sf = Math.min(progress, 0.999) * totalSegs;
          const si = Math.min(Math.floor(sf), totalSegs - 1);
          const pos = interpolate(deliveryRoute[si], deliveryRoute[si + 1], sf - si);
          const marker = markersRef.current[idx];
          if (marker) marker.setLatLng(pos);

          // Track current navigation step — find nearest upcoming step
          if (roadRoute && roadRoute.steps.length > 0) {
            const prevStep = currentStepRef.current[v.id] ?? 0;

            // Find the nearest step from current position onward
            let bestStep = prevStep;
            let bestDist = Infinity;
            for (let si2 = prevStep; si2 < roadRoute.steps.length; si2++) {
              const step = roadRoute.steps[si2];
              if (!step.maneuver.location) continue;
              const d = haversineDistance(pos[0], pos[1], step.maneuver.location[1], step.maneuver.location[0]);
              if (d < bestDist) {
                bestDist = d;
                bestStep = si2;
              }
            }

            // If we're very close to the best step, show the next one (we've reached it)
            if (bestDist < 150 && bestStep < roadRoute.steps.length - 1) {
              // Unless it's an arrive step — show it when close
              if (roadRoute.steps[bestStep].maneuver.type !== "arrive") {
                bestStep = bestStep + 1;
              }
            }

            // Ensure we never go backward
            const newStep = Math.max(bestStep, prevStep);

            if (currentStepRef.current[v.id] !== newStep) {
              currentStepRef.current[v.id] = newStep;
              onCurrentStepChange?.(v.id, newStep);
            }
          }

          vehicleStops.forEach((stop) => {
            if (deliveredStopIds.has(stop.id)) return;
            const dist = haversineDistance(pos[0], pos[1], stop.lat, stop.lng);
            // Only mark delivered when vehicle is very close (within 80m)
            if (dist < 80) {
              onStopDelivered?.(stop.id);
            }
          });
          return;
        }

        if (phase === "returning") {
          const returnRoute = returnRouteRef.current[v.id];
          if (!returnRoute || returnRoute.length < 2) return;

          progress = progressRef.current[v.id] || 0;
          progress += speed + Math.random() * speed * 0.3;

          if (progress >= 0.995) {
            phaseRef.current[v.id] = "idle";
            reportPhase(v.id, "idle");
            onPhaseChange?.(v.id, "idle");
            const marker = markersRef.current[idx];
            if (marker) {
              marker.setLatLng(warehouseLocation);
              marker.setIcon(vehicleIcon("idle", selectedVehicle === v.id));
            }
            progressRef.current[v.id] = 0;
            delete returnStepRef.current[v.id];
            return;
          }

          progressRef.current[v.id] = progress;
          const totalSegs = returnRoute.length - 1;
          const sf = progress * totalSegs;
          const si = Math.min(Math.floor(sf), totalSegs - 1);
          const pos = interpolate(returnRoute[si], returnRoute[si + 1], sf - si);
          const marker = markersRef.current[idx];
          if (marker) marker.setLatLng(pos);

          // Track return navigation steps — scan forward through all remaining steps
          const retSteps = returnStepsRef.current[v.id];
          if (retSteps && retSteps.length > 0) {
            const prevStep = returnStepRef.current[v.id] ?? 0;

            let bestStep = prevStep;
            let bestDist = Infinity;
            for (let si2 = prevStep; si2 < retSteps.length; si2++) {
              const step = retSteps[si2];
              if (!step.maneuver.location) continue;
              const d = haversineDistance(pos[0], pos[1], step.maneuver.location[1], step.maneuver.location[0]);
              if (d < bestDist) {
                bestDist = d;
                bestStep = si2;
              }
            }

            if (bestDist < 150 && bestStep < retSteps.length - 1) {
              if (retSteps[bestStep].maneuver.type !== "arrive") {
                bestStep = bestStep + 1;
              }
            }

            const newStep = Math.max(bestStep, prevStep);

            if (returnStepRef.current[v.id] !== newStep) {
              returnStepRef.current[v.id] = newStep;
              onReturnStepChange?.(v.id, newStep);
            }
          }
          return;
        }
      });
    }, 150);

    return () => {
      clearInterval(interval);
      markersRef.current.forEach((m) => m.remove());
    };
  }, [map, selectedVehicle, onSelectVehicle, roadRoutes, onStopDelivered, deliveredStopIds]);

  return null;
}

interface FleetMapProps {
  className?: string;
  highlightVehicle?: string;
  selectedVehicle?: string | null;
  onSelectVehicle?: (id: string | null) => void;
  useAlternateRoutes?: boolean;
  roadRoutes?: Record<string, RoadRoute>;
  onRoutesLoaded?: (routes: Record<string, RoadRoute>) => void;
  deliveredStopIds?: Set<string>;
  onStopDelivered?: (stopId: string) => void;
  onVehiclePhaseChange?: (vehicleId: string, phase: string) => void;
  restartedVehicles?: Set<string>;
}

const maneuverNavIcon = (type: string, modifier?: string) => {
  if (type === "turn" && modifier?.includes("left")) return "↰";
  if (type === "turn" && modifier?.includes("right")) return "↱";
  if (type === "arrive") return "📍";
  if (type === "depart") return "🚀";
  return "→";
};

const FleetMap = ({
  className = "",
  highlightVehicle,
  selectedVehicle: externalSelected,
  onSelectVehicle: externalOnSelect,
  useAlternateRoutes = false,
  roadRoutes: externalRoadRoutes,
  onRoutesLoaded,
  deliveredStopIds = new Set(),
  onStopDelivered,
  onVehiclePhaseChange,
  restartedVehicles,
}: FleetMapProps) => {
  const [internalSelected, setInternalSelected] = useState<string | null>(null);
  const [internalRoadRoutes, setInternalRoadRoutes] = useState<Record<string, RoadRoute>>({});
  const [currentSteps, setCurrentSteps] = useState<Record<string, number>>({});
  const [returnStepsMap, setReturnStepsMap] = useState<Record<string, RouteStep[]>>({});
  const [returnCurrentSteps, setReturnCurrentSteps] = useState<Record<string, number>>({});
  const [vehiclePhasesLocal, setVehiclePhasesLocal] = useState<Record<string, string>>({});
  const selected = externalSelected !== undefined ? externalSelected : highlightVehicle || internalSelected;
  const onSelect = externalOnSelect || setInternalSelected;
  const roadRoutes = externalRoadRoutes || internalRoadRoutes;
  const fetchedRef = useRef(false);
  const rerouteTriggeredRef = useRef<Set<string>>(new Set());

  const handleCurrentStepChange = React.useCallback((vehicleId: string, stepIndex: number) => {
    setCurrentSteps(prev => {
      if (prev[vehicleId] === stepIndex) return prev;
      return { ...prev, [vehicleId]: stepIndex };
    });
  }, []);

  const handleReturnStepsLoaded = React.useCallback((vehicleId: string, steps: RouteStep[]) => {
    setReturnStepsMap(prev => ({ ...prev, [vehicleId]: steps }));
  }, []);

  const handleReturnStepChange = React.useCallback((vehicleId: string, stepIndex: number) => {
    setReturnCurrentSteps(prev => {
      if (prev[vehicleId] === stepIndex) return prev;
      return { ...prev, [vehicleId]: stepIndex };
    });
  }, []);

  const handlePhaseChangeLocal = React.useCallback((vehicleId: string, phase: string) => {
    setVehiclePhasesLocal(prev => {
      if (prev[vehicleId] === phase) return prev;
      return { ...prev, [vehicleId]: phase };
    });
  }, []);

  // Convert hazard zones to HazardInfo for routing
  const hazardInfos: HazardInfo[] = hazardZones.map((hz) => ({
    center: hz.center,
    radius: hz.radius,
    type: hz.type,
    severity: hz.severity,
    label: hz.label,
  }));

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;

    const loadRoutes = async () => {
      const routes: Record<string, RoadRoute> = {};
      const promises = vehicles.filter(v => v.status === "active").map(async (v) => {
        const stops = deliveryStops
          .filter((s) => s.assignedVehicle === v.id)
          .filter((s) => !deliveredStopIds.has(s.id));
        if (stops.length === 0) return;

        // Use async AI hazard-aware routing from warehouse
        const { waypoints, rerouted, hazardMap } = await buildWaypointsWithHazardAvoidanceAsync(
          warehouseLocation,
          stops,
          hazardInfos
        );
        // Add warehouse as final destination (return trip)
        waypoints.push(warehouseLocation);

        const result = await fetchRoute(waypoints);
        if (result) {
          const reroutedNames = rerouted.map(s => s.id).filter(Boolean) as string[];
          const hazardReasons = [...hazardMap.values()].map(h => h.label);
          routes[v.id] = {
            vehicleId: v.id,
            geometry: result.geometry,
            steps: result.steps,
            totalDistance: result.totalDistance,
            totalDuration: result.totalDuration,
            reroutedStops: reroutedNames.length > 0 ? reroutedNames : undefined,
            rerouteReason: hazardReasons.length > 0
              ? `Avoiding: ${[...new Set(hazardReasons)].join(", ")}`
              : undefined,
            returnsToWarehouse: true,
          };
        }
      });
      await Promise.all(promises);
      if (Object.keys(routes).length > 0) {
        setInternalRoadRoutes(routes);
        onRoutesLoaded?.(routes);
      }
    };
    loadRoutes();
  }, [onRoutesLoaded]);

  // Merge dynamic delivered status
  const getStopStatus = (stop: typeof deliveryStops[0]) => {
    if (deliveredStopIds.has(stop.id)) return "delivered";
    return "pending";
  };

  const filteredStops = selected
    ? deliveryStops.filter((s) => s.assignedVehicle === selected)
    : deliveryStops;

  const filteredVehicles = selected
    ? vehicles.filter((v) => v.id === selected)
    : vehicles;

  const [compassAngle, setCompassAngle] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const compassRef = useRef<HTMLDivElement>(null);

  const handleCompassInteraction = (e: React.MouseEvent | React.TouchEvent) => {
    if (!compassRef.current) return;
    const rect = compassRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    const angle = Math.atan2(clientX - cx, -(clientY - cy)) * (180 / Math.PI);
    setCompassAngle(angle);
  };

  useEffect(() => {
    if (!isDragging) return;
    const onMove = (e: MouseEvent | TouchEvent) => {
      if (!compassRef.current) return;
      const rect = compassRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const clientX = "touches" in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
      const clientY = "touches" in e ? e.touches[0].clientY : (e as MouseEvent).clientY;
      const angle = Math.atan2(clientX - cx, -(clientY - cy)) * (180 / Math.PI);
      setCompassAngle(angle);
    };
    const onUp = () => setIsDragging(false);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onMove);
    window.addEventListener("touchend", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onUp);
    };
  }, [isDragging]);

  // Compute tilt: more rotation = more tilt (max 45deg tilt at 180deg rotation)
  const tiltAngle = Math.min(Math.abs(compassAngle) / 180 * 45, 45);

  return (
    <div className={`rounded-xl overflow-hidden border border-border relative ${className}`}>
      {/* Compass */}
      <div
        ref={compassRef}
        onMouseDown={(e) => { setIsDragging(true); handleCompassInteraction(e); }}
        onTouchStart={(e) => { setIsDragging(true); handleCompassInteraction(e); }}
        className="absolute top-3 right-3 z-[1000] cursor-grab active:cursor-grabbing select-none"
        style={{ width: 56, height: 56 }}
      >
        <div
          className="w-full h-full rounded-full border-2 border-white shadow-lg flex items-center justify-center"
          style={{
            background: "radial-gradient(circle at 30% 30%, #1e293b, #0f172a)",
            transform: `rotate(${compassAngle}deg)`,
            transition: isDragging ? "none" : "transform 0.3s ease-out",
          }}
        >
          {/* N pointer (red) */}
          <div className="absolute" style={{ top: 4, left: "50%", transform: "translateX(-50%)" }}>
            <div style={{
              width: 0, height: 0,
              borderLeft: "6px solid transparent",
              borderRight: "6px solid transparent",
              borderBottom: "16px solid #ef4444",
            }} />
          </div>
          {/* S pointer (white) */}
          <div className="absolute" style={{ bottom: 4, left: "50%", transform: "translateX(-50%)" }}>
            <div style={{
              width: 0, height: 0,
              borderLeft: "6px solid transparent",
              borderRight: "6px solid transparent",
              borderTop: "16px solid #e2e8f0",
            }} />
          </div>
          {/* Center dot */}
          <div className="w-2.5 h-2.5 rounded-full bg-white/90 z-10 shadow-sm" />
          {/* Cardinal labels */}
          <span className="absolute text-[8px] font-bold text-red-400" style={{ top: 20, left: "50%", transform: "translateX(-50%)" }}>N</span>
          <span className="absolute text-[8px] font-bold text-slate-400" style={{ bottom: 20, left: "50%", transform: "translateX(-50%)" }}>S</span>
          <span className="absolute text-[8px] font-bold text-slate-400" style={{ left: 6, top: "50%", transform: "translateY(-50%)" }}>W</span>
          <span className="absolute text-[8px] font-bold text-slate-400" style={{ right: 6, top: "50%", transform: "translateY(-50%)" }}>E</span>
        </div>
        {/* Reset on double-click */}
        <div
          className="absolute inset-0"
          onDoubleClick={() => setCompassAngle(0)}
        />
      </div>

      {/* Reset to North button */}
      <button
        onClick={() => setCompassAngle(0)}
        className="absolute top-[68px] right-3 z-[1000] w-8 h-8 rounded-full bg-card border border-border shadow-md flex items-center justify-center hover:bg-muted transition-colors"
        title="Reset to North"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-foreground">
          <path d="M3 12a9 9 0 1 1 9 9" /><polyline points="3 21 3 12 12 12" />
        </svg>
      </button>

      {selected && (() => {
        const phase = vehiclePhasesLocal[selected] || "delivering";
        if (phase === "idle") return null;

        let steps: RouteStep[] = [];
        let stepIdx = 0;
        let phaseLabel = "";

        if (phase === "returning" && returnStepsMap[selected] && returnStepsMap[selected].length > 0) {
          steps = returnStepsMap[selected];
          stepIdx = returnCurrentSteps[selected] ?? 0;
          phaseLabel = "🔙 Returning";
        } else if (phase === "delivering" && roadRoutes[selected] && roadRoutes[selected].steps.length > 0) {
          steps = roadRoutes[selected].steps;
          stepIdx = currentSteps[selected] ?? 0;
          phaseLabel = "🚚 Delivering";
        }

        if (steps.length === 0) return null;
        const currentStep = steps[stepIdx];
        const nextStep = steps[stepIdx + 1];
        if (!currentStep) return null;

        return (
          <div className="absolute top-[100px] right-3 z-[1000] w-56 bg-card/95 backdrop-blur-sm border border-border rounded-lg shadow-lg">
            <div className="px-2.5 py-1.5 border-b border-border bg-muted/50 rounded-t-lg flex items-center justify-between">
              <p className="text-[10px] font-semibold text-foreground">
                🧭 {selected}
              </p>
              <span className="text-[9px] text-muted-foreground">
                {phaseLabel} · {stepIdx + 1}/{steps.length}
              </span>
            </div>
            {/* Current step */}
            <div className="p-2.5">
              <div className="flex items-center gap-2">
                <span className="text-2xl flex-shrink-0">{maneuverNavIcon(currentStep.maneuver.type, currentStep.maneuver.modifier)}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-foreground leading-tight">{currentStep.instruction}</p>
                  <p className="text-lg font-bold text-primary mt-0.5">{currentStep.distance}</p>
                </div>
              </div>
            </div>
            {/* Next step preview */}
            {nextStep && (
              <div className="px-2.5 pb-2 pt-0">
                <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground bg-muted/50 rounded px-2 py-1">
                  <span className="flex-shrink-0">Then {maneuverNavIcon(nextStep.maneuver.type, nextStep.maneuver.modifier)}</span>
                  <span className="truncate">{nextStep.instruction}</span>
                  <span className="flex-shrink-0 font-medium">{nextStep.distance}</span>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      <div
        style={{
          width: "100%",
          height: "100%",
          perspective: "1200px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            transform: `rotateX(${tiltAngle}deg) rotate(${-compassAngle}deg)`,
            transformOrigin: "center center",
            transition: isDragging ? "none" : "transform 0.3s ease-out",
            // Scale up slightly to hide edges when rotated
            scale: `${1 + tiltAngle / 100 + Math.abs(compassAngle) / 500}`,
          }}
        >
          <MapContainer
            center={[13.0827, 80.2707]}
            zoom={12}
            style={{ height: "100%", width: "100%", minHeight: "400px" }}
            zoomControl={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://carto.com/">CARTO</a>'
              url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
            />

            <Marker position={warehouseLocation} icon={warehouseIcon}>
              <Popup>
                <strong>Chennai Distribution Center</strong><br />
                Anna Salai Main Warehouse
              </Popup>
            </Marker>

            {filteredVehicles.map((v) => {
              const roadRoute = roadRoutes[v.id];
              const route = roadRoute
                ? roadRoute.geometry
                : useAlternateRoutes && v.alternateRoute
                  ? v.alternateRoute
                  : v.route;
              return (
                <Polyline
                  key={v.id + (roadRoute ? "-road" : "-line")}
                  positions={route}
                  pathOptions={{
                    color: selected === v.id ? "#0ea5e9" : routeColors[vehicles.indexOf(v) % routeColors.length],
                    weight: selected === v.id ? 5 : 3,
                    opacity: selected && selected !== v.id ? 0.2 : 0.85,
                    dashArray: v.status === "idle" ? "8 8" : undefined,
                  }}
                />
              );
            })}

            {congestionZones.map((zone, i) => (
              <Circle
                key={i}
                center={zone.center}
                radius={zone.radius}
                pathOptions={{
                  color: congestionColors[zone.severity].color,
                  fillColor: congestionColors[zone.severity].color,
                  fillOpacity: congestionColors[zone.severity].fillOpacity,
                  weight: 2,
                }}
              >
                <Popup>{zone.label} — {zone.severity} severity</Popup>
              </Circle>
            ))}

            {/* Hazard zones — accidents, rain, construction, flood */}
            {hazardZones.map((hz) => {
              const hc = hazardColors[hz.type] || hazardColors.accident;
              return (
                <React.Fragment key={hz.id}>
                  <Circle
                    center={hz.center}
                    radius={hz.radius}
                    pathOptions={{
                      color: hc.color,
                      fillColor: hc.fillColor,
                      fillOpacity: hc.fillOpacity,
                      weight: 2,
                      dashArray: "6 4",
                    }}
                  >
                    <Popup>
                      <div style={{ minWidth: 180 }}>
                        <strong>{hz.label}</strong><br />
                        <span style={{ color: "#64748b" }}>{hz.description}</span><br />
                        <span style={{ color: "#64748b" }}>Affected: {hz.affectedVehicles.join(", ")}</span><br />
                        <span style={{ color: hc.color, fontWeight: 600 }}>Severity: {hz.severity.toUpperCase()}</span>
                      </div>
                    </Popup>
                  </Circle>
                  <Marker position={hz.center} icon={hazardIcon(hz.type)}>
                    <Popup>
                      <strong>{hz.label}</strong><br />
                      {hz.description}
                    </Popup>
                  </Marker>
                </React.Fragment>
              );
            })}

            {filteredStops.map((stop) => {
              const status = getStopStatus(stop);
              const vehicleStops = selected
                ? deliveryStops.filter((s) => s.assignedVehicle === selected)
                : deliveryStops;
              const stopIndex = vehicleStops.findIndex((s) => s.id === stop.id);
              return (
                <Marker key={stop.id} position={[stop.lat, stop.lng]} icon={stopIcon(status, selected ? stopIndex : undefined)}>
                  <Popup>
                    <strong>{stop.name}</strong><br />
                    Status: {status}<br />
                    ETA: {status === "delivered" ? "—" : stop.eta}<br />
                    Vehicle: {stop.assignedVehicle}
                  </Popup>
                </Marker>
              );
            })}

            <AnimatedVehicles
              selectedVehicle={selected}
              onSelectVehicle={onSelect}
              roadRoutes={roadRoutes}
              onStopDelivered={onStopDelivered}
              deliveredStopIds={deliveredStopIds}
              onVehiclePhaseChange={onVehiclePhaseChange}
              restartedVehicles={restartedVehicles}
              onCurrentStepChange={handleCurrentStepChange}
              onReturnStepsLoaded={handleReturnStepsLoaded}
              onReturnStepChange={handleReturnStepChange}
              onPhaseChange={handlePhaseChangeLocal}
            />
          </MapContainer>
        </div>
      </div>
    </div>
  );
};

export default FleetMap;
