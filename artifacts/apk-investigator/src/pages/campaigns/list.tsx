import React from "react";
import { Link } from "wouter";
import { useListCampaigns, getListCampaignsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Network, Users, AlertTriangle, MapPin } from "lucide-react";
import { RiskBadge } from "@/components/ui/risk-badge";
import { format } from "date-fns";
import { useAuth } from "@/lib/auth-context";

// District-level campaign data within Karnataka
const DISTRICT_CAMPAIGNS = [
  { id: "DCAMP-001", name: "Banking Overlay Ring", districts: ["Bengaluru Urban", "Mysuru", "Mangaluru"], apks: 47, risk: "Critical", rootDomain: "update-secure-bank.com", status: "Active" },
  { id: "DCAMP-002", name: "SMS Interception Network", districts: ["Bengaluru Urban", "Hubli-Dharwad", "Davangere"], apks: 31, risk: "High", rootDomain: "sms-verify-api.net", status: "Active" },
  { id: "DCAMP-003", name: "UPI Fraud Cluster", districts: ["Mangaluru", "Udupi", "Shivamogga"], apks: 22, risk: "High", rootDomain: "upi-verify.tk", status: "Active" },
  { id: "DCAMP-004", name: "Loan App Fraud Ring", districts: ["Bengaluru Rural", "Tumakuru", "Chitradurga", "Hassan"], apks: 35, risk: "Critical", rootDomain: "quick-loan-app.in", status: "Active" },
  { id: "DCAMP-005", name: "Credential Harvester", districts: ["Kalaburagi", "Raichur", "Ballari"], apks: 18, risk: "Medium", rootDomain: "login-verify.xyz", status: "Inactive" },
  { id: "DCAMP-006", name: "Crypto Wallet Drainer", districts: ["Bengaluru Urban", "Bengaluru Rural"], apks: 26, risk: "Critical", rootDomain: "wallet-sync.xyz", status: "Active" },
  { id: "DCAMP-007", name: "Fake Insurance App Ring", districts: ["Mysuru", "Hassan", "Mangaluru", "Udupi"], apks: 19, risk: "High", rootDomain: "insurance-claim.in", status: "Active" },
  { id: "DCAMP-008", name: "OTP Stealer Network", districts: ["Hubli-Dharwad", "Belagavi", "Davangere", "Ballari"], apks: 28, risk: "Critical", rootDomain: "otp-gateway.net", status: "Active" },
  { id: "DCAMP-009", name: "Fake Delivery App Scam", districts: ["Bengaluru Urban", "Tumakuru", "Mysuru"], apks: 15, risk: "Medium", rootDomain: "delivery-track.tk", status: "Active" },
  { id: "DCAMP-010", name: "Government Impersonation", districts: ["Kalaburagi", "Raichur", "Chitradurga", "Ballari"], apks: 12, risk: "High", rootDomain: "gov-service-portal.in", status: "Active" },
  { id: "DCAMP-011", name: "Fake Job Portal Ring", districts: ["Bengaluru Urban", "Bengaluru Rural", "Tumakuru"], apks: 21, risk: "High", rootDomain: "jobs-apply-now.com", status: "Inactive" },
  { id: "DCAMP-012", name: "SIM Swap Facilitator", districts: ["Mangaluru", "Shivamogga", "Udupi", "Hassan"], apks: 9, risk: "Medium", rootDomain: "sim-activate.net", status: "Inactive" },
];

export default function CampaignList() {
  const { officer } = useAuth();
  const district = officer?.district || "";
  const { data: campaigns, isLoading } = useListCampaigns({
    query: { queryKey: getListCampaignsQueryKey() }
  });

  // Filter district campaigns to show the officer's district first
  const relevantCampaigns = DISTRICT_CAMPAIGNS.filter(c => c.districts.includes(district));
  const otherCampaigns = DISTRICT_CAMPAIGNS.filter(c => !c.districts.includes(district));

  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Network className="h-5 w-5 text-primary" /> Threat Campaigns
        </h1>
        <p className="text-muted-foreground text-sm mt-0.5">Cross-district fraud campaign clusters within Karnataka</p>
      </div>

      {/* ML-Detected Campaigns — clickable, from API */}
      <div>
        <h2 className="text-sm font-semibold flex items-center gap-2 mb-3">
          <Network className="h-4 w-4 text-primary" /> ML-Detected Campaign Clusters
          <span className="text-[9px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium ml-1">Click to view details</span>
        </h2>
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-44" />)}
          </div>
        ) : campaigns?.length === 0 ? (
          <Card><CardContent className="flex flex-col items-center justify-center py-10"><Network className="h-8 w-8 text-muted-foreground/30 mb-2" /><p className="text-xs text-muted-foreground">No ML-detected campaigns yet. Submit APKs for analysis to generate campaigns.</p></CardContent></Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {campaigns?.map(campaign => (
              <Link key={campaign.clusterId} href={`/campaigns/${campaign.clusterId}`}>
                <Card className="cyber-card h-full cursor-pointer border-2 border-primary/20 hover:border-primary/50">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start mb-2">
                      <RiskBadge level={campaign.topRiskLevel} />
                      <div className="flex items-center text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded border border-border">
                        <Users className="h-3 w-3 mr-1" />{campaign.sampleCount} samples
                      </div>
                    </div>
                    <CardTitle className="text-base font-semibold truncate">{campaign.clusterName}</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-2 space-y-3">
                    <div>
                      <div className="text-[10px] text-muted-foreground uppercase">Avg Risk Score</div>
                      <div className="text-xl font-bold">{(campaign.averageRiskScore ?? 0).toFixed(1)}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs border-t border-border pt-3">
                      <div><div className="text-[10px] text-muted-foreground">First Seen</div><div className="font-medium mt-0.5">{format(new Date(campaign.firstSeen), 'MMM d, yyyy')}</div></div>
                      <div><div className="text-[10px] text-muted-foreground">Last Active</div><div className="font-medium mt-0.5">{format(new Date(campaign.lastSeen), 'MMM d, yyyy')}</div></div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* District Intelligence Campaigns — static data, not clickable */}
      {relevantCampaigns.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold flex items-center gap-2 mb-3">
            <AlertTriangle className="h-4 w-4 text-red-600" /> District Intelligence — Campaigns Affecting {district}
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-medium ml-1">Intelligence data</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {relevantCampaigns.map((rc) => (
              <Card key={rc.id} className={`cyber-card ${rc.risk === "Critical" ? "border-l-4 border-l-red-500" : "border-l-4 border-l-amber-500"}`}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-mono text-muted-foreground">{rc.id}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                          rc.status === "Active" ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400" : "bg-muted text-muted-foreground"
                        }`}>{rc.status}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                          rc.risk === "Critical" ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400" : rc.risk === "High" ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400" : "bg-muted text-muted-foreground"
                        }`}>{rc.risk}</span>
                      </div>
                      <h3 className="text-sm font-semibold">{rc.name}</h3>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold">{rc.apks}</div>
                      <div className="text-[9px] text-muted-foreground">APKs</div>
                    </div>
                  </div>
                  <div className="text-[10px] text-muted-foreground mb-2">Root: {rc.rootDomain}</div>
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-[9px] text-muted-foreground">Districts:</span>
                    {rc.districts.map((d) => (
                      <span key={d} className={`text-[9px] px-1.5 py-0.5 rounded border font-medium ${
                        d === district ? "bg-primary/10 text-primary border-primary/20" : "bg-muted text-muted-foreground border-border"
                      }`}>{d}</span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Other district campaigns */}
      {otherCampaigns.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold flex items-center gap-2 mb-3">
            <MapPin className="h-4 w-4 text-muted-foreground" /> Other District Campaigns
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {otherCampaigns.map((rc) => (
              <Card key={rc.id} className="cyber-card opacity-75">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-mono text-muted-foreground">{rc.id} — {rc.name}</span>
                    <span className="text-xs font-bold">{rc.apks} APKs</span>
                  </div>
                  <div className="flex items-center gap-1 flex-wrap">
                    {rc.districts.map((d) => (
                      <span key={d} className="text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border">{d}</span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
