import { motion } from "framer-motion";
import { Brain, AlertTriangle, MapPin, Zap, CloudRain, TrendingUp, Shield } from "lucide-react";
import { aiInsights } from "@/data/mockData";

const typeConfig = {
  congestion: { icon: MapPin, color: "text-destructive", bg: "bg-destructive/10" },
  delay: { icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-50" },
  optimization: { icon: Zap, color: "text-primary", bg: "bg-primary/10" },
  weather: { icon: CloudRain, color: "text-secondary", bg: "bg-accent" },
};

const AIInsightsTab = () => {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Header */}
      <div className="bg-card rounded-xl p-6 shadow-card border border-border">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
            <Brain className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">AI Predictive Insights</h2>
            <p className="text-sm text-muted-foreground">Machine learning powered fleet intelligence</p>
          </div>
        </div>
      </div>

      {/* Insights Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {aiInsights.map((insight, i) => {
          const cfg = typeConfig[insight.type];
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-card rounded-xl p-5 shadow-card border border-border hover:shadow-card-hover transition-shadow"
            >
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-xl ${cfg.bg} flex items-center justify-center shrink-0`}>
                  <cfg.icon className={`w-5 h-5 ${cfg.color}`} />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground text-sm">{insight.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{insight.description}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full gradient-primary"
                        style={{ width: `${insight.confidence}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-primary">{insight.confidence}%</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Confidence Score</p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Performance Suggestions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { icon: TrendingUp, title: "Optimize Morning Routes", desc: "Shifting departure 15 min earlier could reduce avg delivery time by 8%." },
          { icon: Shield, title: "Reduce Idle Time", desc: "V-004 averages 45 min idle between stops. Consider route merging." },
          { icon: Brain, title: "Predictive Maintenance", desc: "TN-002 oil change recommended within 800 km based on usage patterns." },
        ].map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 + i * 0.1 }}
            className="bg-card rounded-xl p-5 shadow-card border border-border"
          >
            <s.icon className="w-5 h-5 text-secondary mb-3" />
            <h3 className="font-semibold text-sm text-foreground">{s.title}</h3>
            <p className="text-xs text-muted-foreground mt-2">{s.desc}</p>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};

export default AIInsightsTab;
