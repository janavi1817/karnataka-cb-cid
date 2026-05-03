import React, { useState } from "react";
import { useLocation } from "wouter";
import { useAuth, LoginSecurityResult } from "@/lib/auth-context";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ShieldAlert, Lock, User, MapPin, AlertCircle,
  AlertTriangle, Monitor, Globe, KeyRound, CheckCircle2, X, BadgeCheck, UserCircle,
} from "lucide-react";
import { DISTRICTS, ROLES } from "@/lib/constants";

export default function LoginPage() {
  const [officerId, setOfficerId] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [district, setDistrict] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [securityWarning, setSecurityWarning] = useState<LoginSecurityResult | null>(null);
  const [, setLocation] = useLocation();
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSecurityWarning(null);

    if (!officerId || !password || !name || !role || !district) {
      setError("All fields are required");
      return;
    }

    setLoading(true);
    try {
      const result = await login(officerId, password, name, role, district);

      if (result.security?.is_suspicious) {
        setSecurityWarning(result.security);
      }

      if (result.success) {
        // If suspicious but action is "warn" — show warning briefly then navigate
        if (result.security?.is_suspicious && result.security.action === "warn") {
          setTimeout(() => setLocation("/"), 3000);
        } else if (result.security?.is_suspicious && result.security.action === "challenge") {
          // All 3 flags — show warning, user must acknowledge
          // (don't auto-navigate)
        } else {
          setLocation("/");
        }
      } else {
        setError(result.error || "Invalid Officer ID or Password");
      }
    } catch {
      setError("Login failed — please try again");
    } finally {
      setLoading(false);
    }
  };

  const handleAcknowledgeWarning = () => {
    setSecurityWarning(null);
    setLocation("/");
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden bg-[#020817]">
      {/* Background image */}
      <div
        className="absolute inset-0 z-[1] bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: 'url("/login-bg.png")' }}
      />
      {/* Fallback gradient */}
      <div className="absolute inset-0 z-0 bg-gradient-to-br from-[#0a1628] via-[#0d2847] to-[#020817]" />
      {/* Decorative elements */}
      <div className="absolute inset-0 z-[1]" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(0,100,255,0.08) 0%, transparent 50%), radial-gradient(circle at 80% 30%, rgba(0,200,255,0.06) 0%, transparent 40%), radial-gradient(circle at 60% 80%, rgba(100,0,255,0.04) 0%, transparent 40%)' }} />
      {/* Grid pattern */}
      <div className="absolute inset-0 z-[2] opacity-[0.04]" style={{ backgroundImage: 'linear-gradient(rgba(0,200,255,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(0,200,255,0.3) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
      {/* Gradient overlay */}
      <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#020817]/90 via-[#020817]/40 to-[#020817]/80 backdrop-blur-[2px]" />

      {/* Login card */}
      <div className="relative z-20 w-full max-w-lg p-4 animate-in fade-in zoom-in duration-500">
        <Card className="border-white/15 bg-white/[0.07] backdrop-blur-2xl shadow-[0_0_60px_rgba(0,100,255,0.1)] border-t-white/25">
          <CardHeader className="text-center space-y-4 pb-2">
            <div className="mx-auto w-20 h-20 rounded-2xl bg-primary/10 border border-white/20 flex items-center justify-center backdrop-blur-md shadow-inner">
              <div className="relative">
                <ShieldAlert className="h-10 w-10 text-primary animate-pulse" />
                <div className="absolute inset-0 blur-xl bg-primary/40 rounded-full" />
              </div>
            </div>
            <div className="space-y-1">
              <h1 className="text-3xl font-bold font-mono tracking-widest text-white drop-shadow-lg uppercase">
                RAKSHAK
              </h1>
              <p className="text-sm font-medium text-white/80 tracking-wide">
                CB/CID Intelligence Platform
              </p>
              <p className="text-[10px] text-white/50 uppercase tracking-[0.2em] font-mono">
                Karnataka State Police — Restricted Access
              </p>
            </div>
          </CardHeader>

          {/* ── Suspicious Login Warning Banner ── */}
          {securityWarning && securityWarning.is_suspicious && (
            <div className="mx-6 mb-2 animate-in slide-in-from-top duration-500">
              <div className={`rounded-xl border p-4 space-y-3 ${
                securityWarning.action === "challenge"
                  ? "bg-red-500/10 border-red-500/30"
                  : "bg-amber-500/10 border-amber-500/30"
              }`}>
                {/* Warning header */}
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg shrink-0 ${
                    securityWarning.action === "challenge" ? "bg-red-500/20" : "bg-amber-500/20"
                  }`}>
                    <AlertTriangle className={`h-5 w-5 ${
                      securityWarning.action === "challenge" ? "text-red-400" : "text-amber-400"
                    }`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold font-mono ${
                      securityWarning.action === "challenge" ? "text-red-400" : "text-amber-400"
                    }`}>
                      {securityWarning.warning_message}
                    </p>
                    <p className="text-[10px] text-white/50 mt-1 font-mono uppercase tracking-wider">
                      Risk Score: {securityWarning.risk_score}/100 — {securityWarning.flag_count} of 3 checks triggered
                    </p>
                  </div>
                  {securityWarning.action === "warn" && (
                    <button
                      onClick={() => setSecurityWarning(null)}
                      className="text-white/30 hover:text-white/60 transition-colors"
                      aria-label="Dismiss warning"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Flag details */}
                <div className="space-y-2 pl-1">
                  {/* Location flag */}
                  <SecurityFlag
                    icon={<Globe className="h-3.5 w-3.5" />}
                    label="Location"
                    triggered={securityWarning.flags_triggered.includes("location_change")}
                    message={securityWarning.details.location.message}
                  />
                  {/* Failed attempts flag */}
                  <SecurityFlag
                    icon={<KeyRound className="h-3.5 w-3.5" />}
                    label="Failed Attempts"
                    triggered={securityWarning.flags_triggered.includes("failed_attempts")}
                    message={securityWarning.details.failed_attempts.message}
                  />
                  {/* New device flag */}
                  <SecurityFlag
                    icon={<Monitor className="h-3.5 w-3.5" />}
                    label="Device"
                    triggered={securityWarning.flags_triggered.includes("new_device")}
                    message={securityWarning.details.device.message}
                  />
                </div>

                {/* Acknowledge button for "challenge" level */}
                {securityWarning.action === "challenge" && (
                  <Button
                    onClick={handleAcknowledgeWarning}
                    variant="outline"
                    size="sm"
                    className="w-full mt-2 border-amber-500/30 text-amber-400 hover:bg-amber-500/10 font-mono text-xs uppercase tracking-wider"
                  >
                    <CheckCircle2 className="mr-2 h-3.5 w-3.5" />
                    I recognize this activity — Continue
                  </Button>
                )}

                {securityWarning.action === "warn" && (
                  <p className="text-[9px] text-white/30 font-mono text-center">
                    Redirecting to dashboard in a moment…
                  </p>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-5 pt-6">
              {error && !securityWarning?.is_suspicious && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}

              {/* Show credential error alongside security warning */}
              {error && securityWarning?.is_suspicious && (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-[11px]">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/60 ml-1">
                  Officer ID
                </label>
                <div className="relative group">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40 group-focus-within:text-primary transition-colors" />
                  <Input
                    placeholder="e.g. KCID001 or admin"
                    value={officerId}
                    onChange={(e) => setOfficerId(e.target.value)}
                    className="pl-10 h-12 bg-white/5 border-white/10 text-white placeholder:text-white/20 focus:ring-primary/40 focus:border-primary transition-all font-mono"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/60 ml-1">
                  Full Name
                </label>
                <div className="relative group">
                  <UserCircle className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40 group-focus-within:text-primary transition-colors" />
                  <Input
                    placeholder="e.g. Admin Officer"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="pl-10 h-12 bg-white/5 border-white/10 text-white placeholder:text-white/20 focus:ring-primary/40 focus:border-primary transition-all font-mono"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/60 ml-1">
                  Password
                </label>
                <div className="relative group">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40 group-focus-within:text-primary transition-colors" />
                  <Input
                    type="password"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 h-12 bg-white/5 border-white/10 text-white placeholder:text-white/20 focus:ring-primary/40 focus:border-primary transition-all font-mono"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/60 ml-1">
                  Role / Rank
                </label>
                <div className="relative group">
                  <BadgeCheck className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40 group-focus-within:text-primary transition-colors z-10" />
                  <Select value={role} onValueChange={setRole}>
                    <SelectTrigger className="pl-10 h-12 bg-white/5 border-white/10 text-white focus:ring-primary/40 focus:border-primary transition-all font-mono">
                      <SelectValue placeholder="Select Role" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#0f172a] border-white/10 text-white">
                      {ROLES.map((r) => (
                        <SelectItem key={r} value={r} className="focus:bg-primary/20 focus:text-white font-mono">
                          {r}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/60 ml-1">
                  District
                </label>
                <div className="relative group">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40 group-focus-within:text-primary transition-colors z-10" />
                  <Select value={district} onValueChange={setDistrict}>
                    <SelectTrigger className="pl-10 h-12 bg-white/5 border-white/10 text-white focus:ring-primary/40 focus:border-primary transition-all font-mono">
                      <SelectValue placeholder="Select District" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#0f172a] border-white/10 text-white">
                      {DISTRICTS.map((d) => (
                        <SelectItem key={d} value={d} className="focus:bg-primary/20 focus:text-white font-mono">
                          {d}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>

            <CardFooter className="flex-col gap-6 pt-4 pb-8">
              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 font-mono uppercase tracking-[0.2em] bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20 transition-all active:scale-[0.98] disabled:opacity-50"
                size="lg"
              >
                {loading ? (
                  <>
                    <div className="mr-2 h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Verifying…
                  </>
                ) : (
                  <>
                    <Lock className="mr-2 h-4 w-4" /> Login Securely
                  </>
                )}
              </Button>
              <div className="space-y-3 text-center">
                <p className="text-[9px] text-white/30 uppercase tracking-widest leading-relaxed max-w-[80%] mx-auto font-mono">
                  Karnataka CB/CID — Official Use Only • Unauthorized access is punishable under IT Act
                </p>
                <div className="flex items-center justify-center gap-2 text-[10px] font-mono text-white/20">
                  <span className="w-4 h-[1px] bg-white/10" />
                  <span>Demo: ID <span className="text-primary/60">admin</span> / Name <span className="text-primary/60">Admin Officer</span> / Pass <span className="text-primary/60">admin</span></span>
                  <span className="w-4 h-[1px] bg-white/10" />
                </div>
              </div>
            </CardFooter>
          </form>
        </Card>
      </div>

      {/* CRT scan line overlay */}
      <div className="absolute inset-0 pointer-events-none z-30 opacity-[0.03] bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]" />
    </div>
  );
}

/** Individual security flag indicator row */
function SecurityFlag({
  icon,
  label,
  triggered,
  message,
}: {
  icon: React.ReactNode;
  label: string;
  triggered: boolean;
  message: string;
}) {
  return (
    <div className="flex items-center gap-2.5 text-[11px]">
      <div className={`p-1 rounded ${triggered ? "text-red-400" : "text-green-400/70"}`}>
        {icon}
      </div>
      <span className={`font-mono uppercase tracking-wider text-[9px] w-24 shrink-0 ${
        triggered ? "text-red-400/80" : "text-green-400/50"
      }`}>
        {triggered ? "⚑" : "✓"} {label}
      </span>
      <span className="text-white/50 truncate">{message}</span>
    </div>
  );
}
