import { motion } from "framer-motion";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, AreaChart, Area } from "recharts";
import { analyticsData } from "@/data/mockData";
import { TrendingUp, TrendingDown, Fuel, Leaf, Clock, RefreshCw } from "lucide-react";

const chartColors = {
  primary: "#0ea5e9",
  secondary: "#a78bfa",
  emerald: "#22c55e",
  amber: "#f59e0b",
};

const AnalyticsTab = () => {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Fuel Saved", value: "34%", icon: Fuel, trend: "+6%", up: true },
          { label: "CO₂ Reduced", value: "30%", icon: Leaf, trend: "+3%", up: true },
          { label: "On-Time Rate", value: "96%", icon: Clock, trend: "+4%", up: true },
          { label: "Reroutes", value: "29", icon: RefreshCw, trend: "-17%", up: true },
        ].map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="kpi-card"
          >
            <div className="flex items-center justify-between mb-2">
              <card.icon className="w-5 h-5 text-primary" />
              <span className="text-xs font-semibold text-emerald-500 flex items-center gap-0.5">
                {card.up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {card.trend}
              </span>
            </div>
            <p className="text-2xl font-bold text-foreground">{card.value}</p>
            <p className="text-xs text-muted-foreground">{card.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Distance Before vs After */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-xl p-6 shadow-card border border-border">
          <h3 className="font-semibold text-foreground mb-4">Distance: Before vs After Optimization</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={analyticsData.distanceVsTime}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 20% 90%)" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="hsl(220 10% 46%)" />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(220 10% 46%)" />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(220 20% 90%)", fontSize: 12 }} />
              <Legend />
              <Bar dataKey="before" name="Before" fill={chartColors.secondary} radius={[4, 4, 0, 0]} />
              <Bar dataKey="after" name="After" fill={chartColors.primary} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Fuel Saved */}
        <div className="bg-card rounded-xl p-6 shadow-card border border-border">
          <h3 className="font-semibold text-foreground mb-4">Fuel Saved (%)</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={analyticsData.fuelSaved}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 20% 90%)" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="hsl(220 10% 46%)" />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(220 10% 46%)" />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(220 20% 90%)", fontSize: 12 }} />
              <Area type="monotone" dataKey="saved" stroke={chartColors.primary} fill={chartColors.primary} fillOpacity={0.15} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* CO2 + On-Time + Reroutes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-card rounded-xl p-6 shadow-card border border-border">
          <h3 className="font-semibold text-foreground mb-4">CO₂ Emissions Reduction (%)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={analyticsData.co2Reduction}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 20% 90%)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(220 10% 46%)" />
              <YAxis tick={{ fontSize: 11 }} stroke="hsl(220 10% 46%)" />
              <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              <Line type="monotone" dataKey="reduction" stroke={chartColors.emerald} strokeWidth={2} dot={{ fill: chartColors.emerald, r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card rounded-xl p-6 shadow-card border border-border">
          <h3 className="font-semibold text-foreground mb-4">On-Time Delivery Rate (%)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={analyticsData.onTimeRate}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 20% 90%)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(220 10% 46%)" />
              <YAxis domain={[75, 100]} tick={{ fontSize: 11 }} stroke="hsl(220 10% 46%)" />
              <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              <Line type="monotone" dataKey="rate" stroke={chartColors.primary} strokeWidth={2} dot={{ fill: chartColors.primary, r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card rounded-xl p-6 shadow-card border border-border">
          <h3 className="font-semibold text-foreground mb-4">Route Reroutes</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={analyticsData.reroutes}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 20% 90%)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(220 10% 46%)" />
              <YAxis tick={{ fontSize: 11 }} stroke="hsl(220 10% 46%)" />
              <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              <Bar dataKey="count" fill={chartColors.amber} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
};

export default AnalyticsTab;
