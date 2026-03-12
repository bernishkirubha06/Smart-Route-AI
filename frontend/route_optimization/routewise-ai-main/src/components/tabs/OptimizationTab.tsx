import { useState } from "react";
import { motion } from "framer-motion";
import { Zap, Activity, Settings, Clock } from "lucide-react";
import { Slider } from "@/components/ui/slider";

const OptimizationTab = () => {
  const [fuelPriority, setFuelPriority] = useState([60]);
  const [timePriority, setTimePriority] = useState([75]);
  const [distancePriority, setDistancePriority] = useState([50]);

  const costComponents = [
    { name: "Distance", value: "34%", weight: distancePriority[0] },
    { name: "Fuel Consumption", value: "28%", weight: fuelPriority[0] },
    { name: "Delivery Time", value: "24%", weight: timePriority[0] },
    { name: "Fleet Utilization", value: "14%", weight: 70 },
  ];

  const parameters = [
    { label: "Distance Matrix Size", value: "48 × 48" },
    { label: "Number of Vehicles", value: "5 Active" },
    { label: "Active Constraints", value: "12" },
    { label: "Solver Type", value: "Hybrid VRP" },
    { label: "Last Optimization", value: "2 min ago" },
    { label: "Computation Time", value: "1.4s" },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Engine Status */}
      <div className="bg-card rounded-xl p-6 shadow-card border border-border">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
              <Zap className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">Optimization Engine</h2>
              <p className="text-sm text-muted-foreground">Hybrid Vehicle Routing Optimization</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse-soft" />
            <span className="text-sm font-semibold text-emerald-600">ACTIVE</span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {parameters.map((p) => (
            <div key={p.label} className="p-3 rounded-lg bg-muted/50">
              <p className="text-xs text-muted-foreground">{p.label}</p>
              <p className="text-sm font-semibold text-foreground mt-1">{p.value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cost Function */}
        <div className="bg-card rounded-xl p-6 shadow-card border border-border">
          <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" />
            Cost Function Components
          </h3>
          <div className="space-y-4">
            {costComponents.map((c) => (
              <div key={c.name}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-foreground">{c.name}</span>
                  <span className="font-semibold text-foreground">{c.value}</span>
                </div>
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${c.weight}%` }}
                    transition={{ duration: 1, delay: 0.2 }}
                    className="h-full rounded-full gradient-primary"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Priority Sliders */}
        <div className="bg-card rounded-xl p-6 shadow-card border border-border">
          <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <Settings className="w-4 h-4 text-secondary" />
            Priority Weights
          </h3>
          <div className="space-y-8">
            <div>
              <div className="flex justify-between mb-2">
                <label className="text-sm text-foreground">Fuel Priority</label>
                <span className="text-sm font-semibold text-primary">{fuelPriority[0]}%</span>
              </div>
              <Slider value={fuelPriority} onValueChange={setFuelPriority} max={100} step={1} className="[&_[role=slider]]:gradient-primary" />
            </div>
            <div>
              <div className="flex justify-between mb-2">
                <label className="text-sm text-foreground">Time Priority</label>
                <span className="text-sm font-semibold text-primary">{timePriority[0]}%</span>
              </div>
              <Slider value={timePriority} onValueChange={setTimePriority} max={100} step={1} />
            </div>
            <div>
              <div className="flex justify-between mb-2">
                <label className="text-sm text-foreground">Distance Priority</label>
                <span className="text-sm font-semibold text-primary">{distancePriority[0]}%</span>
              </div>
              <Slider value={distancePriority} onValueChange={setDistancePriority} max={100} step={1} />
            </div>
          </div>

          <div className="mt-6 p-4 rounded-lg bg-muted/50 flex items-center gap-3">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Next optimization cycle</p>
              <p className="text-sm font-semibold text-foreground">In 28 seconds</p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default OptimizationTab;
