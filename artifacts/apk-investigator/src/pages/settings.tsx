import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Settings as SettingsIcon, User, Bell, Shield, Moon, Sun, Save, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { DISTRICTS } from "@/lib/constants";

export default function Settings() {
  const { officer } = useAuth();
  const { theme, setTheme } = useTheme();
  const [saved, setSaved] = useState(false);

  // Notification preferences
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [highRiskAlerts, setHighRiskAlerts] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(true);
  const [campaignAlerts, setCampaignAlerts] = useState(false);

  // Risk thresholds
  const [criticalThreshold, setCriticalThreshold] = useState("75");
  const [highThreshold, setHighThreshold] = useState("55");

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="p-6 max-w-[900px] mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold flex items-center gap-2">
          <SettingsIcon className="h-5 w-5 text-primary" /> Settings
        </h1>
        <p className="text-muted-foreground text-sm mt-0.5">Configure your RAKSHAK platform preferences</p>
      </div>

      {/* Profile */}
      <Card className="cyber-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2"><User className="h-4 w-4" /> Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">Officer Name</label>
              <Input value={officer?.name || ""} disabled className="h-9 text-xs bg-muted/30" />
            </div>
            <div>
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">Officer ID</label>
              <Input value={officer?.id || ""} disabled className="h-9 text-xs bg-muted/30" />
            </div>
            <div>
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">Rank</label>
              <Input value={officer?.rank || ""} disabled className="h-9 text-xs bg-muted/30" />
            </div>
            <div>
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">District</label>
              <Input value={officer?.district || ""} disabled className="h-9 text-xs bg-muted/30" />
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground">Profile details are managed by the system administrator. Contact CB/CID HQ to update.</p>
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card className="cyber-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">{theme === "dark" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />} Appearance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <label className="text-xs text-muted-foreground">Theme</label>
            <div className="flex gap-2">
              <button onClick={() => setTheme("light")} className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${theme === "light" ? "bg-primary text-primary-foreground border-primary" : "bg-muted border-border hover:bg-muted/80"}`}>
                <Sun className="h-3 w-3 inline mr-1.5" />Light
              </button>
              <button onClick={() => setTheme("dark")} className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${theme === "dark" ? "bg-primary text-primary-foreground border-primary" : "bg-muted border-border hover:bg-muted/80"}`}>
                <Moon className="h-3 w-3 inline mr-1.5" />Dark
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card className="cyber-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2"><Bell className="h-4 w-4" /> Notifications</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            { label: "Email alerts for new investigations", value: emailAlerts, setter: setEmailAlerts },
            { label: "High-risk APK detection alerts", value: highRiskAlerts, setter: setHighRiskAlerts },
            { label: "Weekly intelligence digest", value: weeklyDigest, setter: setWeeklyDigest },
            { label: "New campaign cluster alerts", value: campaignAlerts, setter: setCampaignAlerts },
          ].map((item) => (
            <div key={item.label} className="flex items-center justify-between py-1.5">
              <span className="text-xs">{item.label}</span>
              <button onClick={() => item.setter(!item.value)} className={`w-9 h-5 rounded-full transition-colors relative ${item.value ? "bg-primary" : "bg-muted border border-border"}`}>
                <div className={`w-3.5 h-3.5 rounded-full bg-white shadow-sm absolute top-0.5 transition-transform ${item.value ? "translate-x-4" : "translate-x-0.5"}`} />
              </button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Risk Thresholds */}
      <Card className="cyber-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2"><Shield className="h-4 w-4" /> Risk Thresholds</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">Critical Risk Threshold</label>
              <Input type="number" value={criticalThreshold} onChange={e => setCriticalThreshold(e.target.value)} className="h-9 text-xs" min="0" max="100" />
              <p className="text-[9px] text-muted-foreground mt-1">Scores ≥ this value are marked Critical (default: 75)</p>
            </div>
            <div>
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">High Risk Threshold</label>
              <Input type="number" value={highThreshold} onChange={e => setHighThreshold(e.target.value)} className="h-9 text-xs" min="0" max="100" />
              <p className="text-[9px] text-muted-foreground mt-1">Scores ≥ this value are marked High (default: 55)</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save */}
      <div className="flex justify-end">
        <Button onClick={handleSave} className="gap-1.5 text-xs">
          {saved ? <><CheckCircle2 className="h-3.5 w-3.5" /> Saved</> : <><Save className="h-3.5 w-3.5" /> Save Settings</>}
        </Button>
      </div>
    </div>
  );
}
