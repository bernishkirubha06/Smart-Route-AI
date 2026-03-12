import { useState } from "react";
import { motion } from "framer-motion";
import { Navigation, MapPin, Clock, Fuel, CheckCircle, Circle, AlertTriangle, ArrowRight } from "lucide-react";
import FleetMap, { RoadRoute } from "@/components/FleetMap";
import { vehicles, deliveryStops } from "@/data/mockData";

interface DriverViewTabProps {
  roadRoutes?: Record<string, RoadRoute>;
  selectedVehicle?: string | null;
  onSelectVehicle?: (id: string | null) => void;
  deliveredStopIds?: Set<string>;
}

const DriverViewTab = ({
  roadRoutes = {},
  selectedVehicle: externalSelected,
  onSelectVehicle: externalOnSelect,
  deliveredStopIds = new Set(),
}: DriverViewTabProps) => {
  const [internalSelected, setInternalSelected] = useState<string | null>(vehicles[0]?.id || null);
  const selected = externalSelected !== undefined ? externalSelected : internalSelected;
  const setSelected = externalOnSelect || setInternalSelected;

  const activeVehicle = vehicles.find(v => v.id === selected) || vehicles[0];
  const route = selected ? roadRoutes[selected] : null;
  const steps = route?.steps || [];

  // Get delivery counts for active vehicle
  const vehicleStops = deliveryStops.filter(s => s.assignedVehicle === activeVehicle.id);
  const deliveredCount = vehicleStops.filter(s => deliveredStopIds.has(s.id)).length;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      <div className="flex flex-col lg:flex-row gap-4 h-full">
        {/* Dispatcher Control - Left */}
        <div className="w-full lg:w-80 space-y-4">
          <div className="bg-card rounded-xl p-5 shadow-card border border-border">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <Navigation className="w-4 h-4 text-primary" />
              Dispatcher Control
            </h3>

            <div className="p-4 rounded-xl gradient-primary mb-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-primary-foreground font-bold">{activeVehicle.id}</p>
                  <p className="text-primary-foreground/80 text-sm">{activeVehicle.driver}</p>
                </div>
                <span className="text-xs bg-primary-foreground/20 text-primary-foreground px-2 py-1 rounded-full">
                  {activeVehicle.status === "active" ? "Active" : "Idle"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3 mt-4">
                <div>
                  <p className="text-primary-foreground/60 text-xs">Speed</p>
                  <p className="text-primary-foreground font-semibold">{activeVehicle.speed} km/h</p>
                </div>
                <div>
                  <p className="text-primary-foreground/60 text-xs">ETA</p>
                  <p className="text-primary-foreground font-semibold">{activeVehicle.eta}</p>
                </div>
                <div>
                  <p className="text-primary-foreground/60 text-xs">Fuel</p>
                  <p className="text-primary-foreground font-semibold">{activeVehicle.fuel}%</p>
                </div>
              </div>
            </div>

            <div className="mb-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Deliveries</span>
                <span className="font-semibold text-foreground">{deliveredCount}/{vehicleStops.length}</span>
              </div>
              <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full gradient-primary transition-all"
                  style={{ width: `${vehicleStops.length > 0 ? (deliveredCount / vehicleStops.length) * 100 : 0}%` }}
                />
              </div>
            </div>

            {route && (
              <div className="p-3 rounded-lg bg-muted/50 border border-border mb-4">
                <p className="text-xs text-muted-foreground">Route Info</p>
                <p className="text-sm font-semibold text-foreground">{route.totalDistance} · {route.totalDuration}</p>
              </div>
            )}
          </div>

          <div className="bg-card rounded-xl p-5 shadow-card border border-border">
            <h3 className="font-semibold text-sm text-foreground mb-3">Select Vehicle</h3>
            <div className="space-y-1 max-h-[300px] overflow-y-auto">
              {vehicles.map((v) => (
                <div
                  key={v.id}
                  onClick={() => setSelected(v.id)}
                  className={`flex items-center justify-between py-2.5 px-3 rounded-lg cursor-pointer transition-all ${
                    selected === v.id
                      ? "bg-primary/10 border border-primary/30"
                      : "hover:bg-muted/50"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Circle className={`w-2.5 h-2.5 fill-current ${
                      v.status === "active" ? "text-emerald-500" : "text-muted-foreground"
                    }`} />
                    <div>
                      <span className="text-sm font-medium text-foreground">{v.id}</span>
                      <p className="text-[10px] text-muted-foreground">{v.driver}</p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">{v.eta}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Driver Navigation - Right */}
        <div className="flex-1 space-y-4">
          <FleetMap
            className="h-[300px]"
            highlightVehicle={selected || undefined}
            selectedVehicle={selected}
            onSelectVehicle={setSelected}
            roadRoutes={roadRoutes}
            deliveredStopIds={deliveredStopIds}
          />

          <div className="bg-card rounded-xl p-5 shadow-card border border-border">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary" />
              Turn-by-Turn Navigation — {selected || "No vehicle"}
            </h3>
            {steps.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Navigation className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">
                  {selected ? "No route loaded yet. Start the engine on the Live Fleet tab." : "Select a vehicle to view navigation."}
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {steps.map((step, i) => (
                  <div
                    key={i}
                    className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                      i === 0
                        ? "bg-primary/5 border border-primary/20"
                        : "bg-muted/50"
                    }`}
                  >
                    {i === 0 ? (
                      <ArrowRight className="w-5 h-5 text-primary shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-muted-foreground/40 shrink-0" />
                    )}
                    <div className="flex-1">
                      <p className="text-sm text-foreground font-medium">
                        {step.instruction}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs text-muted-foreground">{step.distance}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {step.duration}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default DriverViewTab;
