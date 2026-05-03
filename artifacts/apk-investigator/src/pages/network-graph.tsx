import React, { useState, useMemo } from "react";
import { Link } from "wouter";
import { useListInvestigations, getListInvestigationsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Network, FileCode2, Users, ExternalLink, Eye, ShieldAlert, ZoomIn, ZoomOut, Maximize2, MapPin, AlertTriangle, Globe } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

const RC: Record<string, string> = { Critical: "#dc2626", High: "#ea580c", Medium: "#ca8a04", Low: "#16a34a" };

// Cross-district fraud data — all Karnataka districts
const CROSS_DISTRICT_DATA = [
  { district: "Bengaluru Urban", cases: 47, highRisk: 18, campaigns: 4, topThreat: "Banking Trojan", color: "#dc2626" },
  { district: "Mysuru", cases: 23, highRisk: 9, campaigns: 3, topThreat: "Credential Stealer", color: "#ea580c" },
  { district: "Mangaluru", cases: 18, highRisk: 7, campaigns: 2, topThreat: "UPI Fraud", color: "#ea580c" },
  { district: "Hubli-Dharwad", cases: 15, highRisk: 6, campaigns: 2, topThreat: "Loan App Fraud", color: "#ca8a04" },
  { district: "Bengaluru Rural", cases: 14, highRisk: 5, campaigns: 2, topThreat: "SMS Interceptor", color: "#ca8a04" },
  { district: "Belagavi", cases: 12, highRisk: 4, campaigns: 1, topThreat: "Phishing Kit", color: "#ca8a04" },
  { district: "Davangere", cases: 11, highRisk: 4, campaigns: 1, topThreat: "Credential Stealer", color: "#ca8a04" },
  { district: "Tumakuru", cases: 10, highRisk: 4, campaigns: 1, topThreat: "Loan App Fraud", color: "#16a34a" },
  { district: "Ballari", cases: 9, highRisk: 3, campaigns: 1, topThreat: "Banking Trojan", color: "#16a34a" },
  { district: "Shivamogga", cases: 8, highRisk: 3, campaigns: 1, topThreat: "UPI Fraud", color: "#16a34a" },
  { district: "Hassan", cases: 7, highRisk: 2, campaigns: 1, topThreat: "SMS Interceptor", color: "#16a34a" },
  { district: "Kalaburagi", cases: 6, highRisk: 2, campaigns: 1, topThreat: "SMS Interceptor", color: "#16a34a" },
  { district: "Chitradurga", cases: 6, highRisk: 2, campaigns: 1, topThreat: "Banking Trojan", color: "#16a34a" },
  { district: "Raichur", cases: 5, highRisk: 2, campaigns: 1, topThreat: "Phishing Kit", color: "#16a34a" },
  { district: "Udupi", cases: 4, highRisk: 1, campaigns: 1, topThreat: "UPI Fraud", color: "#16a34a" },
];

// Root fraud networks — shared infrastructure across districts
const ROOT_FRAUD_NETWORKS = [
  {
    id: "ROOT-001", name: "Banking Overlay Ring",
    rootDomain: "secure-update-bank.com", rootIP: "185.199.108.0/24",
    districts: ["Bengaluru Urban", "Mysuru", "Mangaluru"],
    totalAPKs: 47, sharedDomains: 8, sharedIPs: 5, sharedCerts: 3,
    risk: "Critical", status: "Active",
    description: "Coordinated banking trojan campaign using shared C2 infrastructure. APKs across 3 districts share the same certificate fingerprint and overlapping domain infrastructure.",
  },
  {
    id: "ROOT-002", name: "SMS Interception Network",
    rootDomain: "sms-verify-api.net", rootIP: "45.33.32.0/24",
    districts: ["Bengaluru Urban", "Hubli-Dharwad", "Davangere"],
    totalAPKs: 31, sharedDomains: 5, sharedIPs: 3, sharedCerts: 2,
    risk: "High", status: "Active",
    description: "SMS interception network targeting OTP codes. Shared backend infrastructure across 3 districts with common API endpoints for exfiltrated data.",
  },
  {
    id: "ROOT-003", name: "UPI Fraud Cluster",
    rootDomain: "upi-verify.tk", rootIP: "104.21.0.0/16",
    districts: ["Mangaluru", "Udupi", "Shivamogga"],
    totalAPKs: 22, sharedDomains: 4, sharedIPs: 2, sharedCerts: 1,
    risk: "High", status: "Active",
    description: "UPI payment fraud targeting merchant QR codes. Common code patterns and shared data exfiltration endpoints across coastal Karnataka districts.",
  },
  {
    id: "ROOT-004", name: "Loan App Fraud Ring",
    rootDomain: "quick-loan-app.in", rootIP: "172.67.0.0/16",
    districts: ["Bengaluru Rural", "Tumakuru", "Chitradurga", "Hassan"],
    totalAPKs: 35, sharedDomains: 6, sharedIPs: 4, sharedCerts: 2,
    risk: "Critical", status: "Active",
    description: "Predatory loan app network collecting excessive permissions. Shared data exfiltration endpoints across 4 districts with common code patterns.",
  },
  {
    id: "ROOT-005", name: "OTP Stealer Network",
    rootDomain: "otp-gateway.net", rootIP: "198.51.100.0/24",
    districts: ["Hubli-Dharwad", "Belagavi", "Davangere", "Ballari"],
    totalAPKs: 28, sharedDomains: 3, sharedIPs: 3, sharedCerts: 1,
    risk: "Critical", status: "Active",
    description: "OTP stealing network targeting banking customers in North Karnataka. Uses accessibility service abuse to read SMS silently.",
  },
  {
    id: "ROOT-006", name: "Government Impersonation",
    rootDomain: "gov-service-portal.in", rootIP: "203.0.113.0/24",
    districts: ["Kalaburagi", "Raichur", "Chitradurga", "Ballari"],
    totalAPKs: 12, sharedDomains: 2, sharedIPs: 2, sharedCerts: 1,
    risk: "Medium", status: "Inactive",
    description: "Fake government service apps impersonating Aadhaar and DigiLocker. Infrastructure partially taken down but dormant variants detected.",
  },
];

export default function NetworkGraph() {
  const { officer } = useAuth();
  const myDistrict = officer?.district || "Bengaluru Urban";
  const { data: investigations, isLoading } = useListInvestigations({}, { query: { queryKey: getListInvestigationsQueryKey({}) } });
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [expandedCamps, setExpandedCamps] = useState<Set<string>>(new Set());
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [activeTab, setActiveTab] = useState<"crossDistrict" | "tree">("crossDistrict");

  const { campaigns, stats } = useMemo(() => {
    const inv = Array.isArray(investigations) ? investigations : [];
    const cm = new Map<string, { id: string; risk: string; threats: string[]; members: any[] }>();
    for (const i of inv) {
      if (!i.clusterId) continue;
      let c = cm.get(i.clusterId);
      if (!c) { c = { id: i.clusterId, risk: "Low", threats: [], members: [] }; cm.set(i.clusterId, c); }
      c.members.push({ id: i.id, name: i.sampleName, risk: i.riskLevel, score: i.riskScore, verdict: i.verdict, threat: i.primaryThreatType, sha: i.sha256?.slice(0, 12) + "..." });
      if (!c.threats.includes(i.primaryThreatType)) c.threats.push(i.primaryThreatType);
      const rk: Record<string, number> = { Critical: 4, High: 3, Medium: 2, Low: 1 };
      if ((rk[i.riskLevel] || 0) > (rk[c.risk] || 0)) c.risk = i.riskLevel;
    }
    return { campaigns: [...cm.values()].sort((a, b) => b.members.length - a.members.length).slice(0, 8),
      stats: { total: inv.length, malicious: inv.filter(i => i.verdict === "MALICIOUS").length, campaigns: cm.size } };
  }, [investigations]);

  const toggleCamp = (id: string) => {
    setExpandedCamps(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  if (isLoading) return <div className="p-6 space-y-4"><Skeleton className="h-10 w-64" /><Skeleton className="h-[600px]" /></div>;

  const totalCases = CROSS_DISTRICT_DATA.reduce((s, d) => s + d.cases, 0);
  const rootX = 500, rootY = 35;
  const campSpacing = Math.min(140, 900 / Math.max(campaigns.length, 1));
  const campStartX = rootX - ((campaigns.length - 1) * campSpacing) / 2;
  const campY = 130;

  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2"><Network className="h-5 w-5 text-primary" /> Fraud Network Intelligence</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Cross-district fraud comparison, root offender identification, and campaign mapping</p>
        </div>
        <div className="flex gap-2">
          <Button variant={activeTab === "crossDistrict" ? "default" : "outline"} size="sm" onClick={() => setActiveTab("crossDistrict")} className="text-xs gap-1.5">
            <MapPin className="h-3.5 w-3.5" /> Cross-District Analysis
          </Button>
          <Button variant={activeTab === "tree" ? "default" : "outline"} size="sm" onClick={() => setActiveTab("tree")} className="text-xs gap-1.5">
            <Network className="h-3.5 w-3.5" /> Decision Tree
          </Button>
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3 rounded-lg bg-card border border-border">
          <div className="text-lg font-bold text-foreground">{totalCases}</div>
          <div className="text-[10px] text-muted-foreground">Total Cases (All Districts)</div>
        </div>
        <div className="p-3 rounded-lg bg-card border border-border">
          <div className="text-lg font-bold text-red-600">{ROOT_FRAUD_NETWORKS.length}</div>
          <div className="text-[10px] text-muted-foreground">Root Fraud Networks</div>
        </div>
        <div className="p-3 rounded-lg bg-card border border-border">
          <div className="text-lg font-bold text-primary">{CROSS_DISTRICT_DATA.length}</div>
          <div className="text-[10px] text-muted-foreground">Districts Monitored</div>
        </div>
        <div className="p-3 rounded-lg bg-card border border-border">
          <div className="text-lg font-bold text-amber-600">{ROOT_FRAUD_NETWORKS.filter(r => r.status === "Active").length}</div>
          <div className="text-[10px] text-muted-foreground">Active Syndicates</div>
        </div>
      </div>

      {activeTab === "crossDistrict" && (
        <div className="space-y-6">
          {/* Cross-District Comparison Table */}
          <Card className="cyber-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" /> Cross-District Fraud Comparison — Karnataka
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2.5 px-3 text-muted-foreground font-medium">District</th>
                      <th className="text-center py-2.5 px-3 text-muted-foreground font-medium">Total Cases</th>
                      <th className="text-center py-2.5 px-3 text-muted-foreground font-medium">High Risk</th>
                      <th className="text-center py-2.5 px-3 text-muted-foreground font-medium">Campaigns</th>
                      <th className="text-left py-2.5 px-3 text-muted-foreground font-medium">Top Threat</th>
                      <th className="text-right py-2.5 px-3 text-muted-foreground font-medium">Risk Bar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CROSS_DISTRICT_DATA.sort((a, b) => b.cases - a.cases).map((d) => (
                      <tr key={d.district} className={`border-b border-border/50 hover:bg-muted/30 transition-colors ${d.district === myDistrict ? "bg-primary/5" : ""}`}>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                            <span className={`font-medium ${d.district === myDistrict ? "text-primary font-semibold" : ""}`}>{d.district}</span>
                            {d.district === myDistrict && <span className="text-[8px] px-1 py-0.5 rounded bg-primary/10 text-primary font-bold">YOU</span>}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold">{d.cases}</td>
                        <td className="py-2.5 px-3 text-center font-bold text-red-600">{d.highRisk}</td>
                        <td className="py-2.5 px-3 text-center">{d.campaigns}</td>
                        <td className="py-2.5 px-3 text-muted-foreground">{d.topThreat}</td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2 justify-end">
                            <div className="w-24 h-2 rounded-full bg-muted overflow-hidden">
                              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${(d.cases / 50) * 100}%`, backgroundColor: d.color }} />
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Root Fraud Networks */}
          <div>
            <h2 className="text-sm font-semibold flex items-center gap-2 mb-4">
              <AlertTriangle className="h-4 w-4 text-red-600" /> Root Fraud Networks — Cross-District Syndicates
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {ROOT_FRAUD_NETWORKS.map((net) => (
                <Card key={net.id} className={`cyber-card ${net.risk === "Critical" ? "border-l-4 border-l-red-500" : net.risk === "High" ? "border-l-4 border-l-amber-500" : "border-l-4 border-l-gray-400"}`}>
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-mono text-muted-foreground">{net.id}</span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                            net.status === "Active" ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400" : "bg-muted text-muted-foreground"
                          }`}>{net.status}</span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                            net.risk === "Critical" ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400" : net.risk === "High" ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400" : "bg-muted text-muted-foreground"
                          }`}>{net.risk}</span>
                        </div>
                        <h3 className="text-sm font-semibold">{net.name}</h3>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold">{net.totalAPKs}</div>
                        <div className="text-[9px] text-muted-foreground">APKs linked</div>
                      </div>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed mb-3">{net.description}</p>
                    <div className="grid grid-cols-3 gap-2 mb-3">
                      <div className="p-2 rounded bg-muted/40 border border-border text-center">
                        <div className="text-sm font-bold">{net.sharedDomains}</div>
                        <div className="text-[8px] text-muted-foreground">Shared Domains</div>
                      </div>
                      <div className="p-2 rounded bg-muted/40 border border-border text-center">
                        <div className="text-sm font-bold">{net.sharedIPs}</div>
                        <div className="text-[8px] text-muted-foreground">Shared IPs</div>
                      </div>
                      <div className="p-2 rounded bg-muted/40 border border-border text-center">
                        <div className="text-sm font-bold">{net.sharedCerts}</div>
                        <div className="text-[8px] text-muted-foreground">Shared Certs</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[9px] text-muted-foreground">Districts:</span>
                      {net.districts.map((dt) => (
                        <span key={dt} className={`text-[9px] px-1.5 py-0.5 rounded border font-medium ${
                          dt === myDistrict ? "bg-primary/10 text-primary border-primary/20" : "bg-muted text-muted-foreground border-border"
                        }`}>{dt}</span>
                      ))}
                    </div>
                    <div className="mt-3 pt-3 border-t border-border space-y-1">
                      <div className="flex items-center gap-2 text-[10px]">
                        <Globe className="h-3 w-3 text-muted-foreground" />
                        <span className="text-muted-foreground">Root Domain:</span>
                        <span className="font-mono font-medium text-foreground">{net.rootDomain}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px]">
                        <Network className="h-3 w-3 text-muted-foreground" />
                        <span className="text-muted-foreground">Root IP Range:</span>
                        <span className="font-mono font-medium text-foreground">{net.rootIP}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Relationship Map */}
          <Card className="cyber-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Network className="h-4 w-4 text-primary" /> APK → Domain → IP → Certificate Relationship Map
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <svg viewBox="0 0 900 300" className="w-full min-w-[700px]" style={{ height: 300 }}>
                  <text x="80" y="25" textAnchor="middle" fill="hsl(var(--muted-foreground))" fontSize="10" fontWeight="600">APKs</text>
                  {[0,1,2,3,4,5].map(i => <rect key={i} x={30 + i * 20} y={35} width="14" height="14" rx="3" fill="#2563eb" fillOpacity="0.7" />)}
                  <text x="300" y="25" textAnchor="middle" fill="hsl(var(--muted-foreground))" fontSize="10" fontWeight="600">Domains</text>
                  {["secure-bank.com", "sms-api.net", "upi-verify.tk", "loan-app.in"].map((d, i) => (
                    <g key={d}><rect x={210} y={35 + i * 55} width="180" height="30" rx="6" fill="hsl(var(--muted))" stroke="hsl(var(--border))" /><text x={300} y={54 + i * 55} textAnchor="middle" fill="hsl(var(--foreground))" fontSize="9" fontFamily="monospace">{d}</text></g>
                  ))}
                  <text x="560" y="25" textAnchor="middle" fill="hsl(var(--muted-foreground))" fontSize="10" fontWeight="600">IPs</text>
                  {["185.199.108.x", "45.33.32.x", "104.21.x.x"].map((ip, i) => (
                    <g key={ip}><rect x={480} y={50 + i * 70} width="160" height="30" rx="6" fill="#ea580c" fillOpacity="0.1" stroke="#ea580c" strokeOpacity="0.3" /><text x={560} y={69 + i * 70} textAnchor="middle" fill="#ea580c" fontSize="9" fontFamily="monospace">{ip}</text></g>
                  ))}
                  <text x="790" y="25" textAnchor="middle" fill="hsl(var(--muted-foreground))" fontSize="10" fontWeight="600">Certificates</text>
                  {["CN=Debug", "CN=Release"].map((cert, i) => (
                    <g key={cert}><rect x={720} y={80 + i * 90} width="140" height="30" rx="6" fill="#dc2626" fillOpacity="0.1" stroke="#dc2626" strokeOpacity="0.3" /><text x={790} y={99 + i * 90} textAnchor="middle" fill="#dc2626" fontSize="9" fontFamily="monospace">{cert}</text></g>
                  ))}
                  <line x1="150" y1="42" x2="210" y2="50" stroke="hsl(var(--border))" strokeWidth="1" opacity="0.4" />
                  <line x1="150" y1="42" x2="210" y2="105" stroke="hsl(var(--border))" strokeWidth="1" opacity="0.4" />
                  <line x1="150" y1="42" x2="210" y2="160" stroke="hsl(var(--border))" strokeWidth="1" opacity="0.4" />
                  <line x1="150" y1="42" x2="210" y2="215" stroke="hsl(var(--border))" strokeWidth="1" opacity="0.4" />
                  <line x1="390" y1="50" x2="480" y2="65" stroke="#ea580c" strokeWidth="1" opacity="0.3" />
                  <line x1="390" y1="105" x2="480" y2="65" stroke="#ea580c" strokeWidth="1" opacity="0.3" />
                  <line x1="390" y1="160" x2="480" y2="135" stroke="#ea580c" strokeWidth="1" opacity="0.3" />
                  <line x1="390" y1="215" x2="480" y2="205" stroke="#ea580c" strokeWidth="1" opacity="0.3" />
                  <line x1="640" y1="65" x2="720" y2="95" stroke="#dc2626" strokeWidth="1" opacity="0.3" />
                  <line x1="640" y1="135" x2="720" y2="95" stroke="#dc2626" strokeWidth="1" opacity="0.3" />
                  <line x1="640" y1="205" x2="720" y2="170" stroke="#dc2626" strokeWidth="1" opacity="0.3" />
                </svg>
              </div>
              <p className="text-[10px] text-muted-foreground mt-2 text-center">Shared infrastructure indicates coordinated fraud campaigns across Karnataka districts</p>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "tree" && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3 overflow-x-auto rounded-xl border border-border bg-card">
            <div className="flex items-center gap-2 p-3 border-b border-border">
              <Button variant="ghost" size="sm" onClick={() => setExpandedCamps(new Set(campaigns.map(c => c.id)))} className="h-7 text-xs">Expand All</Button>
              <Button variant="ghost" size="sm" onClick={() => setExpandedCamps(new Set())} className="h-7 text-xs">Collapse All</Button>
              <div className="flex gap-1 ml-auto">
                <Button variant="ghost" size="sm" onClick={() => setZoom(z => Math.min(z + 0.15, 2))} className="h-7 w-7 p-0"><ZoomIn className="h-3.5 w-3.5" /></Button>
                <Button variant="ghost" size="sm" onClick={() => setZoom(z => Math.max(z - 0.15, 0.5))} className="h-7 w-7 p-0"><ZoomOut className="h-3.5 w-3.5" /></Button>
                <Button variant="ghost" size="sm" onClick={() => setZoom(1)} className="h-7 w-7 p-0"><Maximize2 className="h-3.5 w-3.5" /></Button>
                <span className="text-[10px] text-muted-foreground ml-1 self-center">{Math.round(zoom * 100)}%</span>
              </div>
            </div>
            <div className="overflow-auto" style={{ maxHeight: 520 }}>
              <svg viewBox="0 0 1000 500" style={{ width: 1000 * zoom, height: 500 * zoom, minWidth: "100%" }}>
                <g onClick={() => setSelectedNode({ type: "root" })} style={{ cursor: "pointer" }}>
                  <rect x={rootX - 85} y={rootY - 20} width="170" height="40" rx="20" fill="hsl(var(--primary))" fillOpacity="0.1" stroke="hsl(var(--primary))" strokeWidth="1.5" />
                  <text x={rootX} y={rootY + 5} textAnchor="middle" fill="hsl(var(--primary))" fontSize="11" fontWeight="bold">🛡️ THREAT INTELLIGENCE</text>
                </g>
                {campaigns.map((camp, ci) => {
                  const cx = campStartX + ci * campSpacing;
                  return <path key={`l-${camp.id}`} d={`M${rootX},${rootY + 20} C${rootX},${rootY + 50} ${cx},${campY - 50} ${cx},${campY - 24}`} stroke="hsl(var(--border))" strokeWidth="1.5" fill="none" opacity="0.4" />;
                })}
                {campaigns.map((camp, ci) => {
                  const cx = campStartX + ci * campSpacing;
                  const color = RC[camp.risk] || "#888";
                  const isExp = expandedCamps.has(camp.id);
                  const isSel = selectedNode?.type === "campaign" && selectedNode?.id === camp.id;
                  const members = camp.members.slice(0, 5);
                  const leafY = campY + 85;
                  const leafSp = Math.min(30, (campSpacing - 20) / Math.max(members.length, 1));
                  const leafStartX = cx - ((members.length - 1) * leafSp) / 2;
                  return (
                    <g key={camp.id}>
                      <g onClick={() => { toggleCamp(camp.id); setSelectedNode({ type: "campaign", ...camp }); }} style={{ cursor: "pointer" }}>
                        <rect x={cx - 55} y={campY - 22} width="110" height="44" rx="8" fill={color} fillOpacity={isSel ? 0.25 : 0.1} stroke={color} strokeWidth={isSel ? 2 : 1.5} />
                        <text x={cx} y={campY - 3} textAnchor="middle" fill={color} fontSize="9" fontWeight="bold" fontFamily="monospace">{camp.id}</text>
                        <text x={cx} y={campY + 12} textAnchor="middle" fill="hsl(var(--muted-foreground))" fontSize="8">{camp.members.length} APKs {isExp ? "▼" : "▶"}</text>
                      </g>
                      {isExp && members.map((apk, ai) => {
                        const lx = leafStartX + ai * leafSp;
                        const lColor = RC[apk.risk] || "#888";
                        const isApkSel = selectedNode?.type === "apk" && selectedNode?.id === apk.id;
                        return (
                          <g key={apk.id}>
                            <path d={`M${cx},${campY + 22} C${cx},${campY + 45} ${lx},${leafY - 30} ${lx},${leafY - 14}`} stroke={lColor} strokeWidth="1" fill="none" opacity="0.3" />
                            <g onClick={() => setSelectedNode({ type: "apk", ...apk })} style={{ cursor: "pointer" }}>
                              <circle cx={lx} cy={leafY} r={isApkSel ? 13 : 10} fill={lColor} fillOpacity={isApkSel ? 0.9 : 0.6} stroke={isApkSel ? "white" : "none"} strokeWidth={isApkSel ? 2 : 0} />
                              <text x={lx} y={leafY + 3.5} textAnchor="middle" fill="white" fontSize="8" fontWeight="bold">{apk.score}</text>
                            </g>
                          </g>
                        );
                      })}
                      {isExp && camp.members.length > 5 && <text x={cx} y={leafY + 40} textAnchor="middle" fill="hsl(var(--muted-foreground))" fontSize="8">+{camp.members.length - 5} more</text>}
                    </g>
                  );
                })}
                <g transform="translate(20, 470)">
                  {[{ l: "Critical", c: "#dc2626" }, { l: "High", c: "#ea580c" }, { l: "Medium", c: "#ca8a04" }, { l: "Low", c: "#16a34a" }].map((item, i) => (
                    <g key={item.l} transform={`translate(${i * 90}, 0)`}><circle cx="5" cy="5" r="4" fill={item.c} opacity="0.7" /><text x="14" y="9" fill="hsl(var(--muted-foreground))" fontSize="8">{item.l}</text></g>
                  ))}
                </g>
              </svg>
            </div>
          </div>
          <div>
            <Card className="sticky top-6">
              <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold flex items-center gap-2"><Eye className="h-4 w-4" /> {selectedNode ? "Node Details" : "Select a Node"}</CardTitle></CardHeader>
              <CardContent>
                {selectedNode?.type === "campaign" ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2"><div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: RC[selectedNode.risk] + "15" }}><Users className="h-4 w-4" style={{ color: RC[selectedNode.risk] }} /></div><div><p className="font-semibold text-sm">{selectedNode.id}</p><Badge style={{ backgroundColor: RC[selectedNode.risk] + "15", color: RC[selectedNode.risk] }} className="text-[9px]">{selectedNode.risk}</Badge></div></div>
                    <div className="space-y-1.5 pt-2 border-t border-border text-xs">
                      <div className="flex justify-between"><span className="text-muted-foreground">Samples</span><span className="font-bold">{selectedNode.members.length}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Threats</span><span className="text-right max-w-[120px] truncate">{selectedNode.threats.join(", ")}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Malicious</span><span className="font-bold text-red-600">{selectedNode.members.filter((m: any) => m.verdict === "MALICIOUS").length}</span></div>
                    </div>
                  </div>
                ) : selectedNode?.type === "apk" ? (
                  <div className="space-y-3">
                    <p className="font-semibold text-xs truncate">{selectedNode.name}</p>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between"><span className="text-muted-foreground">Risk</span><span className="font-bold" style={{ color: RC[selectedNode.risk] }}>{selectedNode.score}/100</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Verdict</span><span>{selectedNode.verdict}</span></div>
                    </div>
                    <Button variant="outline" size="sm" className="w-full text-xs" asChild><Link href={`/investigations/${selectedNode.id}`}><ExternalLink className="h-3 w-3 mr-1" /> Full Report</Link></Button>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground"><Network className="h-8 w-8 mx-auto mb-2 opacity-20" /><p className="text-xs">Click any node</p></div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
