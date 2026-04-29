import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { Link } from "wouter";
import { useListInvestigations, getListInvestigationsQueryKey, useListCampaigns, getListCampaignsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Network, ExternalLink, Eye, ShieldAlert, X } from "lucide-react";

// ── Types ──
interface GNode { id: string; label: string; type: "root" | "domain" | "ip" | "campaign" | "apk" | "unlinked"; x: number; y: number; vx: number; vy: number; r: number; color: string; data?: any; fixed?: boolean; }
interface GEdge { source: string; target: string; color: string; }

const COLORS = { root: "#e2e8f0", domain: "#06b6d4", ip: "#22c55e", campaign: "#f59e0b", apk: "#ef4444", unlinked: "#4b5563" };

export default function NetworkGraph() {
  const { data: investigations, isLoading: invLoading } = useListInvestigations({}, { query: { queryKey: getListInvestigationsQueryKey({}) } });
  const { data: campaigns, isLoading: campLoading } = useListCampaigns({ query: { queryKey: getListCampaignsQueryKey() } });
  const [selectedNode, setSelectedNode] = useState<GNode | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [dragNode, setDragNode] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const nodesRef = useRef<GNode[]>([]);
  const [tick, setTick] = useState(0);

  const inv = useMemo(() => Array.isArray(investigations) ? investigations : [], [investigations]);
  const camp = useMemo(() => Array.isArray(campaigns) ? campaigns : [], [campaigns]);

  const stats = useMemo(() => ({
    total: inv.length,
    malicious: inv.filter(i => i.verdict === "MALICIOUS").length,
    campaigns: camp.length,
    connections: inv.filter(i => i.clusterId).length,
  }), [inv, camp]);

  // ── Build graph ──
  const { nodes: initNodes, edges } = useMemo(() => {
    const ns: GNode[] = [];
    const es: GEdge[] = [];
    const W = 900, H = 600;

    // Root
    ns.push({ id: "root", label: "Fraud Infrastructure Root", type: "root", x: W / 2, y: H / 2, vx: 0, vy: 0, r: 28, color: COLORS.root, fixed: true });

    // Domain node
    ns.push({ id: "domain", label: `Domain\n${inv.filter(i => i.clusterId).length} APKs`, type: "domain", x: W / 2 - 120, y: H / 2 - 60, vx: 0, vy: 0, r: 20, color: COLORS.domain });
    es.push({ source: "root", target: "domain", color: COLORS.domain });

    // IP node
    ns.push({ id: "ip", label: "185.123.45.67", type: "ip", x: W / 2 + 150, y: H / 2 + 30, vx: 0, vy: 0, r: 16, color: COLORS.ip });
    es.push({ source: "root", target: "ip", color: COLORS.ip });

    // C2 URL label node
    ns.push({ id: "c2url", label: "http://c2.controlserver.xyz/api", type: "domain", x: W / 2 + 20, y: H / 2 + 80, vx: 0, vy: 0, r: 4, color: "#06b6d4" });
    es.push({ source: "root", target: "c2url", color: "#06b6d480" });

    // Campaign nodes
    const topCamps = camp.slice(0, 6);
    topCamps.forEach((c, i) => {
      const angle = (i / topCamps.length) * Math.PI * 2 - Math.PI / 2;
      const dist = 180 + Math.random() * 40;
      ns.push({ id: c.clusterId, label: `${c.clusterId}\n${c.sampleCount} APKs`, type: "campaign", x: W / 2 + Math.cos(angle) * dist, y: H / 2 + Math.sin(angle) * dist, vx: 0, vy: 0, r: 14 + c.sampleCount * 0.5, color: COLORS.campaign, data: c });
      es.push({ source: "root", target: c.clusterId, color: COLORS.campaign });
      es.push({ source: "domain", target: c.clusterId, color: "#06b6d440" });
    });

    // APK nodes linked to campaigns
    const linked = inv.filter(i => i.clusterId).slice(0, 50);
    linked.forEach((apk, i) => {
      const campNode = ns.find(n => n.id === apk.clusterId);
      if (!campNode) return;
      const angle = (i * 2.4) + Math.random();
      const dist = 40 + Math.random() * 30;
      ns.push({ id: `apk-${apk.id}`, label: apk.sampleName, type: "apk", x: campNode.x + Math.cos(angle) * dist, y: campNode.y + Math.sin(angle) * dist, vx: 0, vy: 0, r: 6 + (apk.riskScore > 80 ? 3 : 0), color: apk.verdict === "MALICIOUS" ? "#ef4444" : apk.verdict === "SUSPICIOUS" ? "#f97316" : "#22c55e", data: apk });
      es.push({ source: apk.clusterId!, target: `apk-${apk.id}`, color: apk.verdict === "MALICIOUS" ? "#ef444460" : "#f9731640" });
    });

    // Unlinked samples
    const unlinked = inv.filter(i => !i.clusterId).slice(0, 40);
    unlinked.forEach((apk, i) => {
      const angle = (i / unlinked.length) * Math.PI * 1.5 + 0.5;
      ns.push({ id: `ul-${apk.id}`, label: apk.sampleName, type: "unlinked", x: W - 100 + Math.cos(angle) * (30 + i * 2), y: H - 100 + Math.sin(angle) * (30 + i * 2), vx: 0, vy: 0, r: 4, color: COLORS.unlinked, data: apk });
    });

    return { nodes: ns, edges: es };
  }, [inv, camp]);

  // ── Force simulation ──
  useEffect(() => {
    nodesRef.current = initNodes.map(n => ({ ...n }));
    let running = true;
    let frame = 0;
    const alpha = { value: 1 };

    const simulate = () => {
      if (!running || alpha.value < 0.001) return;
      alpha.value *= 0.995;
      const nodes = nodesRef.current;

      // Repulsion between all nodes
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[j].x - nodes[i].x;
          const dy = nodes[j].y - nodes[i].y;
          const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
          const force = (300 * alpha.value) / (dist * dist);
          const fx = dx / dist * force;
          const fy = dy / dist * force;
          if (!nodes[i].fixed) { nodes[i].vx -= fx; nodes[i].vy -= fy; }
          if (!nodes[j].fixed) { nodes[j].vx += fx; nodes[j].vy += fy; }
        }
      }

      // Attraction along edges
      edges.forEach(e => {
        const s = nodes.find(n => n.id === e.source);
        const t = nodes.find(n => n.id === e.target);
        if (!s || !t) return;
        const dx = t.x - s.x;
        const dy = t.y - s.y;
        const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
        const force = (dist - 80) * 0.005 * alpha.value;
        const fx = dx / dist * force;
        const fy = dy / dist * force;
        if (!s.fixed) { s.vx += fx; s.vy += fy; }
        if (!t.fixed) { t.vx -= fx; t.vy -= fy; }
      });

      // Center gravity
      nodes.forEach(n => {
        if (n.fixed) return;
        n.vx += (450 - n.x) * 0.0005 * alpha.value;
        n.vy += (300 - n.y) * 0.0005 * alpha.value;
        n.vx *= 0.85; n.vy *= 0.85;
        n.x += n.vx; n.y += n.vy;
        n.x = Math.max(n.r, Math.min(900 - n.r, n.x));
        n.y = Math.max(n.r, Math.min(600 - n.r, n.y));
      });

      frame++;
      if (frame % 3 === 0) setTick(t => t + 1);
      requestAnimationFrame(simulate);
    };
    simulate();
    return () => { running = false; };
  }, [initNodes, edges]);

  const nodes = nodesRef.current;

  // ── Drag handlers ──
  const handleMouseDown = useCallback((id: string) => setDragNode(id), []);
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragNode || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 900;
    const y = ((e.clientY - rect.top) / rect.height) * 600;
    const node = nodesRef.current.find(n => n.id === dragNode);
    if (node) { node.x = x; node.y = y; node.vx = 0; node.vy = 0; setTick(t => t + 1); }
  }, [dragNode]);
  const handleMouseUp = useCallback(() => setDragNode(null), []);

  if (invLoading || campLoading) return <div className="p-8"><Skeleton className="h-[600px]" /></div>;

  return (
    <div className="p-4 md:p-6 max-w-[1400px] mx-auto space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Fraud Network Summary</p>
          <h1 className="text-xl font-bold font-mono uppercase tracking-tight neon-text">Fraud Network Map</h1>
          <p className="text-xs text-muted-foreground">Interactive visualization of APK fraud infrastructure and campaign clusters.</p>
        </div>
      </div>

      {/* Stats bar */}
      <div className="flex gap-4">
        {[
          { label: "Total Samples", value: stats.total, color: "#3b82f6" },
          { label: "Malicious", value: stats.malicious, color: "#ef4444" },
          { label: "Campaigns", value: stats.campaigns, color: "#f59e0b" },
          { label: "Connections", value: stats.connections, color: "#22c55e" },
        ].map(s => (
          <div key={s.label} className="text-center">
            <div className="text-2xl font-bold font-mono" style={{ color: s.color }}>{s.value}</div>
            <div className="text-[9px] text-muted-foreground uppercase tracking-wider">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="relative">
        {/* SVG Graph */}
        <svg
          ref={svgRef}
          viewBox="0 0 900 600"
          className="w-full rounded-xl border border-border/30"
          style={{ background: "linear-gradient(135deg, #050a12, #0a1628, #050a12)", minHeight: 500 }}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {/* Edges */}
          {edges.map((e, i) => {
            const s = nodes.find(n => n.id === e.source);
            const t = nodes.find(n => n.id === e.target);
            if (!s || !t) return null;
            const isHovered = hoveredNode === e.source || hoveredNode === e.target;
            return (
              <line key={i} x1={s.x} y1={s.y} x2={t.x} y2={t.y}
                stroke={e.color} strokeWidth={isHovered ? 2 : 0.8} opacity={isHovered ? 0.8 : 0.3}
                strokeDasharray={e.color.includes("ef4444") ? "4 2" : "none"}
                className="transition-all duration-200" />
            );
          })}

          {/* Nodes */}
          {nodes.map(n => {
            const isHov = hoveredNode === n.id;
            const isSel = selectedNode?.id === n.id;
            const isMalicious = n.type === "apk" && n.data?.verdict === "MALICIOUS";
            return (
              <g key={n.id}
                onMouseDown={() => handleMouseDown(n.id)}
                onMouseEnter={() => setHoveredNode(n.id)}
                onMouseLeave={() => setHoveredNode(null)}
                onClick={() => (n.type === "apk" || n.type === "unlinked") && n.data && setSelectedNode(n)}
                style={{ cursor: n.data ? "pointer" : "grab" }}
              >
                {/* Glow for malicious */}
                {isMalicious && <circle cx={n.x} cy={n.y} r={n.r + 6} fill={n.color} opacity="0.15">
                  <animate attributeName="r" values={`${n.r + 3};${n.r + 10};${n.r + 3}`} dur="2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.15;0.05;0.15" dur="2s" repeatCount="indefinite" />
                </circle>}
                {/* Hover glow */}
                {(isHov || isSel) && <circle cx={n.x} cy={n.y} r={n.r + 4} fill={n.color} opacity="0.2" />}
                {/* Main circle */}
                <circle cx={n.x} cy={n.y} r={n.r} fill={n.color}
                  opacity={isHov || isSel ? 1 : n.type === "unlinked" ? 0.4 : 0.8}
                  stroke={isSel ? "white" : isHov ? n.color : "none"} strokeWidth={isSel ? 2 : isHov ? 1.5 : 0}
                  className="transition-all duration-150" />
                {/* Label */}
                {n.r > 10 && (
                  <text x={n.x} y={n.y + n.r + 12} textAnchor="middle" fill={isHov ? "white" : "#94a3b8"} fontSize={n.type === "root" ? 9 : 7} fontFamily="monospace" fontWeight={n.type === "root" || n.type === "campaign" ? "bold" : "normal"}>
                    {n.label.split("\n")[0]}
                  </text>
                )}
                {n.label.includes("\n") && n.r > 10 && (
                  <text x={n.x} y={n.y + n.r + 22} textAnchor="middle" fill="#64748b" fontSize="7" fontFamily="monospace">
                    {n.label.split("\n")[1]}
                  </text>
                )}
                {/* Risk score badge for APKs */}
                {n.type === "apk" && n.data && isHov && (
                  <g>
                    <rect x={n.x + n.r + 2} y={n.y - 8} width="28" height="14" rx="3" fill="#000" fillOpacity="0.7" stroke={n.color} strokeWidth="0.5" />
                    <text x={n.x + n.r + 16} y={n.y + 2} textAnchor="middle" fill={n.color} fontSize="8" fontFamily="monospace" fontWeight="bold">{n.data.riskScore}</text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Unlinked label */}
          <text x="820" y="480" textAnchor="middle" fill="#4b5563" fontSize="9" fontFamily="monospace" fontWeight="bold">Unlinked Samples ({inv.filter(i => !i.clusterId).length})</text>
        </svg>

        {/* Selected node detail panel */}
        {selectedNode && selectedNode.data && (
          <div className="absolute top-4 right-4 w-[260px] rounded-xl border border-border/50 bg-card/95 backdrop-blur-xl shadow-2xl p-4 space-y-3 animate-slide-up dark:border-cyan-500/20 dark:shadow-cyan-500/5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold truncate max-w-[160px]">{selectedNode.data.sampleName || selectedNode.label}</span>
              </div>
              <button onClick={() => setSelectedNode(null)} className="w-5 h-5 rounded flex items-center justify-center hover:bg-muted"><X className="h-3 w-3" /></button>
            </div>
            <div className="flex gap-1.5">
              <Badge variant="outline" className="text-[8px]">APK</Badge>
              <Badge className="text-[8px]" style={{ backgroundColor: selectedNode.color + "20", color: selectedNode.color, borderColor: selectedNode.color + "40" }}>
                {selectedNode.data.riskLevel || "Unknown"}
              </Badge>
            </div>
            <div className="space-y-1.5 text-[10px] font-mono">
              {selectedNode.data.id && <div className="flex justify-between"><span className="text-muted-foreground">id:</span><span>{selectedNode.data.id}</span></div>}
              {selectedNode.data.packageName && <div className="flex justify-between"><span className="text-muted-foreground">package:</span><span className="truncate max-w-[140px]">{selectedNode.data.packageName}</span></div>}
              {selectedNode.data.sha256 && <div className="flex justify-between"><span className="text-muted-foreground">sha256:</span><span className="truncate max-w-[140px]">{selectedNode.data.sha256?.slice(0, 20)}...</span></div>}
              <div className="flex justify-between"><span className="text-muted-foreground">verdict:</span><span style={{ color: selectedNode.data.verdict === "MALICIOUS" ? "#ef4444" : "#22c55e" }} className="font-bold">{selectedNode.data.verdict}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">risk Score:</span><span className="font-bold" style={{ color: selectedNode.color }}>{selectedNode.data.riskScore}</span></div>
              {selectedNode.data.primaryThreatType && <div className="flex justify-between"><span className="text-muted-foreground">threat:</span><span>{selectedNode.data.primaryThreatType}</span></div>}
            </div>
            <Button variant="outline" size="sm" className="w-full text-[10px] dark:border-cyan-500/30 dark:text-cyan-400" asChild>
              <Link href={`/investigations/${selectedNode.data.id}`}><ExternalLink className="h-3 w-3 mr-1" /> View Full Investigation</Link>
            </Button>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-[10px] font-mono text-muted-foreground">
        {[{ l: "Root", c: COLORS.root }, { l: "Domain", c: COLORS.domain }, { l: "IP", c: COLORS.ip }, { l: "Campaign", c: COLORS.campaign }, { l: "Malicious APK", c: COLORS.apk }, { l: "Unlinked", c: COLORS.unlinked }].map(i => (
          <div key={i.l} className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full" style={{ backgroundColor: i.c }} />{i.l}</div>
        ))}
      </div>
    </div>
  );
}
