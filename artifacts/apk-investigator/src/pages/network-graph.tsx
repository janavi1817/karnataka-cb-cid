import React, { useState, useMemo } from "react";
import { Link } from "wouter";
import { useListInvestigations, getListInvestigationsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Network, FileCode2, Users, ExternalLink, Eye, ShieldAlert } from "lucide-react";

const RISK_COLOR: Record<string, string> = { Critical: "#ef4444", High: "#f97316", Medium: "#eab308", Low: "#22c55e" };

export default function NetworkGraph() {
  const { data: investigations, isLoading } = useListInvestigations({}, { query: { queryKey: getListInvestigationsQueryKey({}) } });
  const [selectedNode, setSelectedNode] = useState<any>(null);

  const { campaigns, stats } = useMemo(() => {
    const inv = Array.isArray(investigations) ? investigations : [];
    const campMap = new Map<string, { id: string; risk: string; threats: string[]; members: any[] }>();
    for (const i of inv) {
      if (!i.clusterId) continue;
      let c = campMap.get(i.clusterId);
      if (!c) { c = { id: i.clusterId, risk: "Low", threats: [], members: [] }; campMap.set(i.clusterId, c); }
      c.members.push({ id: i.id, name: i.sampleName, risk: i.riskLevel, score: i.riskScore, verdict: i.verdict, threat: i.primaryThreatType, sha: i.sha256?.slice(0, 12) + "..." });
      if (!c.threats.includes(i.primaryThreatType)) c.threats.push(i.primaryThreatType);
      const rank: Record<string, number> = { Critical: 4, High: 3, Medium: 2, Low: 1 };
      if ((rank[i.riskLevel] || 0) > (rank[c.risk] || 0)) c.risk = i.riskLevel;
    }
    return {
      campaigns: [...campMap.values()].sort((a, b) => b.members.length - a.members.length).slice(0, 6),
      stats: { total: inv.length, malicious: inv.filter(i => i.verdict === "MALICIOUS").length, campaigns: campMap.size },
    };
  }, [investigations]);

  if (isLoading) return <div className="p-8 space-y-4"><Skeleton className="h-10 w-64" /><Skeleton className="h-[600px]" /></div>;

  // Layout calculations for the decision tree
  const rootX = 500;
  const rootY = 40;
  const campSpacing = 160;
  const campStartX = rootX - ((campaigns.length - 1) * campSpacing) / 2;
  const campY = 140;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-mono uppercase tracking-tight flex items-center gap-2">
          <Network className="h-6 w-6 text-primary" /> Fraud Decision Tree
        </h1>
        <p className="text-muted-foreground text-sm mt-1">ML-driven decision tree showing fraud campaign clusters and their APK samples.</p>
      </div>

      {/* Stats */}
      <div className="flex gap-4 text-sm font-mono">
        <span>Total: <strong className="text-blue-400">{stats.total}</strong></span>
        <span>Malicious: <strong className="text-red-400">{stats.malicious}</strong></span>
        <span>Campaigns: <strong className="text-yellow-400">{stats.campaigns}</strong></span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Decision Tree SVG */}
        <div className="lg:col-span-3 overflow-x-auto">
          <svg viewBox="0 0 1000 520" className="w-full min-w-[800px]" style={{ height: 500 }}>
            {/* Root node */}
            <rect x={rootX - 80} y={rootY - 18} width="160" height="36" rx="18" fill="var(--color-primary, #3b82f6)" fillOpacity="0.15" stroke="var(--color-primary, #3b82f6)" strokeWidth="2" />
            <text x={rootX} y={rootY + 5} textAnchor="middle" fill="var(--color-primary, #3b82f6)" fontSize="12" fontWeight="bold" fontFamily="monospace">THREAT INTELLIGENCE</text>

            {/* Lines from root to campaigns */}
            {campaigns.map((camp, ci) => {
              const cx = campStartX + ci * campSpacing;
              return <line key={`root-${camp.id}`} x1={rootX} y1={rootY + 18} x2={cx} y2={campY - 22} stroke="var(--color-border, #334155)" strokeWidth="1.5" strokeDasharray="4 2" />;
            })}

            {/* Campaign nodes */}
            {campaigns.map((camp, ci) => {
              const cx = campStartX + ci * campSpacing;
              const color = RISK_COLOR[camp.risk] || "#888";
              const isSelected = selectedNode?.type === "campaign" && selectedNode?.id === camp.id;
              const members = camp.members.slice(0, 4);
              const leafY = campY + 90;
              const leafSpacing = 35;
              const leafStartX = cx - ((members.length - 1) * leafSpacing) / 2;

              return (
                <g key={camp.id}>
                  {/* Campaign node */}
                  <g onClick={() => setSelectedNode({ type: "campaign", ...camp })} style={{ cursor: "pointer" }}>
                    <rect x={cx - 55} y={campY - 22} width="110" height="44" rx="8" fill={color} fillOpacity={isSelected ? 0.3 : 0.12} stroke={isSelected ? "white" : color} strokeWidth={isSelected ? 2 : 1.5} />
                    <text x={cx} y={campY - 2} textAnchor="middle" fill={color} fontSize="10" fontWeight="bold" fontFamily="monospace">{camp.id}</text>
                    <text x={cx} y={campY + 12} textAnchor="middle" fill="var(--color-muted-foreground, #94a3b8)" fontSize="9" fontFamily="monospace">{camp.members.length} APKs</text>
                  </g>

                  {/* Lines from campaign to APK leaves */}
                  {members.map((apk, ai) => {
                    const lx = leafStartX + ai * leafSpacing;
                    return <line key={`${camp.id}-${apk.id}`} x1={cx} y1={campY + 22} x2={lx} y2={leafY - 14} stroke={RISK_COLOR[apk.risk] || "#888"} strokeWidth="1" opacity="0.5" />;
                  })}

                  {/* APK leaf nodes */}
                  {members.map((apk, ai) => {
                    const lx = leafStartX + ai * leafSpacing;
                    const lColor = RISK_COLOR[apk.risk] || "#888";
                    const isApkSel = selectedNode?.type === "apk" && selectedNode?.id === apk.id;
                    return (
                      <g key={apk.id} onClick={() => setSelectedNode({ type: "apk", ...apk })} style={{ cursor: "pointer" }}>
                        <circle cx={lx} cy={leafY} r={isApkSel ? 15 : 12} fill={lColor} fillOpacity={isApkSel ? 0.9 : 0.7} stroke={isApkSel ? "white" : "none"} strokeWidth={isApkSel ? 2 : 0} />
                        <text x={lx} y={leafY + 4} textAnchor="middle" fill="white" fontSize="8" fontWeight="bold" fontFamily="monospace">{apk.score}</text>
                        {/* Verdict label below */}
                        <text x={lx} y={leafY + 28} textAnchor="middle" fill={lColor} fontSize="7" fontFamily="monospace" opacity="0.8">
                          {apk.verdict === "MALICIOUS" ? "MAL" : apk.verdict === "SUSPICIOUS" ? "SUS" : "CLN"}
                        </text>
                      </g>
                    );
                  })}

                  {/* "+N more" indicator */}
                  {camp.members.length > 4 && (
                    <text x={cx} y={leafY + 50} textAnchor="middle" fill="var(--color-muted-foreground)" fontSize="9" fontFamily="monospace">+{camp.members.length - 4} more</text>
                  )}
                </g>
              );
            })}

            {/* Legend */}
            <g transform="translate(20, 460)">
              {[{ l: "Critical", c: "#ef4444" }, { l: "High", c: "#f97316" }, { l: "Medium", c: "#eab308" }, { l: "Low", c: "#22c55e" }].map((item, i) => (
                <g key={item.l} transform={`translate(${i * 100}, 0)`}>
                  <circle cx="6" cy="6" r="5" fill={item.c} opacity="0.7" />
                  <text x="16" y="10" fill="var(--color-muted-foreground)" fontSize="9" fontFamily="monospace">{item.l}</text>
                </g>
              ))}
            </g>
          </svg>
        </div>

        {/* Inspector panel */}
        <div>
          <Card className="sticky top-6">
            <CardHeader className="pb-3"><CardTitle className="text-sm font-mono uppercase flex items-center gap-2"><Eye className="h-4 w-4" /> {selectedNode ? "Node Details" : "Select a Node"}</CardTitle></CardHeader>
            <CardContent>
              {selectedNode?.type === "campaign" ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: RISK_COLOR[selectedNode.risk] + "20", border: `2px solid ${RISK_COLOR[selectedNode.risk]}` }}>
                      <Users className="h-4 w-4" style={{ color: RISK_COLOR[selectedNode.risk] }} />
                    </div>
                    <div>
                      <p className="font-mono font-bold text-sm">{selectedNode.id}</p>
                      <Badge className={`text-[9px]`} style={{ backgroundColor: RISK_COLOR[selectedNode.risk] + "20", color: RISK_COLOR[selectedNode.risk], borderColor: RISK_COLOR[selectedNode.risk] + "40" }}>{selectedNode.risk}</Badge>
                    </div>
                  </div>
                  <div className="space-y-1.5 pt-2 border-t border-border/30 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground text-xs">Samples</span><span className="font-mono font-bold">{selectedNode.members.length}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground text-xs">Threats</span><span className="font-mono text-xs text-right max-w-[120px] truncate">{selectedNode.threats.join(", ")}</span></div>
                  </div>
                </div>
              ) : selectedNode?.type === "apk" ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: RISK_COLOR[selectedNode.risk] + "20", border: `2px solid ${RISK_COLOR[selectedNode.risk]}` }}>
                      <FileCode2 className="h-4 w-4" style={{ color: RISK_COLOR[selectedNode.risk] }} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono font-bold text-xs truncate">{selectedNode.name}</p>
                      <Badge variant="outline" className={`text-[8px] ${selectedNode.verdict === "MALICIOUS" ? "border-red-500/40 text-red-400" : "border-green-500/40 text-green-400"}`}>{selectedNode.verdict}</Badge>
                    </div>
                  </div>
                  <div className="space-y-1.5 pt-2 border-t border-border/30 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground text-xs">Risk</span><span className="font-mono font-bold" style={{ color: RISK_COLOR[selectedNode.risk] }}>{selectedNode.score}/100</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground text-xs">Threat</span><span className="font-mono text-xs">{selectedNode.threat}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground text-xs">SHA256</span><span className="font-mono text-[10px]">{selectedNode.sha}</span></div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-muted overflow-hidden"><div className="h-full rounded-full" style={{ width: `${selectedNode.score}%`, backgroundColor: RISK_COLOR[selectedNode.risk] }} /></div>
                  <Button variant="outline" size="sm" className="w-full" asChild><Link href={`/investigations/${selectedNode.id}`}><ExternalLink className="h-3 w-3 mr-2" /> Full Report</Link></Button>
                </div>
              ) : (
                <div className="text-center py-10 text-muted-foreground"><Network className="h-10 w-10 mx-auto mb-3 opacity-20" /><p className="text-sm">Click any node in the tree</p></div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
