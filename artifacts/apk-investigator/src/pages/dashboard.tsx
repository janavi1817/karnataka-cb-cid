import React, { useState, useEffect } from "react";
import { Link } from "wouter";
import { useGetDashboardStats, getGetDashboardStatsQueryKey, useGetRiskDistribution, getGetRiskDistributionQueryKey, useGetRecentInvestigations, getGetRecentInvestigationsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, AreaChart, Area, XAxis, YAxis, CartesianGrid } from "recharts";
import { Activity, AlertTriangle, ShieldAlert, Target, Network, MapPin, TrendingUp, Zap, Brain, ArrowUpRight, ArrowDownRight, Clock } from "lucide-react";
import { RiskBadge } from "@/components/ui/risk-badge";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";
import { useAuth } from "@/lib/auth-context";
import { getDashboardStatsFromDataset, getRiskDistributionFromDataset, getRecentInvestigationsFromDataset } from "@/lib/fraud-data";

const RISK_COLORS: Record<string, string> = { Critical: "#dc2626", High: "#ea580c", Medium: "#ca8a04", Low: "#16a34a" };

function useAnimatedCount(target: number, duration = 1000) {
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
  { day: "Mon", scanned: 42, highRisk: 8 }, { day: "Tue", scanned: 56, highRisk: 14 },
  { day: "Wed", scanned: 38, highRisk: 6 }, { day: "Thu", scanned: 64, highRisk: 18 },
  { day: "Fri", scanned: 51, highRisk: 12 }, { day: "Sat", scanned: 47, highRisk: 15 },
  { day: "Sun", scanned: 33, highRisk: 7 },
];

const CAMPAIGN_DATA = [
  { id: "CAMP-001", name: "Banking Trojan Ring", apks: 47, domain: "update-secure-bank.com", status: "Active" },
  { id: "CAMP-002", name: "SMS Interceptor Network", apks: 31, domain: "sms-verify-api.net", status: "Active" },
  { id: "CAMP-003", name: "Crypto Drainer Cluster", apks: 18, domain: "wallet-sync.xyz", status: "Inactive" },
  { id: "CAMP-004", name: "Credential Harvester", apks: 24, domain: "login-verify.tk", status: "Active" },
];

function StatCard({ icon: Icon, label, value, trend, trendUp, color, delay }: {
  icon: any; label: string; value: number; trend: string; trendUp: boolean; color: string; delay: number;
}) {
  const animated = useAnimatedCount(value);
  return (
    <Card className={`cyber-card animate-slide-up stagger-${delay + 1}`}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: color + "10" }}>
            <Icon className="h-5 w-5" style={{ color }} />
          </div>
          <div className={`flex items-center gap-0.5 text-[11px] font-medium ${trendUp ? "text-green-600" : "text-red-500"}`}>
            {trendUp ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {trend}
          </div>
        </div>
        <div className="text-2xl font-bold animate-count">{animated.toLocaleString()}</div>
        <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
      </CardContent>
    </Card>
  );
}

// District-specific fraud data for Karnataka
const DISTRICT_FRAUD_DATA: Record<string, { cases: number; highRisk: number; campaigns: number; topThreat: string; recentActivity: string; officers: number }> = {
  "Bengaluru Urban": { cases: 47, highRisk: 18, campaigns: 4, topThreat: "Banking Trojan", recentActivity: "3 new cases this week", officers: 12 },
  "Bengaluru Rural": { cases: 14, highRisk: 5, campaigns: 2, topThreat: "SMS Interceptor", recentActivity: "1 new case this week", officers: 4 },
  "Mysuru": { cases: 23, highRisk: 9, campaigns: 3, topThreat: "Credential Stealer", recentActivity: "2 new cases this week", officers: 6 },
  "Mangaluru": { cases: 18, highRisk: 7, campaigns: 2, topThreat: "UPI Fraud", recentActivity: "1 new case this week", officers: 5 },
  "Hubli-Dharwad": { cases: 15, highRisk: 6, campaigns: 2, topThreat: "Loan App Fraud", recentActivity: "2 new cases this week", officers: 4 },
  "Belagavi": { cases: 12, highRisk: 4, campaigns: 1, topThreat: "Phishing Kit", recentActivity: "Stable", officers: 3 },
  "Kalaburagi": { cases: 6, highRisk: 2, campaigns: 1, topThreat: "SMS Interceptor", recentActivity: "Stable", officers: 2 },
  "Ballari": { cases: 9, highRisk: 3, campaigns: 1, topThreat: "Banking Trojan", recentActivity: "1 new case this week", officers: 3 },
  "Davangere": { cases: 11, highRisk: 4, campaigns: 1, topThreat: "Credential Stealer", recentActivity: "Stable", officers: 3 },
  "Shivamogga": { cases: 8, highRisk: 3, campaigns: 1, topThreat: "UPI Fraud", recentActivity: "Stable", officers: 2 },
  "Tumakuru": { cases: 10, highRisk: 4, campaigns: 1, topThreat: "Loan App Fraud", recentActivity: "1 new case this week", officers: 3 },
  "Raichur": { cases: 5, highRisk: 2, campaigns: 1, topThreat: "Phishing Kit", recentActivity: "Stable", officers: 2 },
  "Hassan": { cases: 7, highRisk: 2, campaigns: 1, topThreat: "SMS Interceptor", recentActivity: "Stable", officers: 2 },
  "Udupi": { cases: 4, highRisk: 1, campaigns: 1, topThreat: "UPI Fraud", recentActivity: "Stable", officers: 2 },
  "Chitradurga": { cases: 6, highRisk: 2, campaigns: 1, topThreat: "Banking Trojan", recentActivity: "Stable", officers: 2 },
  "Bangalore": { cases: 47, highRisk: 18, campaigns: 4, topThreat: "Banking Trojan", recentActivity: "3 new cases this week", officers: 12 },
};

function DistrictIntelligence({ district }: { district: string }) {
  const data = DISTRICT_FRAUD_DATA[district] || { cases: 0, highRisk: 0, campaigns: 0, topThreat: "N/A", recentActivity: "No data", officers: 0 };
  const allDistricts = Object.entries(DISTRICT_FRAUD_DATA).filter(([k]) => k !== "Bangalore").sort((a, b) => b[1].cases - a[1].cases);
  const rank = allDistricts.findIndex(([k]) => k === district) + 1;

  return (
    <Card className="cyber-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <MapPin className="h-4 w-4 text-primary" /> {district} — District Intelligence
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-center">
            <div className="text-xl font-bold text-red-700 dark:text-red-400">{data.cases}</div>
            <div className="text-[9px] text-red-600 dark:text-red-400/70 uppercase">Total Cases</div>
          </div>
          <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-center">
            <div className="text-xl font-bold text-amber-700 dark:text-amber-400">{data.highRisk}</div>
            <div className="text-[9px] text-amber-600 dark:text-amber-400/70 uppercase">High Risk</div>
          </div>
          <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 text-center">
            <div className="text-xl font-bold text-blue-700 dark:text-blue-400">{data.campaigns}</div>
            <div className="text-[9px] text-blue-600 dark:text-blue-400/70 uppercase">Campaigns</div>
          </div>
          <div className="p-3 rounded-lg bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 text-center">
            <div className="text-xl font-bold text-green-700 dark:text-green-400">{data.officers}</div>
            <div className="text-[9px] text-green-600 dark:text-green-400/70 uppercase">Officers</div>
          </div>
        </div>
        <div className="space-y-2 text-xs">
          <div className="flex justify-between py-1.5 border-b border-border/50">
            <span className="text-muted-foreground">Top Threat</span>
            <span className="font-semibold">{data.topThreat}</span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-border/50">
            <span className="text-muted-foreground">Recent Activity</span>
            <span className="font-medium">{data.recentActivity}</span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-muted-foreground">State Rank</span>
            <span className="font-semibold">{rank > 0 ? `#${rank} of ${allDistricts.length}` : "N/A"}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function AIInsightBox({ district }: { district: string }) {
  const data = DISTRICT_FRAUD_DATA[district];
  return (
    <Card className="cyber-card border-l-4 border-l-primary">
      <CardContent className="p-5">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
            <Brain className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="text-sm font-semibold mb-1.5">AI Threat Assessment — {district}</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {data ? (
                <>Analysis for {district} district shows {data.cases} active fraud cases with {data.highRisk} classified as high risk.
                The primary threat vector is <strong className="text-foreground">{data.topThreat}</strong> with {data.campaigns} active campaign cluster{data.campaigns > 1 ? "s" : ""} identified.
                {data.recentActivity !== "Stable" ? ` Recent escalation detected: ${data.recentActivity}. Recommend increased monitoring and coordination with neighboring districts.` : " Activity levels are stable. Continue standard monitoring protocols."}
                {data.officers} officers are currently assigned to this jurisdiction.</>
              ) : (
                <>No specific intelligence data available for {district}. Standard monitoring protocols apply.</>
              )}
            </p>
            <div className="flex gap-2 mt-3">
              {data && data.highRisk > 10 && <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 font-medium dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20">High Priority</span>}
              {data && data.highRisk <= 10 && data.highRisk > 3 && <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-medium dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20">Medium Priority</span>}
              {data && data.highRisk <= 3 && <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-200 font-medium dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/20">Low Priority</span>}
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border font-medium">Auto-generated</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { officer } = useAuth();
  const district = officer?.district || "Bengaluru Urban";
  const { data: apiStats, isLoading: isStatsLoading } = useGetDashboardStats({ query: { queryKey: getGetDashboardStatsQueryKey(), retry: false } });
  const { data: apiRiskDist, isLoading: isRiskLoading } = useGetRiskDistribution({ query: { queryKey: getGetRiskDistributionQueryKey(), retry: false } });
  const { data: apiRecent, isLoading: isRecentLoading } = useGetRecentInvestigations({ query: { queryKey: getGetRecentInvestigationsQueryKey(), retry: false } });

  const stats = (apiStats && typeof apiStats === "object" && "totalInvestigations" in apiStats) ? apiStats : (isStatsLoading ? null : getDashboardStatsFromDataset());
  const riskDist = Array.isArray(apiRiskDist) ? apiRiskDist : (isRiskLoading ? null : getRiskDistributionFromDataset());
  const recent = Array.isArray(apiRecent) ? apiRecent : (isRecentLoading ? null : getRecentInvestigationsFromDataset());

  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-6">

      {/* KPI Cards */}
      {!stats ? (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard icon={AlertTriangle} label="High Risk APKs" value={stats.criticalCount} trend="+12% this week" trendUp={false} color="#dc2626" delay={0} />
          <StatCard icon={ShieldAlert} label="Active Campaigns" value={stats.uniqueCampaigns} trend="+2 new" trendUp={false} color="#ea580c" delay={1} />
          <StatCard icon={Target} label="Total APKs Scanned" value={stats.totalInvestigations} trend="+8% this week" trendUp={true} color="#2563eb" delay={2} />
          <StatCard icon={Activity} label="Indicators Blocked" value={Math.round(stats.criticalCount * 3.2)} trend="+15% this week" trendUp={true} color="#16a34a" delay={3} />
          <StatCard icon={Network} label="Linked Fraud Networks" value={stats.uniqueCampaigns} trend="3 active" trendUp={false} color="#9333ea" delay={4} />
        </div>
      )}

      {/* District Intelligence + AI Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DistrictIntelligence district={district} />
        <AIInsightBox district={district} />
      </div>

      {/* Charts Row: Fraud Trend + Risk Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 cyber-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" /> Fraud Trend
              </CardTitle>
              <span className="text-[10px] text-muted-foreground px-2 py-0.5 rounded bg-muted border border-border">This Week</span>
            </div>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={WEEKLY_TREND}>
                <defs>
                  <linearGradient id="gradScanned" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradHighRisk" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#dc2626" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#dc2626" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: 12, color: "hsl(var(--foreground))" }} />
                <Area type="monotone" dataKey="scanned" stroke="#2563eb" fill="url(#gradScanned)" strokeWidth={2} name="Total Scanned" />
                <Area type="monotone" dataKey="highRisk" stroke="#dc2626" fill="url(#gradHighRisk)" strokeWidth={2} name="High-Risk APKs" />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="cyber-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Zap className="h-4 w-4 text-primary" /> Risk Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[260px]">
            {!riskDist ? <Skeleton className="w-full h-full" /> : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={riskDist} cx="50%" cy="45%" innerRadius={48} outerRadius={70} paddingAngle={3} dataKey="count" nameKey="riskLevel"
                    label={({ riskLevel, count, cx, cy, midAngle, outerRadius: or2 }: any) => {
                      const total = riskDist.reduce((s: number, e: any) => s + e.count, 0);
                      const pct = ((count / total) * 100).toFixed(0);
                      const RADIAN = Math.PI / 180;
                      const x = cx + (or2 + 20) * Math.cos(-midAngle * RADIAN);
                      const y = cy + (or2 + 20) * Math.sin(-midAngle * RADIAN);
                      return <text x={x} y={y} fill={RISK_COLORS[riskLevel] || "#888"} textAnchor={x > cx ? "start" : "end"} dominantBaseline="central" fontSize={11} fontWeight="600">{pct}%</text>;
                    }}>
                    {riskDist.map((entry: any, i: number) => (
                      <Cell key={i} fill={RISK_COLORS[entry.riskLevel] || "#888"} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", color: "hsl(var(--foreground))" }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent APK Scans Table + Campaign Intelligence */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Scans Table */}
        <Card className="lg:col-span-2 cyber-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">Recent APK Scans</CardTitle>
              <Link href="/investigations" className="text-xs text-primary hover:underline font-medium">View All →</Link>
            </div>
          </CardHeader>
          <CardContent>
            {!recent ? (
              <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 px-2 text-muted-foreground font-medium">APK Name</th>
                      <th className="text-center py-2 px-2 text-muted-foreground font-medium">Risk Score</th>
                      <th className="text-center py-2 px-2 text-muted-foreground font-medium">Status</th>
                      <th className="text-left py-2 px-2 text-muted-foreground font-medium">Threat Type</th>
                      <th className="text-right py-2 px-2 text-muted-foreground font-medium">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.slice(0, 6).map((inv: any) => (
                      <tr key={inv.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => window.location.href = `#/investigations/${inv.id}`}>
                        <td className="py-2.5 px-2">
                          <Link href={`/investigations/${inv.id}`} className="font-medium text-foreground hover:text-primary truncate block max-w-[200px]">
                            {inv.sampleName}
                          </Link>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <span className="font-bold" style={{ color: inv.riskScore >= 75 ? "#dc2626" : inv.riskScore >= 50 ? "#ea580c" : inv.riskScore >= 30 ? "#ca8a04" : "#16a34a" }}>
                            {inv.riskScore}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-center"><RiskBadge level={inv.riskLevel} /></td>
                        <td className="py-2.5 px-2 text-muted-foreground">{inv.primaryThreatType}</td>
                        <td className="py-2.5 px-2 text-right text-muted-foreground flex items-center justify-end gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDistanceToNow(new Date(inv.createdAt), { addSuffix: true })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Campaign Intelligence */}
        <Card className="cyber-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-primary" /> Campaign Intelligence
              </CardTitle>
              <Link href="/campaigns" className="text-xs text-primary hover:underline font-medium">All →</Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {CAMPAIGN_DATA.map((c) => (
                <div key={c.id} className="p-3 rounded-lg border border-border hover:bg-muted/30 transition-colors">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-mono text-muted-foreground">{c.id}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                      c.status === "Active" ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400" : "bg-muted text-muted-foreground"
                    }`}>{c.status}</span>
                  </div>
                  <p className="text-xs font-medium">{c.name}</p>
                  <div className="flex items-center justify-between mt-1.5 text-[10px] text-muted-foreground">
                    <span>{c.apks} APKs linked</span>
                    <span className="truncate ml-2 max-w-[120px]">{c.domain}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Footer */}
      <footer className="pt-6 border-t border-border">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 text-[10px] text-muted-foreground">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">RAKSHAK</span>
            <span>— APK Provenance & Fraud Intelligence System</span>
          </div>
          <p>© 2026 Karnataka Police CB/CID. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
