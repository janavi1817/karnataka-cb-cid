import React, { useState } from "react";
import { Link } from "wouter";
import { Search, Bell, Upload, Shield, ChevronDown } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";

export function TopNavbar() {
  const { officer } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");

  // Determine threat level from context
  const threatLevel = "MEDIUM";
  const threatColor = threatLevel === "HIGH" ? "bg-red-500" : threatLevel === "MEDIUM" ? "bg-amber-500" : "bg-green-500";
  const threatTextColor = threatLevel === "HIGH" ? "text-red-700 bg-red-50 border-red-200" : threatLevel === "MEDIUM" ? "text-amber-700 bg-amber-50 border-amber-200" : "text-green-700 bg-green-50 border-green-200";

  return (
    <header className="h-14 border-b border-border bg-card flex items-center px-6 gap-4 shrink-0">
      {/* Title */}
      <div className="flex-shrink-0 mr-4">
        <h1 className="text-sm font-semibold text-foreground leading-tight">RAKSHAK Dashboard</h1>
        <p className="text-[10px] text-muted-foreground leading-tight">
          Karnataka CB/CID Intelligence Platform {officer ? `– ${officer.district}` : ""}
        </p>
      </div>

      {/* Search bar */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search APK, Hash, Domain, IP..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-8 pl-9 pr-3 rounded-md bg-muted/50 border border-border text-xs focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary placeholder:text-muted-foreground/60"
          />
        </div>
      </div>

      <div className="flex items-center gap-3 ml-auto">
        {/* Threat Level Badge */}
        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[10px] font-semibold uppercase tracking-wide ${threatTextColor}`}>
          <div className={`w-1.5 h-1.5 rounded-full ${threatColor} animate-pulse`} />
          Threat: {threatLevel}
        </div>

        {/* Scan button */}
        <Button asChild size="sm" className="h-8 text-xs gap-1.5">
          <Link href="/scan"><Upload className="h-3.5 w-3.5" /> Scan APK</Link>
        </Button>

        {/* Notifications */}
        <button className="relative w-8 h-8 rounded-md flex items-center justify-center hover:bg-muted transition-colors" aria-label="Notifications">
          <Bell className="h-4 w-4 text-muted-foreground" />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 border border-card" />
        </button>

        {/* User avatar */}
        {officer && (
          <div className="flex items-center gap-2 pl-3 border-l border-border">
            <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-[10px] font-semibold text-primary">
                {officer.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
              </span>
            </div>
            <div className="hidden md:block">
              <p className="text-[11px] font-medium leading-tight">{officer.name}</p>
              <p className="text-[9px] text-muted-foreground leading-tight">{officer.rank}</p>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
