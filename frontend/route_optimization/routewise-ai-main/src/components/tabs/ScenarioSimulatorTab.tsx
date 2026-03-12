import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Truck, CloudRain, Construction, Loader2, CheckCircle } from "lucide-react";
import FleetMap from "@/components/FleetMap";

interface Scenario {
  id: string;
  label: string;
  icon: React.ElementType;
  description: string;
  impact: { eta: string; fuel: string; reroutes: string; utilization: string };
}

const scenarios: Scenario[] = [
  {
    id: "accident",
    label: "Traffic Accident",
    icon: AlertTriangle,
    description: "Major accident on GST Road blocking 2 lanes. TN-004 and TN-001 affected.",
    impact: { eta: "+12 min avg", fuel: "+8%", reroutes: "3", utilization: "82%" },
  },
  {
    id: "emergency",
    label: "Emergency Delivery",
    icon: Truck,
    description: "Priority delivery added to T. Nagar. Nearest vehicle TN-001 reassigned.",
    impact: { eta: "+5 min avg", fuel: "+3%", reroutes: "1", utilization: "91%" },
  },
  {
    id: "breakdown",
    label: "Vehicle Breakdown",
    icon: Construction,
    description: "TN-002 engine failure near Egmore. Redistributing deliveries to TN-005.",
    impact: { eta: "+18 min avg", fuel: "+12%", reroutes: "4", utilization: "76%" },
  },
  {
    id: "weather",
    label: "Heavy Rain",
    icon: CloudRain,
    description: "Severe weather warning across Chennai. Speed limits reduced 20% on all routes.",
    impact: { eta: "+15 min avg", fuel: "+6%", reroutes: "5", utilization: "84%" },
  },
];

const ScenarioSimulatorTab = () => {
  const [activeScenario, setActiveScenario] = useState<Scenario | null>(null);
  const [optimizing, setOptimizing] = useState(false);
  const [optimized, setOptimized] = useState(false);
  const [useAlt, setUseAlt] = useState(false);

  const handleScenario = (scenario: Scenario) => {
    setActiveScenario(scenario);
    setOptimizing(true);
    setOptimized(false);
    setUseAlt(false);
    setTimeout(() => {
      setOptimizing(false);
      setOptimized(true);
      setUseAlt(true);
    }, 2500);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {scenarios.map((s) => (
          <button
            key={s.id}
            onClick={() => handleScenario(s)}
            className="kpi-card text-left cursor-pointer hover:shadow-glow transition-all duration-300 group"
          >
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <s.icon className="w-5 h-5 text-primary-foreground" />
            </div>
            <p className="text-sm font-semibold text-foreground">{s.label}</p>
            <p className="text-xs text-muted-foreground mt-1">Click to simulate</p>
          </button>
        ))}
      </div>

      <AnimatePresence>
        {optimizing && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-primary/10 border border-primary/30 rounded-xl p-4 flex items-center gap-3"
          >
            <Loader2 className="w-5 h-5 text-primary animate-spin" />
            <div>
              <p className="text-sm font-semibold text-primary">Re-optimizing routes...</p>
              <p className="text-xs text-muted-foreground">Recalculating optimal paths for all affected vehicles</p>
            </div>
          </motion.div>
        )}
        {optimized && activeScenario && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3"
          >
            <CheckCircle className="w-5 h-5 text-emerald-600" />
            <div>
              <p className="text-sm font-semibold text-emerald-700">Routes re-optimized successfully</p>
              <p className="text-xs text-emerald-600">{activeScenario.description}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1">
          <FleetMap className="h-[420px]" useAlternateRoutes={useAlt} />
        </div>

        {activeScenario && optimized && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="w-full lg:w-72"
          >
            <div className="bg-card rounded-xl p-5 shadow-card border border-border space-y-4">
              <h3 className="font-semibold text-foreground">Impact Analysis</h3>
              <p className="text-xs text-muted-foreground">{activeScenario.description}</p>
              {[
                { label: "ETA Change", value: activeScenario.impact.eta },
                { label: "Fuel Impact", value: activeScenario.impact.fuel },
                { label: "Reroutes Required", value: activeScenario.impact.reroutes },
                { label: "Fleet Utilization", value: activeScenario.impact.utilization },
              ].map((item) => (
                <div key={item.label} className="flex justify-between p-3 rounded-lg bg-muted/50">
                  <span className="text-xs text-muted-foreground">{item.label}</span>
                  <span className="text-xs font-semibold text-foreground">{item.value}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

export default ScenarioSimulatorTab;
