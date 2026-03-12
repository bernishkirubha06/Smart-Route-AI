import { useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Map, Settings, BarChart3, PlayCircle, User, Brain,
  Menu, X, Route
} from "lucide-react";
import KPICards from "@/components/KPICards";
import LiveFleetTab from "@/components/tabs/LiveFleetTab";
import OptimizationTab from "@/components/tabs/OptimizationTab";
import AnalyticsTab from "@/components/tabs/AnalyticsTab";
import ScenarioSimulatorTab from "@/components/tabs/ScenarioSimulatorTab";
import DriverViewTab from "@/components/tabs/DriverViewTab";
import AIInsightsTab from "@/components/tabs/AIInsightsTab";
import { RoadRoute } from "@/components/FleetMap";
import { deliveryStops } from "@/data/mockData";

const tabs = [
  { id: "fleet", label: "Live Fleet", icon: Map },
  { id: "engine", label: "Optimization", icon: Settings },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "simulator", label: "Simulator", icon: PlayCircle },
  { id: "driver", label: "Driver View", icon: User },
  { id: "insights", label: "AI Insights", icon: Brain },
];

const Index = () => {
  const [activeTab, setActiveTab] = useState("fleet");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);
  const [roadRoutes, setRoadRoutes] = useState<Record<string, RoadRoute>>({});
  const [deliveredStopIds, setDeliveredStopIds] = useState<Set<string>>(() => {
    return new Set(deliveryStops.filter(s => s.status === "delivered").map(s => s.id));
  });

  const handleRoutesLoaded = useCallback((routes: Record<string, RoadRoute>) => {
    setRoadRoutes(routes);
  }, []);

  const handleStopDelivered = useCallback((stopId: string) => {
    setDeliveredStopIds(prev => {
      if (prev.has(stopId)) return prev;
      const next = new Set(prev);
      next.add(stopId);
      return next;
    });
  }, []);

  const renderTab = () => {
    switch (activeTab) {
      case "fleet": return (
        <LiveFleetTab
          selectedVehicle={selectedVehicle}
          onSelectVehicle={setSelectedVehicle}
          roadRoutes={roadRoutes}
          onRoutesLoaded={handleRoutesLoaded}
          deliveredStopIds={deliveredStopIds}
          onStopDelivered={handleStopDelivered}
        />
      );
      case "engine": return <OptimizationTab />;
      case "analytics": return <AnalyticsTab />;
      case "simulator": return <ScenarioSimulatorTab />;
      case "driver": return <DriverViewTab roadRoutes={roadRoutes} selectedVehicle={selectedVehicle} onSelectVehicle={setSelectedVehicle} deliveredStopIds={deliveredStopIds} />;
      case "insights": return <AIInsightsTab />;
      default: return <LiveFleetTab selectedVehicle={selectedVehicle} onSelectVehicle={setSelectedVehicle} roadRoutes={roadRoutes} onRoutesLoaded={handleRoutesLoaded} deliveredStopIds={deliveredStopIds} onStopDelivered={handleStopDelivered} />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside
        className={`${sidebarOpen ? "w-56" : "w-16"
          } bg-card border-r border-border flex flex-col transition-all duration-300 shrink-0`}
      >
        <div className="h-16 flex items-center gap-3 px-4 border-b border-border">
          <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center shrink-0 overflow-hidden">
            <img src="/logo.png" alt="Logo" className="w-full h-full object-cover" />
          </div>
          {sidebarOpen && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="overflow-hidden">
              <h1 className="text-sm font-bold text-foreground leading-tight">SmartRoute</h1>
              <p className="text-[10px] text-primary font-semibold">AI</p>
            </motion.div>
          )}
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200 ${isActive
                    ? "gradient-primary text-primary-foreground shadow-glow"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
              >
                <tab.icon className="w-4 h-4 shrink-0" />
                {sidebarOpen && <span className="font-medium">{tab.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            {sidebarOpen && <span className="text-xs">Collapse</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="h-16 bg-card border-b border-border flex items-center justify-between px-6 sticky top-0 z-10">
          <div>
            <h2 className="text-lg font-bold text-foreground">
              {tabs.find(t => t.id === activeTab)?.label}
              {selectedVehicle && activeTab === "fleet" && (
                <span className="ml-2 text-sm font-medium text-primary">— {selectedVehicle}</span>
              )}
            </h2>
            <p className="text-xs text-muted-foreground">Real-time fleet management & route optimization</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse-soft" />
              <span className="text-muted-foreground">System Online</span>
            </div>
            <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center text-primary-foreground text-xs font-bold">
              SR
            </div>
          </div>
        </header>

        <div className="p-6 space-y-6">
          {activeTab === "fleet" && (
            <KPICards
              selectedVehicle={selectedVehicle}
              roadRoutes={roadRoutes}
              deliveredStopIds={deliveredStopIds}
            />
          )}
          {renderTab()}
        </div>
      </main>
    </div>
  );
};

export default Index;
