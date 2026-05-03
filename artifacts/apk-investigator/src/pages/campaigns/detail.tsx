import React, { useState, useEffect } from "react";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Network, Calendar, ShieldAlert, Target, AlertTriangle } from "lucide-react";
import { RiskBadge } from "@/components/ui/risk-badge";
import { formatDistanceToNow, format } from "date-fns";

const RC: Record<string, string> = { Critical: "#dc2626", High: "#ea580c", Medium: "#ca8a04", Low: "#16a34a" };

export default function CampaignDetail() {
  const [, params] = useRoute("/campaigns/:clusterId");
  const clusterId = params?.clusterId;
  const [campaign, setCampaign] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch campaign directly from API — no hooks that might fail silently
  useEffect(() => {
    if (!clusterId) return;
    setLoading(true);
    setError("");
    fetch(`/api/campaigns/${clusterId}`)
      .then(r => {
        if (!r.ok) throw new Error("Campaign not found");
        return r.json();
      })
      .then(data => {
        setCampaign(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [clusterId]);

  if (loading) {
    return (
      <div className="p-6 max-w-[1400px] mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="p-6 max-w-[1400px] mx-auto space-y-6">
        <Button variant="ghost" size="sm" asChild className="-ml-3">
          <Link href="/campaigns"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Campaigns</Link>
        </Button>
        <Card>
          <CardContent className="py-16 text-center">
            <AlertTriangle className="h-10 w-10 mx-auto mb-3 text-amber-500" />
            <p className="text-sm font-medium">Campaign "{clusterId}" not found</p>
            <p className="text-xs text-muted-foreground mt-1">This campaign may not exist in the database.</p>
            <Button variant="outline" size="sm" asChild className="mt-4">
              <Link href="/campaigns">← Back to Campaigns</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const members = campaign.members || [];
  const total = members.length;
  const riskCounts = { Critical: 0, High: 0, Medium: 0, Low: 0 };
  members.forEach((m: any) => {
    if (riskCounts[m.riskLevel as keyof typeof riskCounts] !== undefined) {
      riskCounts[m.riskLevel as keyof typeof riskCounts]++;
    }
  });
  const maliciousCount = members.filter((m: any) => m.verdict === "MALICIOUS").length;
  const avgScore = total > 0 ? Math.round(members.reduce((s: number, m: any) => s + (m.riskScore || 0), 0) / total) : 0;

  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-3">
        <Link href="/campaigns"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Campaigns</Link>
      </Button>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Network className="h-6 w-6 text-primary" /> {campaign.clusterName}
            </h1>
            <RiskBadge level={campaign.topRiskLevel} />
          </div>
          <p className="text-muted-foreground text-sm">Cluster ID: {campaign.clusterId}</p>
        </div>
        <div className="flex gap-4 p-4 rounded-lg bg-card border border-border">
          <div className="text-center">
            <div className="text-2xl font-bold">{campaign.sampleCount}</div>
            <div className="text-[10px] text-muted-foreground uppercase">Samples</div>
          </div>
          <div className="w-px bg-border" />
          <div className="text-center">
            <div className="text-2xl font-bold">{avgScore}</div>
            <div className="text-[10px] text-muted-foreground uppercase">Avg Risk</div>
          </div>
          <div className="w-px bg-border" />
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{maliciousCount}</div>
            <div className="text-[10px] text-muted-foreground uppercase">Malicious</div>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {(["Critical", "High", "Medium", "Low"] as const).map((level) => (
          <Card key={level} className="cyber-card">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold" style={{ color: RC[level] }}>{riskCounts[level]}</div>
              <div className="text-xs text-muted-foreground mt-1">{level} Risk</div>
              <div className="w-full h-2 rounded-full bg-muted mt-2 overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${total > 0 ? (riskCounts[level] / total) * 100 : 0}%`, backgroundColor: RC[level] }} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Timeline */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="cyber-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2"><Calendar className="h-4 w-4" /> Timeline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between items-center py-2 border-b border-border/50">
              <span className="text-xs text-muted-foreground">First Seen</span>
              <span className="text-xs font-medium">{format(new Date(campaign.firstSeen), 'MMM d, yyyy HH:mm')}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-border/50">
              <span className="text-xs text-muted-foreground">Last Active</span>
              <span className="text-xs font-medium">{format(new Date(campaign.lastSeen), 'MMM d, yyyy HH:mm')}</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-xs text-muted-foreground">Duration</span>
              <span className="text-xs font-medium">{formatDistanceToNow(new Date(campaign.firstSeen))}</span>
            </div>
          </CardContent>
        </Card>

        {/* Risk Heatmap Strip */}
        <Card className="cyber-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2"><Target className="h-4 w-4 text-primary" /> Risk Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex rounded-lg overflow-hidden h-10 mb-4">
              {(["Critical", "High", "Medium", "Low"] as const).map((level) => {
                const pct = total > 0 ? (riskCounts[level] / total) * 100 : 0;
                if (pct === 0) return null;
                return (
                  <div key={level} className="flex items-center justify-center text-xs font-bold text-white" style={{ width: `${pct}%`, backgroundColor: RC[level], minWidth: "30px" }}>
                    {Math.round(pct)}%
                  </div>
                );
              })}
            </div>
            <div className="flex items-center gap-4 text-[10px] text-muted-foreground">
              {(["Critical", "High", "Medium", "Low"] as const).map((level) => (
                <div key={level} className="flex items-center gap-1">
                  <div className="w-3 h-3 rounded" style={{ backgroundColor: RC[level] }} />
                  {level}: {riskCounts[level]}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Member Risk Score Visual — horizontal bars */}
      <Card className="cyber-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-primary" /> Member Risk Scores
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {members.map((m: any, i: number) => {
              const color = RC[m.riskLevel] || "#888";
              return (
                <Link key={m.id || i} href={`/investigations/${m.id}`} className="block group">
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-muted-foreground w-5 shrink-0">#{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium truncate group-hover:text-primary transition-colors">{m.sampleName}</span>
                        <div className="flex items-center gap-2 shrink-0 ml-2">
                          <RiskBadge level={m.riskLevel} />
                          <span className="text-sm font-bold" style={{ color }}>{m.riskScore}</span>
                        </div>
                      </div>
                      <div className="w-full h-3 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${m.riskScore}%`, backgroundColor: color }}
                        />
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-[9px] text-muted-foreground">{m.verdict}</span>
                        <span className="text-[9px] text-muted-foreground">{m.sha256?.slice(0, 16)}...</span>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Member Heatmap Tiles */}
      {total > 0 && (
        <Card className="cyber-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Risk Heatmap</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {members.map((m: any, i: number) => {
                const color = RC[m.riskLevel] || "#888";
                return (
                  <Link key={m.id || i} href={`/investigations/${m.id}`}>
                    <div
                      className="w-14 h-14 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:scale-110 transition-transform border-2"
                      style={{ backgroundColor: color + "20", borderColor: color + "50" }}
                      title={`${m.sampleName} — Score: ${m.riskScore}`}
                    >
                      <span className="text-base font-bold" style={{ color }}>{m.riskScore}</span>
                      <span className="text-[8px] text-muted-foreground">#{i + 1}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Member List */}
      <div>
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-primary" /> All Members ({total})
        </h2>
        <div className="space-y-2">
          {members.map((m: any, i: number) => (
            <Link key={m.id || i} href={`/investigations/${m.id}`} className="block group">
              <Card className="cyber-card">
                <CardContent className="p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <RiskBadge level={m.riskLevel} />
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold truncate group-hover:text-primary transition-colors">{m.sampleName}</h3>
                      <p className="text-[10px] text-muted-foreground truncate">SHA256: {m.sha256}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-base font-bold" style={{ color: RC[m.riskLevel] || "#888" }}>{m.riskScore}</div>
                    <div className="text-[9px] text-muted-foreground">
                      {m.createdAt ? formatDistanceToNow(new Date(m.createdAt), { addSuffix: true }) : ""}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
