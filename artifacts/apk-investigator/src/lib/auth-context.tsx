import React, { createContext, useContext, useState, useCallback } from "react";

interface Officer {
  id: string;
  name: string;
  district: string;
  rank: string;
}

/** Result returned by the login security evaluation API */
export interface LoginSecurityResult {
  is_suspicious: boolean;
  flags_triggered: string[];
  flag_count: number;
  warning_message: string | null;
  risk_score: number;
  action: "allow" | "warn" | "challenge";
  details: {
    location: { reason: string; message: string; current_city?: string; known_cities?: string[] };
    failed_attempts: { failed_count: number; threshold: number; window_seconds: number; triggered: boolean; message: string };
    device: { is_new: boolean; device_label: string; message: string; fingerprint_short?: string; known_device_count?: number; last_seen_days_ago?: number };
  };
}

interface AuthContextType {
  officer: Officer | null;
  isAuthenticated: boolean;
  login: (officerId: string, password: string, name: string, role: string, district: string) => Promise<{ success: boolean; error?: string; security?: LoginSecurityResult }>;
  logout: () => void;
  lastSecurityResult: LoginSecurityResult | null;
  clearSecurityWarning: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const API_BASE = import.meta.env.VITE_API_URL || "";

const OFFICERS: Record<string, { name: string; rank: string; district: string; password: string }> = {
  // ── Superintendents / Admin ──
  "admin":    { name: "Admin Officer",       rank: "Superintendent",     district: "Bengaluru Urban",   password: "admin" },
  "KCID001":  { name: "Ravi Kumar",          rank: "Superintendent",     district: "Mysuru",            password: "rakshak2026" },

  // ── DSPs (Deputy Superintendent of Police) ──
  "KCID002":  { name: "Priya Sharma",        rank: "DSP",                district: "Mangaluru",         password: "rakshak2026" },
  "KCID003":  { name: "Arun Reddy",          rank: "DSP",                district: "Hubli-Dharwad",     password: "rakshak2026" },
  "KCID004":  { name: "Meena Patil",         rank: "DSP",                district: "Belagavi",          password: "dsp@2026" },

  // ── Inspectors ──
  "KCID005":  { name: "Suresh Gowda",        rank: "Inspector",          district: "Kalaburagi",        password: "insp@2026" },
  "KCID006":  { name: "Kavitha Nair",        rank: "Inspector",          district: "Ballari",           password: "insp@2026" },
  "KCID007":  { name: "Rajesh Hegde",        rank: "Inspector",          district: "Davangere",         password: "insp@2026" },
  "KCID008":  { name: "Deepa Kulkarni",      rank: "Inspector",          district: "Shivamogga",        password: "insp@2026" },

  // ── Sub-Inspectors ──
  "KCID009":  { name: "Manoj Shetty",        rank: "Sub-Inspector",      district: "Tumakuru",          password: "si@2026" },
  "KCID010":  { name: "Anitha Rao",          rank: "Sub-Inspector",      district: "Raichur",           password: "si@2026" },
  "KCID011":  { name: "Vikram Joshi",        rank: "Sub-Inspector",      district: "Hassan",            password: "si@2026" },
  "KCID012":  { name: "Lakshmi Devi",        rank: "Sub-Inspector",      district: "Udupi",             password: "si@2026" },

  // ── ASIs (Assistant Sub-Inspector) ──
  "KCID013":  { name: "Naveen Prasad",       rank: "ASI",                district: "Chitradurga",       password: "asi@2026" },
  "KCID014":  { name: "Shwetha Bhat",        rank: "ASI",                district: "Bengaluru Rural",   password: "asi@2026" },
  "KCID015":  { name: "Kiran Desai",         rank: "ASI",                district: "Bangalore",         password: "asi@2026" },

  // ── Cyber Cell Specialists ──
  "CYBER001": { name: "Arjun Malhotra",      rank: "Cyber Inspector",    district: "Bengaluru Urban",   password: "cyber@2026" },
  "CYBER002": { name: "Sneha Venkatesh",     rank: "Cyber Analyst",      district: "Mysuru",            password: "cyber@2026" },
  "CYBER003": { name: "Rohan Iyer",          rank: "Cyber Analyst",      district: "Mangaluru",         password: "cyber@2026" },
};

/** Collect browser/device attributes for fingerprinting */
function collectDeviceInfo() {
  return {
    user_agent: navigator.userAgent,
    screen_resolution: `${screen.width}x${screen.height}`,
    platform: navigator.platform || "",
    language: navigator.language || "",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "",
    hardware_concurrency: String(navigator.hardwareConcurrency || ""),
  };
}

/** Call the login security evaluation API */
async function evaluateLoginSecurity(
  officerId: string,
  loginSuccess: boolean,
  city: string,
): Promise<LoginSecurityResult | null> {
  try {
    const deviceInfo = collectDeviceInfo();
    const resp = await fetch(`${API_BASE}/api/login/evaluate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        officer_id: officerId,
        ip_address: "0.0.0.0", // server can override with real IP
        city: city,
        country: "India",
        region: "",
        ...deviceInfo,
        login_success: loginSuccess,
      }),
    });
    if (!resp.ok) return null;
    return await resp.json();
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [officer, setOfficer] = useState<Officer | null>(() => {
    const saved = sessionStorage.getItem("rakshak_officer");
    return saved ? JSON.parse(saved) : null;
  });
  const [lastSecurityResult, setLastSecurityResult] = useState<LoginSecurityResult | null>(null);

  const login = useCallback(async (
    officerId: string,
    password: string,
    name: string,
    role: string,
    district: string,
  ): Promise<{ success: boolean; error?: string; security?: LoginSecurityResult }> => {
    const record = OFFICERS[officerId];

    // Check credentials first
    const credentialsValid = !!(record && record.password === password);

    // Check name match (case-insensitive)
    const nameMatch = credentialsValid && record.name.toLowerCase() === name.trim().toLowerCase();

    // Check role match (only if credentials are valid)
    const roleMatch = credentialsValid && record.rank === role;

    // Check district match (only if credentials are valid)
    const districtMatch = credentialsValid && record.district === district;

    const allValid = credentialsValid && nameMatch && roleMatch && districtMatch;

    // Evaluate login security (runs regardless of credential validity)
    const securityResult = await evaluateLoginSecurity(officerId, allValid, district);

    if (!credentialsValid) {
      if (securityResult) setLastSecurityResult(securityResult);
      return { success: false, error: "Invalid Officer ID or Password", security: securityResult || undefined };
    }

    if (!nameMatch) {
      if (securityResult) setLastSecurityResult(securityResult);
      return { success: false, error: "Name does not match the registered officer", security: securityResult || undefined };
    }

    if (!roleMatch) {
      if (securityResult) setLastSecurityResult(securityResult);
      return { success: false, error: "Selected role does not match your assigned rank", security: securityResult || undefined };
    }

    if (!districtMatch) {
      if (securityResult) setLastSecurityResult(securityResult);
      return { success: false, error: "Selected district does not match your assigned posting", security: securityResult || undefined };
    }

    // Credentials + role valid — check security result
    if (securityResult) {
      setLastSecurityResult(securityResult);
    }

    // Log the user in (warning is non-blocking)
    const o: Officer = { id: officerId, name: record.name, district, rank: record.rank };
    setOfficer(o);
    sessionStorage.setItem("rakshak_officer", JSON.stringify(o));

    return { success: true, security: securityResult || undefined };
  }, []);

  const logout = useCallback(() => {
    setOfficer(null);
    setLastSecurityResult(null);
    sessionStorage.removeItem("rakshak_officer");
  }, []);

  const clearSecurityWarning = useCallback(() => {
    setLastSecurityResult(null);
  }, []);

  return (
    <AuthContext.Provider value={{
      officer,
      isAuthenticated: !!officer,
      login,
      logout,
      lastSecurityResult,
      clearSecurityWarning,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
