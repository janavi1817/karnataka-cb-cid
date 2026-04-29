import React, { useState, useMemo } from "react";
import { Link } from "wouter";
import { useListInvestigations, getListInvestigationsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Network, FileCode2, Users, ExternalLink, Eye, ShieldAlert, ZoomIn, ZoomOut, Maximize2 } from "lucide-react";

const RC: Record<string, string> = { Critical: "#ef4444", High: "#f97316", Medium: "#eab308", Low: "#22c55e" };

export default function NetworkGraph() {
  const { data: investigations, isLoading } = useListInvestigations({}, { query: { queryKey: getListInvestigationsQueryKey({}) } });
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [expandedCamps, setExpandedCamps] = useState<Set<string>>(new Set());
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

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

  if (isLoading) return <div className="p-8 space-y-4"><Skeleton className="h-10 w-64" /><Skeleton className="h-[600px]" /></div>;

  const rootX = 500, rootY = 35;
  const campSpacing = Math.min(140, 900 / Math.max(campaigns.length, 1));
  const campStartX = rootX - ((campaigns.length - 1) * campSpacing) / 2;
  const campY = 130;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-mono uppercase tracking-tight flex items-center gap-2"><Network className="h-6 w-6 text-primary" /> Fraud Decision Tree</h1>
          <p className="text-muted-foreground text-sm mt-1">Interactive ML decision tree — click campaigns to expand, click nodes for details.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setExpandedCamps(new Set(campaigns.map(c => c.id)))} className="text-xs">Expand All</Button>
          <Button variant="outline" size="sm" onClick={() => setExpandedCamps(new Set())} className="text-xs">Collapse All</Button>
        </div>
      </div>

      <div className="flex gap-4 text-sm font-mono">
        <span>Samples: <strong className="text-blue-400">{stats.total}</strong></span>
        <span>Malicious: <strong className="text-red-400">{stats.malicious}</strong></span>
        <span>Campaigns: <strong className="text-yellow-400">{stats.campaigns}</strong></span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 overflow-x-auto rounded-xl border border-border/50 bg-muted/5">
          {/* Zoom controls */}
          <div className="flex gap-1 p-2 border-b border-border/30">
            <Button variant="ghost" size="sm" onClick={() => setZoom(z => Math.min(z + 0.15, 2))} className="h-7 w-7 p-0"><ZoomIn className="h-3.5 w-3.5" /></Button>
            <Button variant="ghost" size="sm" onClick={() => setZoom(z => Math.max(z - 0.15, 0.5))} className="h-7 w-7 p-0"><ZoomOut className="h-3.5 w-3.5" /></Button>
            <Button variant="ghost" size="sm" onClick={() => setZoom(1)} className="h-7 w-7 p-0"><Maximize2 className="h-3.5 w-3.5" /></Button>
            <span className="text-[10px] text-muted-foreground font-mono ml-2 self-center">{Math.round(zoom * 100)}%</span>
          </div>

          <div className="overflow-auto" style={{ maxHeight: 520 }}>
            <svg viewBox="0 0 1000 500" style={{ width: 1000 * zoom, height: 500 * zoom, minWidth: "100%" }} className="transition-all duration-300">
              <defs>
                <filter id="glow"><feGaussianBlur stdDeviation="3" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
              </defs>

              {/* Root node */}
              <g onClick={() => setSelectedNode({ type: "root" })} style={{ cursor: "pointer" }} onMouseEnter={() => setHoveredNode("root")} onMouseLeave={() => setHoveredNode(null)}>
                <rect x={rootX - 85} y={rootY - 20} width="170" height="40" rx="20" fill="var(--color-primary, #3b82f6)" fillOpacity={hoveredNode === "root" ? 0.25 : 0.15} stroke="var(--color-primary, #3b82f6)" strokeWidth={hoveredNode === "root" ? 2.5 : 2} className="transition-all duration-200" />
                <text x={rootX} y={rootY + 5} textAnchor="middle" fill="var(--color-primary, #3b82f6)" fontSize="11" fontWeight="bold" fontFamily="monospace">🛡️ THREAT INTELLIGENCE</text>
              </g>

              {/* Root → Campaign lines */}
              {campaigns.map((camp, ci) => {
                const cx = campStartX + ci * campSpacing;
                return <path key={`l-${camp.id}`} d={`M${rootX},${rootY + 20} C${rootX},${rootY + 50} ${cx},${campY - 50} ${cx},${campY - 24}`} stroke="var(--color-border, #334155)" strokeWidth="1.5" fill="none" opacity="0.5" className="transition-all duration-500" />;
              })}

              {/* Campaign nodes */}
              {campaigns.map((camp, ci) => {
                const cx = campStartX + ci * campSpacing;
                const color = RC[camp.risk] || "#888";
                const isExp = expandedCamps.has(camp.id);
                const isSel = selectedNode?.type === "campaign" && selectedNode?.id === camp.id;
                const isHov = hoveredNode === camp.id;
                const members = camp.members.slice(0, 5);
                const leafY = campY + 85;
                const leafSp = Math.min(30, (campSpacing - 20) / Math.max(members.length, 1));
                const leafStartX = cx - ((members.length - 1) * leafSp) / 2;

                return (
                  <g key={camp.id}>
                    {/* Campaign box */}
                    <g onClick={() => { toggleCamp(camp.id); setSelectedNode({ type: "campaign", ...camp }); }} style={{ cursor: "pointer" }} onMouseEnter={() => setHoveredNode(camp.id)} onMouseLeave={() => setHoveredNode(null)}>
                      {/* Glow on hover */}
                      {(isHov || isSel) && <rect x={cx - 58} y={campY - 25} width="116" height="50" rx="10" fill={color} fillOpacity="0.08" filter="url(#glow)" />}
                      <rect x={cx - 55} y={campY - 22} width="110" height="44" rx="8" fill={color} fillOpacity={isSel ? 0.3 : isHov ? 0.2 : 0.12} stroke={isSel ? "white" : color} strokeWidth={isSel ? 2.5 : isHov ? 2 : 1.5} className="transition-all duration-200" />
                      <text x={cx} y={campY - 3} textAnchor="middle" fill={color} fontSize="9" fontWeight="bold" fontFamily="monospace">{camp.id}</text>
                      <text x={cx} y={campY + 12} textAnchor="middle" fill="var(--color-muted-foreground, #94a3b8)" fontSize="8" fontFamily="monospace">{camp.members.length} APKs {isExp ? "▼" : "▶"}</text>
                    </g>

                    {/* Expanded: lines + leaf nodes */}
                    {isExp && members.map((apk, ai) => {
                      const lx = leafStartX + ai * leafSp;
                      const lColor = RC[apk.risk] || "#888";
                      const isApkSel = selectedNode?.type === "apk" && selectedNode?.id === apk.id;
                      const isApkHov = hoveredNode === `apk-${apk.id}`;
                      return (
                        <g key={apk.id}>
                          {/* Connector line */}
                          <path d={`M${cx},${campY + 22} C${cx},${campY + 45} ${lx},${leafY - 30} ${lx},${leafY - 14}`} stroke={lColor} strokeWidth="1" fill="none" opacity="0.4" className="transition-all duration-500" />
                          {/* APK circle */}
                          <g onClick={() => setSelectedNode({ type: "apk", ...apk })} style={{ cursor: "pointer" }} onMouseEnter={() => setHoveredNode(`apk-${apk.id}`)} onMouseLeave={() => setHoveredNode(null)}>
                            {(isApkHov || isApkSel) && <circle cx={lx} cy={leafY} r="17" fill={lColor} fillOpacity="0.15" filter="url(#glow)" />}
                            <circle cx={lx} cy={leafY} r={isApkSel ? 14 : isApkHov ? 13 : 11} fill={lColor} fillOpacity={isApkSel ? 0.95 : 0.7} stroke={isApkSel ? "white" : "none"} strokeWidth={isApkSel ? 2 : 0} className="transition-all duration-200" />
                            <text x={lx} y={leafY + 4} textAnchor="middle" fill="white" fontSize="8" fontWeight="bold" fontFamily="monospace">{apk.score}</text>
                            <text x={lx} y={leafY + 26} textAnchor="middle" fill={lColor} fontSize="7" fontFamily="monospace" opacity="0.7">{apk.verdict === "MALICIOUS" ? "MAL" : apk.verdict === "SUSPICIOUS" ? "SUS" : "CLN"}</text>
                          </g>
                        </g>
                      );
                    })}
                    {isExp && camp.members.length > 5 && (
                      <text x={cx} y={leafY + 45} textAnchor="middle" fill="var(--color-muted-foreground)" fontSize="8" fontFamily="monospace">+{camp.members.length - 5} more</text>
                    )}
                  </g>
                );
              })}

              {/* Legend */}
              <g transform="translate(20, 470)">
                {[{ l: "Critical", c: "#ef4444" }, { l: "High", c: "#f97316" }, { l: "Medium", c: "#eab308" }, { l: "Low", c: "#22c55e" }].map((item, i) => (
                  <g key={item.l} transform={`translate(${i * 90}, 0)`}><circle cx="5" cy="5" r="4" fill={item.c} opacity="0.7" /><text x="14" y="9" fill="var(--color-muted-foreground)" fontSize="8" fontFamily="monospace">{item.l}</text></g>
                ))}
                <text x="400" y="9" fill="var(--color-muted-foreground)" fontSize="8" fontFamily="monospace">Click campaign to expand • Click node for details</text>
              </g>
            </svg>
          </div>

          {/* Tree Conclusion */}
          <div className="p-4 border-t border-border/30 bg-muted/10">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldAlert className="h-4 w-4 text-primary" />
              </div>
              <div className="space-y-2 flex-1">
                <h3 className="font-mono text-sm font-bold uppercase">Decision Tree Conclusion</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/20">
                    <div className="text-lg font-bold font-mono text-red-400">{stats.malicious}</div>
                    <div className="text-[9px] text-muted-foreground uppercase">Malicious APKs</div>
                  </div>
                  <div className="p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                    <div className="text-lg font-bold font-mono text-yellow-400">{campaigns.length}</div>
                    <div className="text-[9px] text-muted-foreground uppercase">Active Campaigns</div>
                  </div>
                  <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20">
                    <div className="text-lg font-bold font-mono text-blue-400">{stats.total}</div>
                    <div className="text-[9px] text-muted-foreground uppercase">Total Analyzed</div>
                  </div>
                  <div className="p-2 rounded-lg bg-green-500/10 border border-green-500/20">
                    <div className="text-lg font-bold font-mono text-green-400">{stats.total - stats.malicious}</div>
                    <div className="text-[9px] text-muted-foreground uppercase">Clean Samples</div>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  The ML ensemble (RandomForest + GradientBoosting) identified <strong className="text-red-400">{stats.malicious}</strong> malicious samples across <strong className="text-yellow-400">{campaigns.length}</strong> campaign clusters.
                  {campaigns.length > 0 && <> The largest cluster <strong className="text-foreground">{campaigns[0]?.id}</strong> contains {campaigns[0]?.members.length} linked APKs with {campaigns[0]?.risk} risk level. </>}
                  Recommended action: prioritize Critical and High risk campaigns for immediate investigation and domain takedown.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Inspector */}
        <div>
          <Card className="sticky top-6">
            <CardHeader className="pb-3"><CardTitle className="text-sm font-mono uppercase flex items-center gap-2"><Eye className="h-4 w-4" /> {selectedNode ? "Node Details" : "Select a Node"}</CardTitle></CardHeader>
            <CardContent>
              {selectedNode?.type === "campaign" ? (
                <div className="space-y-3 animate-slide-up">
                  <div className="flex items-center gap-2"><div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: RC[selectedNode.risk] + "20", border: `2px solid ${RC[selectedNode.risk]}` }}><Users className="h-4 w-4" style={{ color: RC[selectedNode.risk] }} /></div><div><p className="font-mono font-bold text-sm">{selectedNode.id}</p><Badge style={{ backgroundColor: RC[selectedNode.risk] + "20", color: RC[selectedNode.risk] }} className="text-[9px]">{selectedNode.risk}</Badge></div></div>
                  <div className="space-y-1.5 pt-2 border-t border-border/30 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground text-xs">Samples</span><span className="font-mono font-bold">{selectedNode.members.length}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground text-xs">Threats</span><span className="font-mono text-xs text-right max-w-[120px] truncate">{selectedNode.threats.join(", ")}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground text-xs">Malicious</span><span className="font-mono font-bold text-red-400">{selectedNode.members.filter((m: any) => m.verdict === "MALICIOUS").length}</span></div>
                  </div>
                </div>
              ) : selectedNode?.type === "apk" ? (
                <div className="space-y-3 animate-slide-up">
                  <div className="flex items-center gap-2"><div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: RC[selectedNode.risk] + "20", border: `2px solid ${RC[selectedNode.risk]}` }}><FileCode2 className="h-4 w-4" style={{ color: RC[selectedNode.risk] }} /></div><div className="min-w-0"><p className="font-mono font-bold text-xs truncate">{selectedNode.name}</p><Badge variant="outline" className={`text-[8px] ${selectedNode.verdict === "MALICIOUS" ? "border-red-500/40 text-red-400" : "border-green-500/40 text-green-400"}`}>{selectedNode.verdict}</Badge></div></div>
                  <div className="space-y-1.5 pt-2 border-t border-border/30 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground text-xs">Risk</span><span className="font-mono font-bold" style={{ color: RC[selectedNode.risk] }}>{selectedNode.score}/100</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground text-xs">Threat</span><span className="font-mono text-xs">{selectedNode.threat}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground text-xs">SHA256</span><span className="font-mono text-[10px]">{selectedNode.sha}</span></div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-muted overflow-hidden"><div className="h-full rounded-full" style={{ width: `${selectedNode.score}%`, backgroundColor: RC[selectedNode.risk] }} /></div>
                  <Button variant="outline" size="sm" className="w-full" asChild><Link href={`/investigations/${selectedNode.id}`}><ExternalLink className="h-3 w-3 mr-2" /> Full Report</Link></Button>
                </div>
              ) : selectedNode?.type === "root" ? (
                <div className="space-y-2 animate-slide-up">
                  <div className="flex items-center gap-2"><ShieldAlert className="h-5 w-5 text-primary" /><span className="font-mono font-bold">Root Node</span></div>
                  <div className="text-xs text-muted-foreground">This is the threat intelligence root. All campaign clusters branch from here.</div>
                  <div className="space-y-1 pt-2 border-t border-border/30">
                    <div className="flex justify-between text-sm"><span className="text-muted-foreground text-xs">Total Samples</span><span className="font-mono font-bold">{stats.total}</span></div>
                    <div className="flex justify-between text-sm"><span className="text-muted-foreground text-xs">Campaigns</span><span className="font-mono font-bold">{stats.campaigns}</span></div>
                  </div>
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
