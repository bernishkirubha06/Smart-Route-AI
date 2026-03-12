import { useState, useCallback, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import { Circle, Truck, Clock, AlertTriangle, MapPin, Navigation, Route, CheckCircle2, ShieldAlert, Play, Power } from "lucide-react";
import FleetMap, { RoadRoute } from "@/components/FleetMap";
import { vehicles, deliveryStops, warehouseLocation, hazardZones } from "@/data/mockData";
import { optimizeStopOrderSync, optimizeStopOrderAsync } from "@/lib/routingService";
import { toast } from "sonner";

const statusColor = {
  active: "text-emerald-500",
  idle: "text-muted-foreground",
  maintenance: "text-destructive",
};


const phaseLabels: Record<string, { label: string; color: string; bgColor: string }> = {
  delivering: { label: "🚚 En Route", color: "text-emerald-700", bgColor: "bg-emerald-100" },
  returning: { label: "🔙 Returning", color: "text-amber-700", bgColor: "bg-amber-100" },
  idle: { label: "⏸ Engine Idle", color: "text-muted-foreground", bgColor: "bg-muted" },
};

interface LiveFleetTabProps {
  selectedVehicle?: string | null;
  onSelectVehicle?: (id: string | null) => void;
  roadRoutes?: Record<string, RoadRoute>;
  onRoutesLoaded?: (routes: Record<string, RoadRoute>) => void;
  deliveredStopIds?: Set<string>;
  onStopDelivered?: (stopId: string) => void;
}

const LiveFleetTab = ({
  selectedVehicle: externalSelected,
  onSelectVehicle: externalOnSelect,
  roadRoutes: externalRoadRoutes,
  onRoutesLoaded: externalOnRoutesLoaded,
  deliveredStopIds: externalDeliveredIds,
  onStopDelivered: externalOnStopDelivered,
}: LiveFleetTabProps) => {
  const [internalSelected, setInternalSelected] = useState<string | null>(null);
  const selectedVehicle = externalSelected !== undefined ? externalSelected : internalSelected;
  const setSelectedVehicle = externalOnSelect || setInternalSelected;

  const [reroutedVehicles, setReroutedVehicles] = useState<Set<string>>(new Set());
  const [internalRoadRoutes, setInternalRoadRoutes] = useState<Record<string, RoadRoute>>({});
  const [routesLoading, setRoutesLoading] = useState(true);
  const [internalDeliveredIds, setInternalDeliveredIds] = useState<Set<string>>(() => {
    return new Set(deliveryStops.filter(s => s.status === "delivered").map(s => s.id));
  });
  const [vehiclePhases, setVehiclePhases] = useState<Record<string, string>>({});
  const [restartedVehicles, setRestartedVehicles] = useState<Set<string>>(new Set());
  const [filteredStops, setFilteredStops] = useState<typeof deliveryStops>([]);
  const [isOptimizing, setIsOptimizing] = useState(false);

  const roadRoutes = externalRoadRoutes || internalRoadRoutes;
  const deliveredStopIds = externalDeliveredIds || internalDeliveredIds;

  const handleRoutesLoaded = useCallback((routes: Record<string, RoadRoute>) => {
    setInternalRoadRoutes(routes);
    setRoutesLoading(false);
    externalOnRoutesLoaded?.(routes);
  }, [externalOnRoutesLoaded]);

  const handleStopDelivered = useCallback((stopId: string) => {
    if (externalOnStopDelivered) {
      externalOnStopDelivered(stopId);
    } else {
      setInternalDeliveredIds(prev => {
        if (prev.has(stopId)) return prev;
        const next = new Set(prev);
        next.add(stopId);
        return next;
      });
    }
    const stop = deliveryStops.find(s => s.id === stopId);
    if (stop && !deliveredStopIds.has(stopId)) {
      toast.success(`✓ Delivered: ${stop.name}`, {
        description: `${stop.assignedVehicle} completed delivery`,
        duration: 3000,
      });
    }
  }, [externalOnStopDelivered, deliveredStopIds]);

  const handleVehiclePhaseChange = useCallback((vehicleId: string, phase: string) => {
    setVehiclePhases(prev => {
      if (prev[vehicleId] === phase) return prev;
      return { ...prev, [vehicleId]: phase };
    });
    if (phase === "idle") {
      toast.info(`⏸ ${vehicleId} — Engine Idle at Warehouse`, {
        description: "All deliveries complete. Vehicle parked.",
        duration: 4000,
      });
    } else if (phase === "returning") {
      toast(`🔙 ${vehicleId} — Returning to Warehouse`, {
        description: "Taking shortest route back.",
        duration: 3000,
      });
    }
  }, []);

  const handleStartEngine = useCallback((vehicleId: string) => {
    setRestartedVehicles(prev => {
      const next = new Set(prev);
      next.add(vehicleId);
      return next;
    });
    setVehiclePhases(prev => ({ ...prev, [vehicleId]: "delivering" }));
    toast.success(`🟢 ${vehicleId} — Engine Started`, {
      description: "Vehicle dispatched for deliveries.",
      duration: 3000,
    });
    // Clear the restart signal after a tick
    setTimeout(() => {
      setRestartedVehicles(prev => {
        const next = new Set(prev);
        next.delete(vehicleId);
        return next;
      });
    }, 500);
  }, []);

  const getStopStatus = (stop: typeof deliveryStops[0]) => {
    if (deliveredStopIds.has(stop.id)) return "delivered";
    return "pending";
  };

  useEffect(() => {
    if (!selectedVehicle) {
      setFilteredStops([]);
      return;
    }
    const stops = deliveryStops.filter((s) => s.assignedVehicle === selectedVehicle);
    const delivered = stops.filter(s => deliveredStopIds.has(s.id));
    const remaining = stops.filter(s => !deliveredStopIds.has(s.id));

    // Fallback sync initially
    const initialOptimized = optimizeStopOrderSync(warehouseLocation, remaining);
    setFilteredStops([...delivered, ...initialOptimized]);

    // Fetch from AI model
    setIsOptimizing(true);
    optimizeStopOrderAsync(warehouseLocation, remaining)
      .then(asyncOptimized => {
        setFilteredStops([...delivered, ...asyncOptimized]);
        setIsOptimizing(false);
      })
      .catch(err => {
        console.warn("API optimization failed", err);
        setIsOptimizing(false);
      });
  }, [selectedVehicle, deliveredStopIds]);

  const selectedRoute = selectedVehicle ? roadRoutes[selectedVehicle] : null;

  const deliveryCount = useMemo(() => {
    const counts: Record<string, { done: number; total: number }> = {};
    vehicles.forEach(v => {
      const stops = deliveryStops.filter(s => s.assignedVehicle === v.id);
      const done = stops.filter(s => deliveredStopIds.has(s.id)).length;
      counts[v.id] = { done, total: stops.length };
    });
    return counts;
  }, [deliveredStopIds]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-4"
    >
      <div className="flex flex-col gap-4">
        {/* Map + Rerouting sidebar */}
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <FleetMap
              className="h-[520px]"
              selectedVehicle={selectedVehicle}
              onSelectVehicle={setSelectedVehicle}
              useAlternateRoutes={false}
              roadRoutes={roadRoutes}
              onRoutesLoaded={handleRoutesLoaded}
              deliveredStopIds={deliveredStopIds}
              onStopDelivered={handleStopDelivered}
              onVehiclePhaseChange={handleVehiclePhaseChange}
              restartedVehicles={restartedVehicles}
            />
            {routesLoading && (
              <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                Loading real road routes from OSRM...
              </div>
            )}
          </div>

          {/* Rerouting & Hazards sidebar */}
          <div className="w-full lg:w-80 space-y-3">
            <div className="bg-card rounded-xl p-4 shadow-card border border-border">
              <h3 className="font-semibold text-sm text-foreground mb-3 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-500" />
                Dynamic Rerouting
              </h3>
              <div className="space-y-2 max-h-[420px] overflow-y-auto">
                {Object.values(roadRoutes).filter(r => r.reroutedStops && r.reroutedStops.length > 0).map((route) => {
                  const reroutedStopNames = route.reroutedStops?.map(id => {
                    const stop = deliveryStops.find(s => s.id === id);
                    return stop?.name || id;
                  }) || [];
                  const isRerouted = reroutedVehicles.has(route.vehicleId);
                  return (
                    <motion.div
                      key={route.vehicleId + "-reroute"}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`p-3 rounded-lg border ${isRerouted ? "bg-emerald-50 border-emerald-300" : "bg-amber-50 border-amber-200"}`}
                    >
                      <p className={`text-xs font-semibold flex items-center gap-1 ${isRerouted ? "text-emerald-800" : "text-amber-800"}`}>
                        <Navigation className="w-3 h-3" />
                        {route.vehicleId} — {isRerouted ? "Rerouted ✓" : "Hazard Detected"}
                      </p>
                      <p className="text-[10px] text-amber-700 mt-1">
                        {route.rerouteReason}
                      </p>
                      <p className="text-[10px] text-amber-600 mt-0.5">
                        Affected stops: {reroutedStopNames.join(", ")}
                      </p>
                      {isRerouted ? (
                        <p className="text-[10px] text-emerald-700 mt-1 font-medium">
                          ✓ Safe stops served first, hazard-zone stops rescheduled
                        </p>
                      ) : (
                        <button
                          onClick={() => {
                            setReroutedVehicles(prev => {
                              const next = new Set(prev);
                              next.add(route.vehicleId);
                              return next;
                            });
                            toast.success(`🔄 ${route.vehicleId} rerouted`, {
                              description: `Avoiding hazard zones, safe stops prioritized`,
                              duration: 4000,
                            });
                          }}
                          className="w-full mt-2 text-xs font-semibold py-1.5 px-3 rounded-lg bg-amber-500 text-white hover:bg-amber-600 transition-all"
                        >
                          Reroute {route.vehicleId}
                        </button>
                      )}
                    </motion.div>
                  );
                })}

                {hazardZones.filter(hz => hz.severity === "high").map((hz) => (
                  <div key={hz.id} className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                    <p className="text-xs font-medium text-destructive">{hz.label}</p>
                    <p className="text-xs text-muted-foreground mt-1">{hz.description}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Affected: {hz.affectedVehicles.join(", ")}</p>
                  </div>
                ))}
                {hazardZones.filter(hz => hz.severity === "medium").map((hz) => (
                  <div key={hz.id} className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                    <p className="text-xs font-medium text-primary">{hz.label}</p>
                    <p className="text-xs text-muted-foreground mt-1">{hz.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Info panels — grid below */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          <div className="bg-card rounded-xl p-4 shadow-card border border-border">
            <h3 className="font-semibold text-sm text-foreground mb-3 flex items-center gap-2">
              <Truck className="w-4 h-4 text-primary" />
              Fleet Status
              {selectedVehicle && (
                <button
                  onClick={() => setSelectedVehicle(null)}
                  className="ml-auto text-xs text-primary hover:underline"
                >
                  Show All
                </button>
              )}
            </h3>
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {vehicles.map((v) => {
                const counts = deliveryCount[v.id] || { done: 0, total: 0 };
                const phase = vehiclePhases[v.id] || "delivering";
                const phaseInfo = phaseLabels[phase] || phaseLabels.delivering;
                const isIdle = phase === "idle";
                const isReturning = phase === "returning";

                return (
                  <div
                    key={v.id}
                    className={`p-3 rounded-lg cursor-pointer transition-all duration-200 ${selectedVehicle === v.id
                      ? "bg-primary/10 border border-primary/30 shadow-sm"
                      : isIdle
                        ? "bg-muted/80 border border-muted-foreground/20"
                        : "bg-muted/50 hover:bg-muted"
                      }`}
                  >
                    <div
                      onClick={() => setSelectedVehicle(selectedVehicle === v.id ? null : v.id)}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <Circle className={`w-2.5 h-2.5 fill-current ${isIdle ? "text-muted-foreground" : isReturning ? "text-amber-500" : "text-emerald-500"
                          }`} />
                        <div>
                          <p className="text-sm font-medium text-foreground">{v.id}</p>
                          <p className="text-xs text-muted-foreground">{v.driver}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-medium text-foreground">{isIdle ? "0" : v.speed} km/h</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-purple-500" />
                          {counts.done}/{counts.total}
                        </p>
                      </div>
                    </div>

                    {/* Phase badge & engine control */}
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${phaseInfo.bgColor} ${phaseInfo.color}`}>
                        {phaseInfo.label}
                      </span>
                      {isIdle && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartEngine(v.id);
                          }}
                          className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 transition-all shadow-sm"
                        >
                          <Play className="w-3 h-3" />
                          Start Engine
                        </button>
                      )}
                      {isReturning && (
                        <span className="flex items-center gap-1 text-[10px] font-medium text-amber-600">
                          <Power className="w-3 h-3" />
                          Auto-off at warehouse
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Navigation moved to map overlay near compass */}

          {/* Selected vehicle stops — full width */}
          {selectedVehicle && filteredStops.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card rounded-xl p-4 shadow-card border border-border"
            >
              <h3 className="font-semibold text-sm text-foreground mb-3 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-amber-500" />
                Stops — {selectedVehicle}
                {isOptimizing && (
                  <span className="ml-2 text-[10px] text-primary flex items-center gap-1 animate-pulse">
                    <div className="w-2 h-2 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                    AI Refining...
                  </span>
                )}
                <span className="ml-auto text-[10px] text-muted-foreground font-normal">
                  {filteredStops.filter(s => deliveredStopIds.has(s.id)).length}/{filteredStops.length} delivered
                </span>
              </h3>
              <div className="space-y-1.5 max-h-[320px] overflow-y-auto">
                {filteredStops.map((stop, idx) => {
                  const status = getStopStatus(stop);
                  const priorityColors = {
                    urgent: "bg-red-100 text-red-700 border-red-200",
                    high: "bg-orange-100 text-orange-700 border-orange-200",
                    normal: "bg-blue-100 text-blue-700 border-blue-200",
                    low: "bg-slate-100 text-slate-600 border-slate-200",
                  };
                  return (
                    <div key={stop.id} className={`flex items-center gap-3 p-3 rounded-lg transition-all duration-500 ${status === "delivered" ? "bg-purple-50 border border-purple-200" : "bg-muted/50 border border-transparent"
                      }`}>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white flex-shrink-0 ${status === "delivered" ? "bg-purple-500 text-[12px]" : "bg-amber-500 text-[10px] font-bold"
                        }`}>
                        {status === "delivered" ? "✓" : idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-semibold text-foreground leading-tight">{stop.name}</p>
                          <span className="text-[9px] text-muted-foreground">· {stop.eta === "—" ? "—" : stop.eta}</span>
                        </div>
                        <p className="text-[9px] text-muted-foreground mt-0.5">{stop.locationType}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className={`text-[9px] px-1.5 py-0.5 rounded border ${priorityColors[stop.priority]}`}>
                          {stop.priority.toUpperCase()}
                        </span>
                        <div className="text-right min-w-[50px]">
                          <p className={`text-[10px] font-semibold ${status === "delivered" ? "text-purple-600" : "text-foreground"
                            }`}>
                            {status === "delivered" ? "Done" : `ETA ${stop.eta}`}
                          </p>
                          <p className={`text-[9px] ${status === "delivered"
                            ? "text-purple-500"
                            : "text-muted-foreground"
                            }`}>
                            {status}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Legend */}
          <div className="bg-card rounded-xl p-4 shadow-card border border-border">
            <h3 className="font-semibold text-sm text-foreground mb-3">Map Legend</h3>
            <div className="space-y-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-purple-500 flex items-center justify-center text-[7px] text-white">✓</div> Delivered</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-amber-500" /> In Transit / Pending</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-primary/60" /> Active Vehicle</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-muted-foreground/60" /> Idle Vehicle (grey)</div>
              <div className="flex items-center gap-2"><div className="w-6 h-0.5 bg-destructive rounded opacity-40" /> Congestion Zone</div>
              <div className="flex items-center gap-2"><span className="text-sm">⚠️</span> Accident Zone</div>
              <div className="flex items-center gap-2"><span className="text-sm">🌧️</span> Rain / Storm Area</div>
              <div className="flex items-center gap-2"><span className="text-sm">🚧</span> Construction Zone</div>
              <div className="flex items-center gap-2"><span className="text-sm">🌊</span> Flood / Waterlogging</div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default LiveFleetTab;
