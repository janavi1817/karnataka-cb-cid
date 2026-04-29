import React, { useState, useEffect } from "react";
import { Link } from "wouter";
import { useGetDashboardStats, getGetDashboardStatsQueryKey, useGetRiskDistribution, getGetRiskDistributionQueryKey, useGetRecentInvestigations, getGetRecentInvestigationsQueryKey, useGetTopIocs, getGetTopIocsQueryKey, useGetTopBehaviors, getGetTopBehaviorsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, AreaChart, Area } from "recharts";
import { Activity, AlertTriangle, ShieldAlert, Target, Network, BugPlay, Upload, MapPin, TrendingUp, Zap } from "lucide-react";
import { RiskBadge } from "@/components/ui/risk-badge";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";
import { useAuth } from "@/lib/auth-context";
import { getDashboardStatsFromDataset, getRiskDistributionFromDataset, getRecentInvestigationsFromDataset, getTopIocsFromDataset, getTopBehaviorsFromDataset } from "@/lib/fraud-data";

const RISK_COLORS = { Critical: "#ef4444", High: "#f97316", Medium: "#eab308", Low: "#22c55e" };

// Animated counter hook
function useAnimatedCount(target: number, duration = 1200) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (target === 0) return;
    let start = 0;
    const step = Math.ceil(target / (duration / 16));
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(start);
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration]);
  return count;
}

const WEEKLY_TREND = [
  { day: "Mon", count: 12, prev: 8 }, { day: "Tue", count: 19, prev: 14 }, { day: "Wed", count: 8, prev: 11 },
  { day: "Thu", count: 24, prev: 18 }, { day: "Fri", count: 15, prev: 12 }, { day: "Sat", count: 21, prev: 16 }, { day: "Sun", count: 11, prev: 9 },
];

const THREAT_RADAR = [
  { type: "Banking Trojan", score: 85 }, { type: "SMS Stealer", score: 72 },
  { type: "Credential Theft", score: 65 }, { type: "Crypto Drainer", score: 45 },
  { type: "POS Malware", score: 38 }, { type: "Spyware", score: 55 },
];

const DISTRICT_DATA = [
  { name: "Bengaluru Urban", cases: 47, color: "#ef4444", x: 165, y: 215 },
  { name: "Bengaluru Rural", cases: 14, color: "#f97316", x: 145, y: 200 },
  { name: "Mysuru", cases: 23, color: "#f97316", x: 130, y: 255 },
  { name: "Mangaluru", cases: 18, color: "#eab308", x: 65, y: 270 },
  { name: "Hubli-Dharwad", cases: 15, color: "#f97316", x: 105, y: 145 },
  { name: "Belagavi", cases: 12, color: "#eab308", x: 65, y: 110 },
  { name: "Kalaburagi", cases: 6, color: "#22c55e", x: 230, y: 95 },
  { name: "Ballari", cases: 9, color: "#22c55e", x: 175, y: 130 },
  { name: "Davangere", cases: 11, color: "#eab308", x: 140, y: 165 },
  { name: "Shivamogga", cases: 8, color: "#22c55e", x: 110, y: 190 },
  { name: "Tumakuru", cases: 10, color: "#eab308", x: 150, y: 195 },
  { name: "Raichur", cases: 5, color: "#22c55e", x: 205, y: 120 },
  { name: "Hassan", cases: 7, color: "#22c55e", x: 110, y: 225 },
  { name: "Udupi", cases: 4, color: "#22c55e", x: 70, y: 230 },
  { name: "Chitradurga", cases: 6, color: "#22c55e", x: 150, y: 160 },
];

// Karnataka map — outline with positioned district hotspots
// Using a proper Karnataka state boundary path traced from actual map data

function KarnatakaMap({ districts }: { districts: typeof DISTRICT_DATA }) {
  const [selected, setSelected] = React.useState<string | null>(null);
  const totalCases = districts.reduce((s, d) => s + d.cases, 0);
  const sorted = [...districts].sort((a, b) => b.cases - a.cases);
  const selectedD = districts.find(x => x.name === selected);

  const hotspots: { name: string; top: number; left: number }[] = [
    { name: "Belagavi", top: 14, left: 18 },
    { name: "Hubli-Dharwad", top: 20, left: 28 },
    { name: "Kalaburagi", top: 12, left: 60 },
    { name: "Raichur", top: 20, left: 55 },
    { name: "Ballari", top: 28, left: 52 },
    { name: "Davangere", top: 33, left: 42 },
    { name: "Shivamogga", top: 36, left: 28 },
    { name: "Chitradurga", top: 37, left: 48 },
    { name: "Udupi", top: 42, left: 14 },
    { name: "Tumakuru", top: 45, left: 50 },
    { name: "Hassan", top: 50, left: 32 },
    { name: "Mangaluru", top: 55, left: 14 },
    { name: "Bengaluru Rural", top: 49, left: 57 },
    { name: "Bengaluru Urban", top: 52, left: 64 },
    { name: "Mysuru", top: 60, left: 40 },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <div className="lg:col-span-3 relative rounded-xl overflow-hidden border border-border/50" style={{ minHeight: 420 }}>
        {/* Colored district polygons map */}
        <img src="/karnataka-districts.svg" alt="Karnataka Districts" className="absolute inset-0 w-full h-full object-contain pointer-events-none" style={{ opacity: 0.7 }} />
        {/* Hotspots */}
        <div className="relative w-full" style={{ minHeight: 420 }}>
          {hotspots.map((hs) => {
            const d = districts.find(x => x.name === hs.name);
            if (!d) return null;
            const size = Math.max(20, Math.min(d.cases * 0.9, 50));
            const isSel = selected === d.name;
            const isHot = d.cases > 20;
            const glowColor = d.cases > 30 ? "#ef4444" : d.cases > 15 ? "#f97316" : d.cases > 8 ? "#eab308" : "#22c55e";
            return (
              <div key={d.name} onClick={() => setSelected(isSel ? null : d.name)} className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer z-10" style={{ top: `${hs.top}%`, left: `${hs.left}%` }}>
                {isHot && <div className="absolute rounded-full animate-ping" style={{ width: size + 20, height: size + 20, top: -10, left: -10, backgroundColor: glowColor, opacity: 0.15 }} />}
                <div className="absolute rounded-full" style={{ width: size + 12, height: size + 12, top: -6, left: -6, backgroundColor: glowColor, opacity: isSel ? 0.3 : 0.1, filter: `blur(${isSel ? 4 : 2}px)` }} />
                <div className="rounded-full flex items-center justify-center font-mono font-bold text-white" style={{ width: size, height: size, backgroundColor: glowColor, fontSize: size > 28 ? 12 : 9, boxShadow: `0 0 ${isSel ? 25 : 10}px ${glowColor}60`, border: isSel ? '2px solid white' : `1px solid ${glowColor}80` }}>
                  {d.cases}
                </div>
                {(isSel || d.cases > 12) && (
                  <div className="absolute whitespace-nowrap" style={{ bottom: size + 4, left: '50%', transform: 'translateX(-50%)' }}>
                    <span className="font-mono font-bold px-1.5 py-0.5 rounded text-[9px]" style={{ color: "white", backgroundColor: `${glowColor}30`, border: `1px solid ${glowColor}40`, textShadow: `0 0 8px ${glowColor}` }}>
                      {d.name}
                    </span>
                  </div>
                )}
                {/* Connector line for labeled districts */}
                {isSel && <svg className="absolute pointer-events-none" style={{ top: -30, left: size/2 - 1, width: 2, height: 28 }}><line x1="1" y1="0" x2="1" y2="28" stroke={glowColor} strokeWidth="1" opacity="0.5"/></svg>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Stats panel */}
      <div className="lg:col-span-2 space-y-4">
        {selectedD ? (
          <div className="animate-slide-up p-4 rounded-xl bg-muted/20 border border-border/50 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-5 h-5 rounded-full animate-pulse" style={{ backgroundColor: selectedD.color }} />
              <span className="font-mono text-base font-bold">{selectedD.name}</span>
              <span className="ml-auto text-[10px] font-mono px-2 py-0.5 rounded-full border" style={{ color: selectedD.color, borderColor: selectedD.color + "40" }}>
                {selectedD.cases > 30 ? "CRITICAL" : selectedD.cases > 15 ? "HIGH" : selectedD.cases > 8 ? "MEDIUM" : "LOW"}
              </span>
            </div>
            <div className="flex items-end gap-2">
              <span className="text-4xl font-bold font-mono" style={{ color: selectedD.color }}>{selectedD.cases}</span>
              <span className="text-sm text-muted-foreground mb-1">cases ({((selectedD.cases / totalCases) * 100).toFixed(1)}%)</span>
            </div>
            <div className="w-full h-3 rounded-full bg-muted overflow-hidden">
              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min((selectedD.cases / 50) * 100, 100)}%`, backgroundColor: selectedD.color }} />
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-muted/10 border border-dashed border-border/30 text-center text-sm text-muted-foreground">Click any district on the map</div>
        )}
        <div className="rounded-xl border border-border/50 overflow-hidden">
          <div className="px-3 py-2 bg-muted/20 border-b border-border/50"><span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">District Rankings</span></div>
          <div className="divide-y divide-border/30">
            {sorted.map((d, i) => (
              <button key={d.name} onClick={() => setSelected(d.name)} className={`flex items-center w-full px-3 py-2 text-left transition-all ${selected === d.name ? "bg-muted/30" : "hover:bg-muted/15"}`}>
                <span className="text-[10px] text-muted-foreground w-5 font-mono">{i + 1}</span>
                <div className="w-2.5 h-2.5 rounded-full mr-2" style={{ backgroundColor: d.color }} />
                <span className="text-xs font-mono flex-1 truncate">{d.name}</span>
                <div className="flex items-center gap-2">
                  <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(d.cases / 50) * 100}%`, backgroundColor: d.color }} /></div>
                  <span className="text-xs font-mono font-bold w-6 text-right" style={{ color: d.color }}>{d.cases}</span>
                </div>
              </button>
            ))}
          </div>
          <div className="px-3 py-2 bg-muted/10 border-t border-border/50 flex justify-between text-[10px] font-mono"><span className="text-muted-foreground">State Total</span><span className="font-bold">{totalCases}</span></div>
        </div>
      </div>
    </div>
  );
}

function MLMetrics() {
  const [metrics, setMetrics] = React.useState<any>(null);
  React.useEffect(() => {
    fetch("/api/ml/metrics").then(r => r.ok ? r.json() : null).then(setMetrics).catch(() => null);
  }, []);
  if (!metrics) return (
    <div className="grid grid-cols-2 gap-3">
      {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16" />)}
    </div>
  );
  const items = [
    { label: "Accuracy", value: `${(metrics.accuracy * 100).toFixed(1)}%`, color: "#22c55e" },
    { label: "Precision", value: `${(metrics.precision * 100).toFixed(1)}%`, color: "#3b82f6" },
    { label: "Recall", value: `${(metrics.recall * 100).toFixed(1)}%`, color: "#f97316" },
    { label: "F1 Score", value: metrics.f1_score?.toFixed(3), color: "#a855f7" },
    { label: "CV F1", value: `${metrics.cv_f1_mean?.toFixed(3)} ± ${metrics.cv_f1_std?.toFixed(3)}`, color: "#eab308" },
    { label: "Clusters", value: metrics.fraud_clusters, color: "#ef4444" },
  ];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        {items.map((m) => (
          <div key={m.label} className="p-2 rounded-lg bg-muted/20 border border-border/50 text-center">
            <div className="text-lg font-bold font-mono" style={{ color: m.color }}>{m.value}</div>
            <div className="text-[9px] text-muted-foreground uppercase">{m.label}</div>
          </div>
        ))}
      </div>
      {metrics.confusion_matrix && (
        <div className="text-[10px] font-mono text-muted-foreground">
          Confusion: TP={metrics.confusion_matrix[1]?.[1]} FP={metrics.confusion_matrix[0]?.[1]} FN={metrics.confusion_matrix[1]?.[0]} TN={metrics.confusion_matrix[0]?.[0]}
        </div>
      )}
      <div className="text-[9px] text-muted-foreground">
        Model: RandomForest(200) + GradientBoosting(150) ensemble • {metrics.total_samples} samples • {metrics.fraud_count} fraud ({(metrics.fraud_rate * 100).toFixed(1)}%)
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color, delay }: { icon: any; label: string; value: number; color: string; delay: number }) {
  const animated = useAnimatedCount(value);
  return (
    <Card className={`cyber-card animate-slide-up overflow-hidden relative stagger-${delay + 1}`}>
      <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: color }} />
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">{label}</span>
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: color + "15" }}>
            <Icon className="h-4 w-4" style={{ color }} />
          </div>
        </div>
        <div className="text-3xl font-bold font-mono animate-count" style={{ color }}>{animated}</div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { officer } = useAuth();
  const { data: apiStats, isLoading: isStatsLoading } = useGetDashboardStats({ query: { queryKey: getGetDashboardStatsQueryKey(), retry: false } });
  const { data: apiRiskDist, isLoading: isRiskLoading } = useGetRiskDistribution({ query: { queryKey: getGetRiskDistributionQueryKey(), retry: false } });
  const { data: apiRecent, isLoading: isRecentLoading } = useGetRecentInvestigations({ query: { queryKey: getGetRecentInvestigationsQueryKey(), retry: false } });
  const { data: apiTopIocs } = useGetTopIocs({ query: { queryKey: getGetTopIocsQueryKey(), retry: false } });
  const { data: apiTopBehaviors } = useGetTopBehaviors({ query: { queryKey: getGetTopBehaviorsQueryKey(), retry: false } });

  const stats = (apiStats && typeof apiStats === "object" && "totalInvestigations" in apiStats) ? apiStats : (isStatsLoading ? null : getDashboardStatsFromDataset());
  const riskDist = Array.isArray(apiRiskDist) ? apiRiskDist : (isRiskLoading ? null : getRiskDistributionFromDataset());
  const recent = Array.isArray(apiRecent) ? apiRecent : (isRecentLoading ? null : getRecentInvestigationsFromDataset());
  const topIocs = Array.isArray(apiTopIocs) ? apiTopIocs : getTopIocsFromDataset();
  const topBehaviors = Array.isArray(apiTopBehaviors) ? apiTopBehaviors : getTopBehaviorsFromDataset();

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-mono uppercase tracking-tight text-foreground flex items-center gap-2">
            <ShieldAlert className="h-6 w-6 text-primary" /> RAKSHAK Dashboard
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Karnataka CB/CID Intelligence Platform {officer ? `• ${officer.district}` : ""}
          </p>
        </div>
        <Button asChild>
          <Link href="/scan"><Upload className="mr-2 h-4 w-4" /> Scan New APK</Link>
        </Button>
      </div>

      {/* Stat Cards — animated counters */}
      {!stats ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={ShieldAlert} label="High Risk APKs" value={stats.criticalCount} color="#ef4444" delay={0} />
          <StatCard icon={Activity} label="Active Campaigns" value={stats.uniqueCampaigns} color="#eab308" delay={1} />
          <StatCard icon={Target} label="Total APKs Scanned" value={stats.totalInvestigations} color="#0095ff" delay={2} />
          <StatCard icon={Network} label="Linked Gangs" value={stats.uniqueCampaigns} color="#a855f7" delay={3} />
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Trend — Area Chart */}
        <Card className="lg:col-span-2 cyber-card animate-slide-up">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-mono uppercase flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" /> Fraud Trend This Week</CardTitle>
            <span className="text-xs text-muted-foreground font-mono">Live</span>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={WEEKLY_TREND}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0095ff" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0095ff" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorPrev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 20% 16%)" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip contentStyle={{ backgroundColor: "var(--color-card, #fff)", border: "1px solid var(--color-border, #ddd)", borderRadius: "8px", fontSize: 12, color: "var(--color-foreground, #000)" }} />
                <Area type="monotone" dataKey="prev" stroke="#6366f1" fill="url(#colorPrev)" strokeWidth={2} name="Last Week" animationDuration={1500} />
                <Area type="monotone" dataKey="count" stroke="#0095ff" fill="url(#colorCount)" strokeWidth={2} name="This Week" animationDuration={2000} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Risk Distribution — Animated Pie */}
        <Card className="cyber-card animate-slide-up">
          <CardHeader><CardTitle className="text-sm font-mono uppercase flex items-center gap-2"><Zap className="h-4 w-4 text-primary" /> Risk Distribution</CardTitle></CardHeader>
          <CardContent className="h-[260px]">
            {!riskDist ? <Skeleton className="w-full h-full" /> : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={riskDist} cx="50%" cy="50%" innerRadius={50} outerRadius={72} paddingAngle={3} dataKey="count" nameKey="riskLevel" animationBegin={200} animationDuration={1500}
                    label={({ riskLevel, count, cx, cy, midAngle, outerRadius: or2 }: any) => {
                      const total = riskDist.reduce((s: number, e: any) => s + e.count, 0);
                      const pct = ((count / total) * 100).toFixed(0);
                      const RADIAN = Math.PI / 180;
                      const x = cx + (or2 + 22) * Math.cos(-midAngle * RADIAN);
                      const y = cy + (or2 + 22) * Math.sin(-midAngle * RADIAN);
                      const color = RISK_COLORS[riskLevel as keyof typeof RISK_COLORS] || "#888";
                      return <text x={x} y={y} fill={color} textAnchor={x > cx ? "start" : "end"} dominantBaseline="central" fontSize={11} fontWeight="bold" fontFamily="monospace">{pct}%</text>;
                    }}>
                    {riskDist.map((entry: any, i: number) => (
                      <Cell key={i} fill={RISK_COLORS[entry.riskLevel as keyof typeof RISK_COLORS] || RISK_COLORS.Low} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: "var(--color-card, #fff)", border: "1px solid var(--color-border, #ddd)", borderRadius: "8px", color: "var(--color-foreground, #000)", padding: "8px 12px" }}
                    itemStyle={{ color: "var(--color-foreground, #000)" }}
                    formatter={(value: any, name: any) => {
                      const total = riskDist.reduce((s: number, e: any) => s + e.count, 0);
                      return [`${value} samples (${((value as number / total) * 100).toFixed(1)}%)`, name];
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Threat Funnel + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Threat Funnel (replaces radar) */}
        <Card className="cyber-card animate-slide-up">
          <CardHeader><CardTitle className="text-sm font-mono uppercase flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-primary" /> Threat Funnel</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {THREAT_RADAR.sort((a, b) => b.score - a.score).map((t, i) => {
                const width = Math.max((t.score / 100) * 100, 20);
                const colors = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#8b5cf6"];
                return (
                  <div key={t.type} className="flex items-center gap-3 animate-slide-up" style={{ animationDelay: `${i * 0.08}s` }}>
                    <div className="relative h-8 rounded-md flex items-center px-3 transition-all duration-700" style={{ width: `${width}%`, backgroundColor: colors[i] + "20", borderLeft: `3px solid ${colors[i]}` }}>
                      <span className="text-[10px] font-mono font-bold truncate" style={{ color: colors[i] }}>{t.type}</span>
                    </div>
                    <span className="text-xs font-mono font-bold shrink-0 w-8 text-right">{t.score}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Latest Alerts */}
        <Card className="lg:col-span-2 cyber-card animate-slide-up">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-mono uppercase">Latest Alerts</CardTitle>
            <Link href="/investigations" className="text-xs text-primary hover:underline font-mono uppercase">View All</Link>
          </CardHeader>
          <CardContent>
            {!recent ? (
              <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : (
              <div className="space-y-3">
                {recent.slice(0, 6).map((inv: any) => (
                  <Link key={inv.id} href={`/investigations/${inv.id}`} className="block">
                    <div className="flex items-center justify-between p-3 rounded-md border border-border bg-card hover:bg-accent transition-colors">
                      <div className="flex items-center gap-3">
                        <RiskBadge level={inv.riskLevel} />
                        <div>
                          <div className="font-mono text-sm font-bold truncate max-w-[250px]">{inv.sampleName}</div>
                          <div className="text-xs text-muted-foreground">{inv.primaryThreatType}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold">{inv.riskScore}/100</div>
                        <div className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(inv.createdAt), { addSuffix: true })}</div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Karnataka Vulnerability Map — moved to own row for full width */}
      </div>

      <Card className="cyber-card animate-slide-up">
        <CardHeader>
          <CardTitle className="text-sm font-mono uppercase flex items-center gap-2">
            <MapPin className="h-4 w-4" /> Karnataka Vulnerability Map
          </CardTitle>
        </CardHeader>
        <CardContent>
          <KarnatakaMap districts={DISTRICT_DATA} />
        </CardContent>
      </Card>

      {/* IOCs and Behaviors — with bar charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="cyber-card">
          <CardHeader><CardTitle className="text-sm font-mono uppercase flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-primary" /> Indicators of Compromise</CardTitle></CardHeader>
          <CardContent>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topIocs.slice(0, 6).map((ioc: any) => ({ name: ioc.value.length > 20 ? ioc.value.slice(0, 18) + ".." : ioc.value, hits: ioc.occurrences, type: ioc.type }))} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border, #334155)" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 10, fill: "var(--color-muted-foreground, #94a3b8)" }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fill: "var(--color-muted-foreground, #94a3b8)" }} width={120} />
                  <Tooltip contentStyle={{ backgroundColor: "var(--color-card, #fff)", border: "1px solid var(--color-border, #ddd)", borderRadius: "8px", color: "var(--color-foreground, #000)" }} formatter={(v: any) => [`${v} hits`]} />
                  <Bar dataKey="hits" fill="#f97316" radius={[0, 4, 4, 0]} animationDuration={1500} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex gap-2 mt-2 flex-wrap">
              {topIocs.slice(0, 5).map((ioc: any, i: number) => (
                <span key={i} className="text-[9px] font-mono px-2 py-0.5 rounded bg-muted border border-border/50">{ioc.type}: {ioc.occurrences}</span>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card className="cyber-card">
          <CardHeader><CardTitle className="text-sm font-mono uppercase flex items-center gap-2"><BugPlay className="h-4 w-4 text-primary" /> Top Malware Behaviors</CardTitle></CardHeader>
          <CardContent>
            <div className="flex gap-4">
              {/* Donut chart */}
              <div className="w-[140px] h-[180px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={topBehaviors.slice(0, 5).map((b: any) => ({ name: b.title, value: b.count }))} cx="50%" cy="50%" innerRadius={35} outerRadius={55} paddingAngle={4} dataKey="value" animationDuration={1500}>
                      {topBehaviors.slice(0, 5).map((_: any, i: number) => (
                        <Cell key={i} fill={["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6"][i]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: "8px", color: "var(--color-foreground)", fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              {/* Treemap-style blocks */}
              <div className="flex-1 space-y-2">
                {topBehaviors.slice(0, 5).map((beh: any, i: number) => {
                  const maxCount = topBehaviors[0]?.count || 1;
                  const pct = Math.max((beh.count / maxCount) * 100, 15);
                  const colors = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6"];
                  return (
                    <div key={i} className="flex items-center gap-2">
                      <div className="rounded-md h-7 transition-all duration-700 flex items-center px-2" style={{ width: `${pct}%`, backgroundColor: colors[i] + "20", borderLeft: `3px solid ${colors[i]}`, minWidth: 60 }}>
                        <span className="text-[9px] font-mono font-bold truncate" style={{ color: colors[i] }}>{beh.title}</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold shrink-0">{beh.count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ML Model Accuracy + Top Offenders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ML Model Metrics */}
        <Card className="cyber-card animate-slide-up">
          <CardHeader><CardTitle className="text-sm font-mono uppercase flex items-center gap-2"><Zap className="h-4 w-4 text-primary" /> ML Model Accuracy</CardTitle></CardHeader>
          <CardContent>
            <MLMetrics />
          </CardContent>
        </Card>

        {/* Top Offenders */}
        <Card className="cyber-card animate-slide-up">
          <CardHeader><CardTitle className="text-sm font-mono uppercase flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-destructive" /> Top Offenders</CardTitle></CardHeader>
          <CardContent>
            {!recent ? <Skeleton className="h-40" /> : (
              <div className="space-y-2">
                {recent.filter((r: any) => r.verdict === "MALICIOUS").slice(0, 5).map((inv: any, i: number) => (
                  <Link key={inv.id} href={`/investigations/${inv.id}`} className="block">
                    <div className="flex items-center gap-3 p-2 rounded-md border border-border/50 hover:border-primary/30 transition-all">
                      <span className="text-[10px] font-mono text-muted-foreground w-4">{i + 1}</span>
                      <RiskBadge level={inv.riskLevel} />
                      <div className="flex-1 min-w-0">
                        <div className="font-mono text-xs font-bold truncate">{inv.sampleName}</div>
                        <div className="text-[10px] text-muted-foreground">{inv.primaryThreatType}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold font-mono" style={{ color: RISK_COLORS[inv.riskLevel as keyof typeof RISK_COLORS] }}>{inv.riskScore}</div>
                      </div>
                    </div>
                  </Link>
                ))}
                {recent.filter((r: any) => r.verdict === "MALICIOUS").length === 0 && (
                  <div className="text-center py-6 text-muted-foreground text-sm">No malicious samples detected</div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Karnataka Police Footer */}
      <footer className="mt-8 pt-6 border-t border-border/50">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/rakshak-logo.svg" alt="RAKSHAK" className="w-8 h-8" />
            <div>
              <div className="font-mono text-xs font-bold text-primary neon-text">RAKSHAK</div>
              <div className="text-[9px] text-muted-foreground">Karnataka CB/CID Intelligence Platform</div>
            </div>
          </div>
          <div className="text-center">
            <p className="text-[10px] text-muted-foreground">© 2026 Karnataka Police. All rights reserved.</p>
            <p className="text-[9px] text-muted-foreground/60">RAKSHAK: Reliable, Automated, Knowledge-based Security for Karnataka</p>
          </div>
          <div className="flex gap-3 text-[10px] font-mono text-muted-foreground">
            <span>Contact: Link.Info</span>
            <span>•</span>
            <span>Comtace Karnataka</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
