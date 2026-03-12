import { useMemo } from "react";
import { motion } from "framer-motion";
import { Route, Fuel, Gauge, Leaf, Truck, Clock } from "lucide-react";
import { vehicles, deliveryStops } from "@/data/mockData";
import { RoadRoute } from "@/components/FleetMap";

interface KPI {
  label: string;
  value: string;
  change: string;
  positive: boolean;
  icon: React.ElementType;
}

interface KPICardsProps {
  selectedVehicle?: string | null;
  roadRoutes?: Record<string, RoadRoute>;
  deliveredStopIds?: Set<string>;
}

const totalKpis: KPI[] = [
  { label: "Total Distance", value: "2,008 km", change: "-18%", positive: true, icon: Route },
  { label: "Avg Route Distance", value: "39.6 km", change: "-12%", positive: true, icon: Gauge },
  { label: "Fuel Consumption", value: "1,294 L", change: "-22%", positive: true, icon: Fuel },
  { label: "CO₂ Reduction", value: "30%", change: "+8%", positive: true, icon: Leaf },
  { label: "Fleet Utilization", value: "87%", change: "+5%", positive: true, icon: Truck },
  { label: "On-Time Delivery", value: "96%", change: "+4%", positive: true, icon: Clock },
];

const KPICards = ({ selectedVehicle, roadRoutes = {}, deliveredStopIds = new Set() }: KPICardsProps) => {
  const kpis = useMemo(() => {
    if (!selectedVehicle) return totalKpis;

    const v = vehicles.find((veh) => veh.id === selectedVehicle);
    if (!v) return totalKpis;

    const stops = deliveryStops.filter((s) => s.assignedVehicle === selectedVehicle);
    const delivered = stops.filter((s) => deliveredStopIds.has(s.id) || s.status === "delivered").length;
    const total = stops.length;
    const onTime = total > 0 ? Math.round((delivered / total) * 100) : 0;

    const roadRoute = roadRoutes[selectedVehicle];
    const distance = roadRoute ? roadRoute.totalDistance : `${(v.route.length * 2.1).toFixed(1)} km`;
    const duration = roadRoute ? roadRoute.totalDuration : "—";

    // Estimate fuel based on distance
    const distNum = roadRoute
      ? parseFloat(roadRoute.totalDistance.replace(/[^\d.]/g, ""))
      : v.route.length * 2.1;
    const fuelUsed = (distNum * 0.12).toFixed(1);

    return [
      { label: "Route Distance", value: distance, change: duration, positive: true, icon: Route },
      { label: "Speed", value: `${v.speed} km/h`, change: v.status === "active" ? "Moving" : "Idle", positive: v.status === "active", icon: Gauge },
      { label: "Fuel Level", value: `${v.fuel}%`, change: `~${fuelUsed} L used`, positive: v.fuel > 30, icon: Fuel },
      { label: "Deliveries", value: `${delivered}/${total}`, change: `${total - delivered} remaining`, positive: delivered === total, icon: Truck },
      { label: "Driver", value: v.driver.split(" ")[0], change: v.id, positive: true, icon: Clock },
      { label: "On-Time Rate", value: `${onTime}%`, change: delivered > 0 ? `${delivered} done` : "Starting", positive: onTime >= 80, icon: Leaf },
    ] as KPI[];
  }, [selectedVehicle, roadRoutes, deliveredStopIds]);

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {kpis.map((kpi, i) => (
        <motion.div
          key={kpi.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.08, duration: 0.4 }}
          className="kpi-card"
        >
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <kpi.icon className="w-4 h-4 text-primary-foreground" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground">{kpi.value}</p>
          <p className="text-xs text-muted-foreground mt-1">{kpi.label}</p>
          <span className={`text-xs font-semibold mt-2 inline-block ${kpi.positive ? "text-emerald-500" : "text-destructive"}`}>
            {kpi.change}
          </span>
        </motion.div>
      ))}
    </div>
  );
};

export default KPICards;
