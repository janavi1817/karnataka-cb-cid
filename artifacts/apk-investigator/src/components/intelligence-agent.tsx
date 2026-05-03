import React, { useState, useRef, useEffect, useCallback } from "react";
import { X, Send, Bot, User, ShieldAlert, Mic, MicOff, Volume2, VolumeX, Languages } from "lucide-react";

type Lang = "en" | "kn";

interface Message {
  role: "user" | "agent";
  text: string;
  time: string;
}

// ── Kannada translation map ─────────────────────────────────────────────────
const KN: Record<string, string> = {
  // Greetings
  "greeting": "ನಮಸ್ಕಾರ, ಅಧಿಕಾರಿಗಳೇ! ನಾನು ರಕ್ಷಕ್ ಗುಪ್ತಚರ ಏಜೆಂಟ್. ನಿರ್ದಿಷ್ಟ ಬೆದರಿಕೆಗಳು, ಅಪಾಯ ಅಂಕಗಳು, ಅಭಿಯಾನಗಳು ಅಥವಾ ಯಾವುದೇ ತನಿಖಾ ಡೇಟಾ ಬಗ್ಗೆ ನನ್ನನ್ನು ಕೇಳಿ.",
  "welcome": "ನಮಸ್ಕಾರ, ಅಧಿಕಾರಿಗಳೇ! APK ವಂಚನೆ, ಬೆದರಿಕೆ ಗುಪ್ತಚರ, ಅಥವಾ ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಕಾರ್ಯಾಚರಣೆಗಳ ಬಗ್ಗೆ ನನ್ನನ್ನು ಏನಾದರೂ ಕೇಳಿ.",
  // Labels
  "total_investigations": "ಒಟ್ಟು ತನಿಖೆಗಳು",
  "critical_risk": "ಗಂಭೀರ ಅಪಾಯ",
  "high_risk": "ಹೆಚ್ಚಿನ ಅಪಾಯ",
  "medium_risk": "ಮಧ್ಯಮ ಅಪಾಯ",
  "low_risk": "ಕಡಿಮೆ ಅಪಾಯ",
  "active_campaigns": "ಸಕ್ರಿಯ ಅಭಿಯಾನಗಳು",
  "avg_risk_score": "ಸರಾಸರಿ ಅಪಾಯ ಅಂಕ",
  "malicious_samples": "ದುರುದ್ದೇಶಪೂರಿತ ಮಾದರಿಗಳು",
  "samples_found": "ಮಾದರಿಗಳು ಕಂಡುಬಂದಿವೆ",
  "average": "ಸರಾಸರಿ",
  "highest": "ಅತ್ಯಧಿಕ",
  "lowest": "ಕನಿಷ್ಠ",
  "top_sample": "ಅಗ್ರ ಮಾದರಿ",
  "score": "ಅಂಕ",
  // Platform
  "about_rakshak": "ರಕ್ಷಕ್ (ಕರ್ನಾಟಕಕ್ಕಾಗಿ ವಿಶ್ವಾಸಾರ್ಹ, ಸ್ವಯಂಚಾಲಿತ, ಜ್ಞಾನ-ಆಧಾರಿತ ಭದ್ರತೆ) ಕರ್ನಾಟಕ CB/CID ಗಾಗಿ APK ವಂಚನೆ ಗುಪ್ತಚರ ವೇದಿಕೆಯಾಗಿದೆ. ಇದು ML (RandomForest + GradientBoosting) ಬಳಸಿ ದುರುದ್ದೇಶಪೂರಿತ APK ಗಳನ್ನು ಪತ್ತೆಹಚ್ಚುತ್ತದೆ.",
  // APK
  "apk_help": "APK ವಿಶ್ಲೇಷಿಸಲು: 'APK ಅಪ್‌ಲೋಡ್ & ಸ್ಕ್ಯಾನ್' ಗೆ ಹೋಗಿ. APK ಫೈಲ್ ಅನ್ನು ಡ್ರ್ಯಾಗ್-ಅಂಡ್-ಡ್ರಾಪ್ ಮಾಡಿ — ಸಿಸ್ಟಮ್ SHA256, ಅನುಮತಿಗಳು, URL ಗಳು, ಡೊಮೇನ್‌ಗಳು, IP ಗಳನ್ನು ಸ್ವಯಂ-ಹೊರತೆಗೆಯುತ್ತದೆ.",
  // Permissions
  "permissions_info": "ಅಪಾಯಕಾರಿ ಅನುಮತಿಗಳ ಅಂಕ: BIND_ACCESSIBILITY_SERVICE (0.95), SEND_SMS (0.9), READ_SMS (0.85), REQUEST_INSTALL_PACKAGES (0.85), RECEIVE_SMS (0.8), SYSTEM_ALERT_WINDOW (0.7), CALL_PHONE (0.7), READ_CONTACTS (0.6).",
  // Karnataka
  "karnataka_data": "ಕರ್ನಾಟಕ ಜಿಲ್ಲಾ ವಂಚನೆ ಪ್ರಕರಣಗಳು: ಬೆಂಗಳೂರು ನಗರ (47), ಮೈಸೂರು (23), ಮಂಗಳೂರು (18), ಹುಬ್ಬಳ್ಳಿ-ಧಾರವಾಡ (15), ಬೆಂಗಳೂರು ಗ್ರಾಮೀಣ (14), ಬೆಳಗಾವಿ (12), ದಾವಣಗೆರೆ (11), ತುಮಕೂರು (10), ಬಳ್ಳಾರಿ (9), ಶಿವಮೊಗ್ಗ (8), ಹಾಸನ (7), ಕಲಬುರಗಿ (6), ಚಿತ್ರದುರ್ಗ (6), ರಾಯಚೂರು (5), ಉಡುಪಿ (4). ಒಟ್ಟು: 195 ಪ್ರಕರಣಗಳು.",
  // Laws
  "laws": "ಅನ್ವಯವಾಗುವ ಕಾನೂನುಗಳು:\n• IT ಕಾಯ್ದೆ ಸೆಕ್ಷನ್ 66C — ಗುರುತಿನ ಕಳ್ಳತನ\n• IT ಕಾಯ್ದೆ ಸೆಕ್ಷನ್ 66D — ವ್ಯಕ್ತಿತ್ವ ಹೊಂದಿಸಿ ವಂಚನೆ\n• IPC ಸೆಕ್ಷನ್ 420 — ವಂಚನೆ\n• IPC ಸೆಕ್ಷನ್ 468 — ವಂಚನೆಗಾಗಿ ನಕಲಿ\n• IPC ಸೆಕ್ಷನ್ 471 — ನಕಲಿ ದಾಖಲೆ ಬಳಕೆ",
  // ML
  "ml_info": "ML ಮಾದರಿ: RandomForest(200) + GradientBoosting(150) ಸಮೂಹ.\nನಿಖರತೆ: 62.5%, ನಿಖರತೆ: 60.5%, ಮರುಕಳಿಕೆ: 50.5%, F1: 0.55",
  // Help
  "help": "ನಾನು ನಿಜವಾದ ಡೇಟಾದೊಂದಿಗೆ ಉತ್ತರಿಸಬಲ್ಲೆ:\n• \"ಬ್ಯಾಂಕಿಂಗ್ ಟ್ರೋಜನ್ ಅಪಾಯ ಅಂಕ\"\n• \"ಅಂಕಿಅಂಶಗಳನ್ನು ತೋರಿಸಿ\"\n• \"ಅಗ್ರ 5 ಅಪಾಯಕಾರಿ ಮಾದರಿಗಳು\"\n• \"CAMP-003 ಬಗ್ಗೆ ಹೇಳಿ\"\n• \"ಸೈಬರ್ ಅಪರಾಧ ಕಾನೂನುಗಳು\"",
  // Fallback
  "fallback_prefix": "ನನ್ನ ಬಳಿ ಡೇಟಾ ಇದೆ",
  "fallback_suffix": "ತನಿಖೆಗಳು ಮತ್ತು ಅಭಿಯಾನಗಳು. ಕೇಳಲು ಪ್ರಯತ್ನಿಸಿ:",
  "no_match": "ನಿರ್ದಿಷ್ಟ ಹೊಂದಾಣಿಕೆ ಕಂಡುಬಂದಿಲ್ಲ. ಪ್ರಸ್ತುತ ಅಪಾಯ ಅಂಕಿಅಂಶಗಳು:",
  // Threat types
  "threat_types": "ಪತ್ತೆಯಾದ ಬೆದರಿಕೆ ಪ್ರಕಾರಗಳು:",
  "top_5": "ಅಗ್ರ 5 ಅತ್ಯಧಿಕ ಅಪಾಯದ ಮಾದರಿಗಳು:",
  "campaign": "ಅಭಿಯಾನ",
  "fraud_clusters": "ವಂಚನೆ ಅಭಿಯಾನ ಕ್ಲಸ್ಟರ್‌ಗಳು:",
  "live_stats": "ನೇರ ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಅಂಕಿಅಂಶಗಳು:",
  // UI
  "agent_name": "ಗುಪ್ತಚರ ಏಜೆಂಟ್",
  "online": "ಆನ್‌ಲೈನ್ • ರಕ್ಷಕ್ AI",
  "placeholder": "ಬೆದರಿಕೆಗಳು, APK, ಕಾನೂನುಗಳ ಬಗ್ಗೆ ಕೇಳಿ...",
  "listening": "ಆಲಿಸುತ್ತಿದೆ...",
};

// Kannada quick-suggestion labels
const QUICK_EN = ["Risk score of Banking Trojan", "Show stats", "Top dangerous samples", "Tell me about CAMP-003", "Cybercrime laws"];
const QUICK_KN = ["ಬ್ಯಾಂಕಿಂಗ್ ಟ್ರೋಜನ್ ಅಪಾಯ ಅಂಕ", "ಅಂಕಿಅಂಶಗಳನ್ನು ತೋರಿಸಿ", "ಅಗ್ರ ಅಪಾಯಕಾರಿ ಮಾದರಿಗಳು", "CAMP-003 ಬಗ್ಗೆ ಹೇಳಿ", "ಸೈಬರ್ ಅಪರಾಧ ಕಾನೂನುಗಳು"];

// Kannada keyword detection (maps Kannada input to English keywords for the knowledge base)
function kannadaToEnglishQuery(q: string): string {
  const map: [RegExp, string][] = [
    [/ನಮಸ್ಕಾರ|ಹಲೋ|ಹೇ/, "hello"],
    [/ಅಪಾಯ\s*ಅಂಕ|ರಿಸ್ಕ್\s*ಸ್ಕೋರ್/, "risk score"],
    [/ಬ್ಯಾಂಕಿಂಗ್\s*ಟ್ರೋಜನ್/, "banking trojan"],
    [/ಅಂಕಿಅಂಶ|ಸ್ಟ್ಯಾಟ್ಸ್|ಅವಲೋಕನ|ಸಾರಾಂಶ/, "stats"],
    [/ಅಭಿಯಾನ|ಕ್ಲಸ್ಟರ್/, "campaign"],
    [/ಬೆದರಿಕೆ|ಮಾಲ್‌ವೇರ್|ಟ್ರೋಜನ್/, "threat"],
    [/ಅಗ್ರ|ಅಪಾಯಕಾರಿ|ಅತ್ಯಧಿಕ/, "top"],
    [/APK|ಅಪ್‌ಲೋಡ್|ಸ್ಕ್ಯಾನ್|ವಿಶ್ಲೇಷಣೆ/, "apk"],
    [/ಅನುಮತಿ/, "permission"],
    [/ಕರ್ನಾಟಕ|ಜಿಲ್ಲೆ|ಬೆಂಗಳೂರು/, "karnataka"],
    [/ಕಾನೂನು|ಕಾಯ್ದೆ|ಸೆಕ್ಷನ್|FIR/, "law"],
    [/ನಿಖರತೆ|ಮಾದರಿ|ML/, "ml"],
    [/ಸಹಾಯ|ಏನು\s*ಮಾಡಬಹುದು/, "help"],
    [/IOC|ಸೂಚಕ/, "ioc"],
    [/ರಕ್ಷಕ್\s*ಎಂದರೇನು|ರಕ್ಷಕ್\s*ಬಗ್ಗೆ/, "about rakshak"],
    [/CAMP-\d+/, "camp-"],
  ];
  for (const [re, en] of map) {
    if (re.test(q)) {
      const campMatch = q.match(/CAMP-\d+/i);
      if (campMatch) return `tell me about ${campMatch[0]}`;
      return en;
    }
  }
  return q; // pass through if no match
}


// ── Knowledge base (English) — uses LIVE data ───────────────────────────────
function getAgentResponse(query: string, context: any, lang: Lang): string {
  // If Kannada, translate query to English keywords first
  const rawQ = query;
  const q = lang === "kn" ? kannadaToEnglishQuery(rawQ).toLowerCase().trim() : rawQ.toLowerCase().trim();
  const inv = context.investigations || [];
  const camps = context.campaigns || [];
  const stats = context.stats || {};

  // Greetings
  if (q.match(/^(hi|hello|hey|namaste|ನಮಸ್ಕಾರ|ಹಲೋ)/)) {
    return lang === "kn" ? KN.greeting : "Hello, Officer! I'm the RAKSHAK Intelligence Agent. Ask me about specific threats, risk scores, campaigns, or any investigation data. I have access to all live platform data.";
  }

  // Risk score queries
  if (q.includes("risk score") || q.includes("score of") || q.includes("risk of")) {
    const types = ["banking trojan", "sms interceptor", "credential stealer", "high-value fraud", "pos malware", "clean"];
    for (const t of types) {
      if (q.includes(t)) {
        const matches = inv.filter((i: any) => i.primaryThreatType?.toLowerCase().includes(t));
        if (matches.length > 0) {
          const scores = matches.map((m: any) => m.riskScore);
          const avg = Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length);
          const max = Math.max(...scores);
          const min = Math.min(...scores);
          const topSample = matches.sort((a: any, b: any) => b.riskScore - a.riskScore)[0]?.sampleName;
          if (lang === "kn") {
            return `${t.charAt(0).toUpperCase() + t.slice(1)} — ${matches.length} ${KN.samples_found}:\n• ${KN.average} ${KN.score}: ${avg}/100\n• ${KN.highest}: ${max}/100\n• ${KN.lowest}: ${min}/100\n• ${KN.top_sample}: ${topSample} (${KN.score}: ${max})`;
          }
          return `${t.charAt(0).toUpperCase() + t.slice(1)} — ${matches.length} samples found:\n• Average risk score: ${avg}/100\n• Highest: ${max}/100\n• Lowest: ${min}/100\n• Malicious: ${matches.filter((m: any) => m.verdict === "MALICIOUS").length}\n• Top sample: ${topSample} (score: ${max})`;
        }
      }
    }
    const nameMatch = inv.find((i: any) => q.includes(i.sampleName?.toLowerCase()));
    if (nameMatch) return `${nameMatch.sampleName}: ${lang === "kn" ? KN.score : "Risk score"} ${nameMatch.riskScore}/100, Verdict: ${nameMatch.verdict}, Threat: ${nameMatch.primaryThreatType}`;
    if (lang === "kn") {
      return `${KN.no_match}\n• ${KN.total_investigations}: ${stats.totalInvestigations || 0}\n• ${KN.critical_risk}: ${stats.criticalCount || 0}\n• ${KN.high_risk}: ${stats.highCount || 0}\n• ${KN.medium_risk}: ${stats.mediumCount || 0}\n• ${KN.low_risk}: ${stats.lowCount || 0}\n• ${KN.avg_risk_score}: ${stats.averageRiskScore || 0}/100`;
    }
    return `I couldn't find a specific match. Here are the current risk stats:\n• Total investigations: ${stats.totalInvestigations || 0}\n• Critical: ${stats.criticalCount || 0}\n• High: ${stats.highCount || 0}\n• Medium: ${stats.mediumCount || 0}\n• Low: ${stats.lowCount || 0}\n• Average risk: ${stats.averageRiskScore || 0}/100`;
  }

  // Campaign queries
  if (q.includes("camp-") || (q.includes("campaign") && q.match(/\d/))) {
    const campId = q.match(/camp-\d+/i)?.[0]?.toUpperCase();
    if (campId) {
      const camp = camps.find((c: any) => c.clusterId === campId);
      if (camp) return `${lang === "kn" ? KN.campaign : "Campaign"} ${camp.clusterId}:\n• ${camp.clusterName}\n• ${camp.sampleCount} samples\n• ${camp.topRiskLevel}\n• Avg: ${camp.averageRiskScore}`;
    }
    if (camps.length > 0) {
      const top5 = camps.slice(0, 5).map((c: any) => `• ${c.clusterId}: ${c.sampleCount} APKs, ${c.topRiskLevel}, avg ${c.averageRiskScore}`).join("\n");
      return `${lang === "kn" ? KN.fraud_clusters : "Top campaigns:"}\n${top5}`;
    }
  }

  // About
  if (q.includes("what is rakshak") || q.includes("about rakshak"))
    return lang === "kn" ? KN.about_rakshak : "RAKSHAK (Reliable, Automated, Knowledge-based Security for Karnataka) is an APK Fraud Intelligence Platform for Karnataka CB/CID. It uses ML (RandomForest + GradientBoosting) to detect malicious APKs, cluster fraud campaigns, and provide explainable threat intelligence.";

  // Stats
  if (q.includes("stats") || q.includes("overview") || q.includes("summary") || q.includes("dashboard") || (q.includes("how many") && (q.includes("investigation") || q.includes("sample") || q.includes("apk")))) {
    if (lang === "kn") {
      return `${KN.live_stats}\n• ${KN.total_investigations}: ${stats.totalInvestigations || 0}\n• ${KN.critical_risk}: ${stats.criticalCount || 0}\n• ${KN.high_risk}: ${stats.highCount || 0}\n• ${KN.medium_risk}: ${stats.mediumCount || 0}\n• ${KN.low_risk}: ${stats.lowCount || 0}\n• ${KN.active_campaigns}: ${stats.uniqueCampaigns || 0}\n• ${KN.avg_risk_score}: ${stats.averageRiskScore || 0}/100\n• ${KN.malicious_samples}: ${inv.filter((i: any) => i.verdict === "MALICIOUS").length}`;
    }
    return `Live Platform Stats:\n• Total investigations: ${stats.totalInvestigations || 0}\n• Critical risk: ${stats.criticalCount || 0}\n• High risk: ${stats.highCount || 0}\n• Medium risk: ${stats.mediumCount || 0}\n• Low risk: ${stats.lowCount || 0}\n• Active campaigns: ${stats.uniqueCampaigns || 0}\n• Average risk score: ${stats.averageRiskScore || 0}/100\n• Malicious samples: ${inv.filter((i: any) => i.verdict === "MALICIOUS").length}`;
  }

  // Campaigns list
  if (q.includes("campaign") || q.includes("cluster") || q.includes("gang")) {
    if (camps.length > 0) {
      const list = camps.slice(0, 6).map((c: any) => `• ${c.clusterId}: ${c.sampleCount} APKs, ${c.topRiskLevel}, avg ${c.averageRiskScore}`).join("\n");
      return `${camps.length} ${lang === "kn" ? KN.fraud_clusters : "fraud campaign clusters:"}\n${list}`;
    }
    return `${stats.uniqueCampaigns || 0} ${lang === "kn" ? KN.fraud_clusters : "campaign clusters identified."}`;
  }

  // Threat types
  if (q.includes("threat") || q.includes("malware") || q.includes("trojan") || q.includes("type")) {
    const typeCounts: Record<string, { count: number; scores: number[] }> = {};
    inv.forEach((i: any) => { const t = i.primaryThreatType || "Unknown"; if (!typeCounts[t]) typeCounts[t] = { count: 0, scores: [] }; typeCounts[t].count++; typeCounts[t].scores.push(i.riskScore); });
    const lines = Object.entries(typeCounts).sort((a, b) => b[1].count - a[1].count).slice(0, 6).map(([type, data]) => {
      const avg = Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length);
      return `• ${type}: ${data.count} samples, avg risk ${avg}/100`;
    });
    return `${lang === "kn" ? KN.threat_types : "Threat types detected:"}\n${lines.join("\n")}`;
  }

  // Top malicious
  if (q.includes("top") || q.includes("worst") || q.includes("dangerous") || q.includes("highest")) {
    const top5 = [...inv].sort((a: any, b: any) => b.riskScore - a.riskScore).slice(0, 5);
    if (top5.length > 0) {
      const lines = top5.map((i: any, idx: number) => `${idx + 1}. ${i.sampleName} — ${KN.score}: ${i.riskScore}, ${i.verdict}, ${i.primaryThreatType}`);
      return `${lang === "kn" ? KN.top_5 : "Top 5 highest risk samples:"}\n${lines.join("\n")}`;
    }
  }

  if (q.includes("upload") || q.includes("scan") || q.includes("analyze") || q.includes("apk"))
    return lang === "kn" ? KN.apk_help : "To analyze an APK: Go to 'APK Upload & Scan'. Drag-and-drop an APK file — the system auto-extracts SHA256, permissions, URLs, domains, IPs. Click 'Run Analysis' for ML scoring and a full investigation report.";

  if (q.includes("permission"))
    return lang === "kn" ? KN.permissions_info : "Dangerous permissions scored: BIND_ACCESSIBILITY_SERVICE (0.95), SEND_SMS (0.9), READ_SMS (0.85), REQUEST_INSTALL_PACKAGES (0.85), RECEIVE_SMS (0.8), SYSTEM_ALERT_WINDOW (0.7), CALL_PHONE (0.7), READ_CONTACTS (0.6). SMS + CONTACTS combo = phishing indicator.";

  if (q.includes("karnataka") || q.includes("district") || q.includes("bengaluru") || q.includes("bangalore"))
    return lang === "kn" ? KN.karnataka_data : "Karnataka district fraud cases: Bengaluru Urban (47), Mysuru (23), Mangaluru (18), Hubli-Dharwad (15), Bengaluru Rural (14), Belagavi (12), Davangere (11), Tumakuru (10), Ballari (9), Shivamogga (8), Hassan (7), Kalaburagi (6), Chitradurga (6), Raichur (5), Udupi (4). Total: 195 cases.";

  if (q.includes("accuracy") || q.includes("model") || q.includes("ml"))
    return lang === "kn" ? KN.ml_info : `ML Model: RandomForest(200) + GradientBoosting(150) ensemble.\nAccuracy: 62.5%, Precision: 60.5%, Recall: 50.5%, F1: 0.55\nCV F1: 0.60 ± 0.02, DBSCAN clusters: ${stats.uniqueCampaigns || 12}\nTraining: ${stats.totalInvestigations || 1000} samples, 15 features`;

  if (q.includes("law") || q.includes("legal") || q.includes("section") || q.includes("act") || q.includes("fir"))
    return lang === "kn" ? KN.laws : "Applicable laws:\n• IT Act Section 66C — Identity Theft\n• IT Act Section 66D — Cheating by Personation\n• IPC Section 420 — Cheating\n• IPC Section 468 — Forgery for Cheating\n• IPC Section 471 — Using forged document";

  if (q.includes("ioc") || q.includes("indicator"))
    return `IOCs tracked: Foreign transactions (${inv.filter((i: any) => i.is_foreign).length}), Previous fraud (${inv.filter((i: any) => i.previous_fraud).length}), High-risk country (${inv.filter((i: any) => i.high_risk_country).length}), Off-hours activity, Suspicious domains, Direct IP connections.`;

  if (q.includes("help") || q.includes("what can you"))
    return lang === "kn" ? KN.help : "I can answer with REAL DATA:\n• \"Risk score of Banking Trojan\"\n• \"Show stats\"\n• \"Top 5 dangerous samples\"\n• \"Tell me about CAMP-003\"\n• \"Threat types detected\"\n• \"Karnataka district data\"\n• \"Cybercrime laws\"\n• \"ML model accuracy\"";

  // Fallback
  if (lang === "kn") return `${KN.fallback_prefix} ${stats.totalInvestigations || 0} ${KN.fallback_suffix}`;
  return `I have data on ${stats.totalInvestigations || 0} investigations and ${camps.length || 0} campaigns. Try asking:\n• "Risk score of [threat type]"\n• "Show stats"\n• "Top dangerous samples"\n• "Tell me about CAMP-003"`;
}


// ── Speech helpers ──────────────────────────────────────────────────────────
function speak(text: string, lang: Lang) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang === "kn" ? "kn-IN" : "en-IN";
  utter.rate = 0.95;
  utter.pitch = 1;
  const voices = window.speechSynthesis.getVoices();
  const match = voices.find(v => v.lang.startsWith(lang === "kn" ? "kn" : "en"));
  if (match) utter.voice = match;
  window.speechSynthesis.speak(utter);
}

// ── Main component ──────────────────────────────────────────────────────────
export function IntelligenceAgent() {
  const [isOpen, setIsOpen] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [context, setContext] = useState<any>({});
  const [isListening, setIsListening] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [voiceStatus, setVoiceStatus] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Refs to always have latest values in callbacks
  const contextRef = useRef(context);
  const langRef = useRef(lang);
  const ttsRef = useRef(ttsEnabled);
  useEffect(() => { contextRef.current = context; }, [context]);
  useEffect(() => { langRef.current = lang; }, [lang]);
  useEffect(() => { ttsRef.current = ttsEnabled; }, [ttsEnabled]);

  // Welcome message
  useEffect(() => {
    setMessages([{
      role: "agent",
      text: lang === "kn" ? KN.welcome : "Hello, Officer! I'm the RAKSHAK Intelligence Agent. Ask me anything about APK fraud, threat intelligence, or platform operations.",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    }]);
  }, [lang]);

  // Fetch context data
  useEffect(() => {
    fetch("/api/dashboard/stats").then(r => r.ok ? r.json() : null).then(d => d && setContext((c: any) => ({ ...c, stats: d }))).catch(() => {});
    fetch("/api/investigations").then(r => r.ok ? r.json() : []).then(d => Array.isArray(d) && setContext((c: any) => ({ ...c, investigations: d }))).catch(() => {});
    fetch("/api/campaigns").then(r => r.ok ? r.json() : []).then(d => Array.isArray(d) && setContext((c: any) => ({ ...c, campaigns: d }))).catch(() => {});
  }, []);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  // Load voices
  useEffect(() => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }
  }, []);

  // Core send function — takes text directly, reads context from ref
  function handleSend(text: string) {
    const msg = text.trim();
    if (!msg) return;
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const currentLang = langRef.current;
    const currentCtx = contextRef.current;
    const currentTts = ttsRef.current;

    setMessages(prev => [...prev, { role: "user", text: msg, time: now }]);
    setInput("");

    setTimeout(() => {
      const response = getAgentResponse(msg, currentCtx, currentLang);
      setMessages(prev => [...prev, {
        role: "agent",
        text: response,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      }]);
      if (currentTts) speak(response, currentLang);
    }, 500);
  }

  // Text input send
  function onSendClick() {
    if (input.trim()) handleSend(input);
  }

  // ── Voice input ──
  const retryCountRef = useRef(0);

  function startListening() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setVoiceStatus("❌ Not supported. Use Chrome browser.");
      setTimeout(() => setVoiceStatus(""), 4000);
      return;
    }

    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch {}
      recognitionRef.current = null;
    }

    setVoiceStatus("⏳ Requesting microphone...");

    navigator.mediaDevices.getUserMedia({ audio: true })
      .then((stream) => {
        stream.getTracks().forEach(t => t.stop());
        attemptRecognition(SR);
      })
      .catch((err) => {
        if (err.name === "NotAllowedError") {
          setVoiceStatus("❌ Mic blocked. Click 🔒 in address bar → Allow mic → Reload.");
        } else if (err.name === "NotFoundError") {
          setVoiceStatus("❌ No microphone found.");
        } else {
          setVoiceStatus("❌ " + err.message);
        }
        setTimeout(() => setVoiceStatus(""), 6000);
      });
  }

  function attemptRecognition(SR: any) {
    const rec = new SR();
    rec.lang = langRef.current === "kn" ? "kn-IN" : "en-US";
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.continuous = false;

    rec.onstart = () => {
      setIsListening(true);
      retryCountRef.current = 0;
      setVoiceStatus("🎤 Listening… speak now");
    };

    rec.onresult = (e: any) => {
      const result = e.results[e.results.length - 1];
      const transcript = result[0].transcript;
      setInput(transcript);

      if (result.isFinal && transcript.trim()) {
        setVoiceStatus("✓ " + transcript.trim().slice(0, 50));
        setIsListening(false);
        recognitionRef.current = null;
        setTimeout(() => {
          handleSend(transcript.trim());
          setVoiceStatus("");
        }, 400);
      }
    };

    rec.onerror = (e: any) => {
      if (e.error === "network" && retryCountRef.current < 2) {
        retryCountRef.current++;
        setVoiceStatus(`⏳ Network issue, retrying (${retryCountRef.current}/2)...`);
        recognitionRef.current = null;
        setTimeout(() => attemptRecognition(SR), 500);
        return;
      }

      let errMsg = "";
      switch (e.error) {
        case "not-allowed": errMsg = "❌ Mic blocked by browser."; break;
        case "no-speech": errMsg = "🔇 No speech heard. Try again."; break;
        case "audio-capture": errMsg = "❌ No microphone found."; break;
        case "network": errMsg = "❌ Network error — Chrome needs internet for voice. Connect to WiFi and retry."; break;
        case "aborted": return;
        default: errMsg = "❌ Error: " + e.error;
      }
      setVoiceStatus(errMsg);
      setIsListening(false);
      recognitionRef.current = null;
      setTimeout(() => setVoiceStatus(""), 6000);
    };

    rec.onend = () => { setIsListening(false); };

    recognitionRef.current = rec;
    rec.start();
  }

  function stopListening() {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      recognitionRef.current = null;
    }
    setIsListening(false);
    setVoiceStatus("");
  }

  function toggleVoice() {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }

  const quickSuggestions = lang === "kn" ? QUICK_KN : QUICK_EN;

  return (
    <>
      {/* Floating button */}
      {!isOpen && (
        <button onClick={() => setIsOpen(true)} className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:scale-110 transition-transform animate-pulse-glow" aria-label="Open Intelligence Agent">
          <Bot className="h-6 w-6" />
        </button>
      )}

      {/* Chat panel */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[400px] max-w-[calc(100vw-2rem)] h-[560px] max-h-[calc(100vh-4rem)] rounded-xl border border-border bg-card shadow-2xl flex flex-col overflow-hidden animate-slide-up">
          {/* Header */}
          <div className="flex items-center justify-between p-3 border-b border-border bg-muted/30">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center">
                <ShieldAlert className="h-4 w-4 text-primary" />
              </div>
              <div>
                <div className="text-xs font-bold neon-text">
                  {lang === "kn" ? KN.agent_name : "Intelligence Agent"}
                </div>
                <div className="text-[9px] text-muted-foreground flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  {lang === "kn" ? KN.online : "Online • RAKSHAK AI"}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {/* Mic on/off toggle */}
              <button
                onClick={() => { setMicEnabled(m => !m); if (isListening) stopListening(); }}
                className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${micEnabled ? "hover:bg-muted" : "hover:bg-muted opacity-50"}`}
                aria-label={micEnabled ? "Disable microphone" : "Enable microphone"}
                title={micEnabled ? "Mic ON — click to disable" : "Mic OFF — click to enable"}
              >
                {micEnabled ? <Mic className="h-3.5 w-3.5 text-green-600" /> : <MicOff className="h-3.5 w-3.5 text-muted-foreground" />}
              </button>
              <button onClick={() => setLang(l => l === "en" ? "kn" : "en")} className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-muted transition-colors" aria-label="Toggle language" title={lang === "en" ? "Switch to ಕನ್ನಡ" : "Switch to English"}>
                <Languages className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => { setTtsEnabled(t => !t); window.speechSynthesis?.cancel(); }} className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-muted transition-colors" aria-label="Toggle voice">
                {ttsEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-muted-foreground" />}
              </button>
              <button onClick={() => { setIsOpen(false); window.speechSynthesis?.cancel(); stopListening(); }} className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-muted transition-colors" aria-label="Close chat">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Status bar */}
          <div className="px-3 py-1.5 bg-primary/5 border-b border-border/50 flex items-center justify-between">
            <span className="text-[9px] text-muted-foreground uppercase tracking-wider">
              {lang === "kn" ? "ಭಾಷೆ: ಕನ್ನಡ" : "Language: English"}
            </span>
            <div className="flex items-center gap-2">
              <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${micEnabled ? "bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400" : "bg-muted text-muted-foreground"}`}>
                {micEnabled ? "🎤 Mic ON" : "🔇 Mic OFF"}
              </span>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-bold">
                {lang === "kn" ? "ಕನ್ನಡ" : "EN"}
              </span>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${msg.role === "agent" ? "bg-primary/15" : "bg-muted"}`}>
                  {msg.role === "agent" ? <Bot className="h-3 w-3 text-primary" /> : <User className="h-3 w-3" />}
                </div>
                <div className={`max-w-[80%] ${msg.role === "user" ? "text-right" : ""}`}>
                  <div className={`inline-block p-2.5 rounded-lg text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === "agent" ? "bg-muted/50 border border-border/50 text-foreground" : "bg-primary text-primary-foreground"
                  }`}>
                    {msg.text}
                  </div>
                  <div className="text-[9px] text-muted-foreground mt-0.5 px-1">{msg.time}</div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input area */}
          <div className="p-3 border-t border-border bg-muted/20">
            <div className="flex gap-2">
              {/* Mic button */}
              <button
                onClick={() => {
                  if (!micEnabled) {
                    setVoiceStatus("🔇 Mic is OFF. Enable it from the header toggle.");
                    setTimeout(() => setVoiceStatus(""), 3000);
                    return;
                  }
                  toggleVoice();
                }}
                className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all shrink-0 ${
                  !micEnabled
                    ? "bg-muted/50 text-muted-foreground cursor-not-allowed"
                    : isListening
                    ? "bg-red-500 text-white animate-pulse"
                    : "bg-muted hover:bg-muted/80 text-foreground"
                }`}
                aria-label={!micEnabled ? "Mic disabled" : isListening ? "Stop listening" : "Start voice input"}
                title={!micEnabled ? "Mic is OFF — enable from header" : isListening ? "Click to stop" : "Click to speak"}
              >
                {!micEnabled ? <MicOff className="h-4 w-4" /> : isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && onSendClick()}
                placeholder={isListening ? (lang === "kn" ? KN.listening : "Listening… speak now") : (lang === "kn" ? KN.placeholder : "Ask about threats, APKs, laws...")}
                className="flex-1 px-3 py-2 rounded-lg bg-background border border-border text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                aria-label="Chat message input"
              />
              <button onClick={onSendClick} className="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center hover:opacity-90 transition-opacity shrink-0" aria-label="Send message">
                <Send className="h-4 w-4" />
              </button>
            </div>

            {/* Voice status feedback */}
            {(isListening || voiceStatus) && (
              <div className="flex items-center gap-2 mt-2 px-1">
                {isListening && (
                  <div className="flex gap-0.5">
                    {[3, 4, 2, 5, 3].map((h, i) => (
                      <div key={i} className="w-1 bg-red-500 rounded-full animate-pulse" style={{ height: h * 4, animationDelay: `${i * 120}ms` }} />
                    ))}
                  </div>
                )}
                <span className={`text-[10px] ${isListening ? "text-red-500" : voiceStatus.includes("Error") || voiceStatus.includes("denied") ? "text-red-500" : "text-green-600"}`}>
                  {voiceStatus || (lang === "kn" ? KN.listening : "Listening… speak now")}
                </span>
              </div>
            )}

            {/* Quick suggestions */}
            {!isListening && !voiceStatus && (
              <div className="flex gap-2 mt-2 overflow-x-auto">
                {quickSuggestions.map((q, i) => (
                  <button key={i} onClick={() => setInput(q)} className="text-[9px] px-2 py-1 rounded-full bg-muted border border-border/50 hover:border-primary/30 transition-colors whitespace-nowrap shrink-0">
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
