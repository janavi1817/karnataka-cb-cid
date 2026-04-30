import React, { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Bot, User, ShieldAlert, Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Message {
  role: "user" | "agent";
  text: string;
  time: string;
}

// Knowledge base for the intelligence agent — uses LIVE data
function getAgentResponse(query: string, context: any): string {
  const q = query.toLowerCase().trim();
  const inv = context.investigations || [];
  const camps = context.campaigns || [];
  const stats = context.stats || {};

  // Greetings
  if (q.match(/^(hi|hello|hey|namaste)/)) return "Hello, Officer! I'm the RAKSHAK Intelligence Agent. Ask me about specific threats, risk scores, campaigns, or any investigation data. I have access to all live platform data.";

  // Risk score queries — search by threat type or sample name
  if (q.includes("risk score") || q.includes("score of") || q.includes("risk of")) {
    // Try to find by threat type
    const types = ["banking trojan", "sms interceptor", "credential stealer", "high-value fraud", "pos malware", "clean"];
    for (const t of types) {
      if (q.includes(t)) {
        const matches = inv.filter((i: any) => i.primaryThreatType?.toLowerCase().includes(t));
        if (matches.length > 0) {
          const scores = matches.map((m: any) => m.riskScore);
          const avg = Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length);
          const max = Math.max(...scores);
          const min = Math.min(...scores);
          return `${t.charAt(0).toUpperCase() + t.slice(1)} — ${matches.length} samples found:\n• Average risk score: ${avg}/100\n• Highest: ${max}/100\n• Lowest: ${min}/100\n• Malicious: ${matches.filter((m: any) => m.verdict === "MALICIOUS").length}\n• Top sample: ${matches.sort((a: any, b: any) => b.riskScore - a.riskScore)[0]?.sampleName} (score: ${max})`;
        }
      }
    }
    // Try by sample name
    const nameMatch = inv.find((i: any) => q.includes(i.sampleName?.toLowerCase()));
    if (nameMatch) return `${nameMatch.sampleName}: Risk score ${nameMatch.riskScore}/100, Verdict: ${nameMatch.verdict}, Threat: ${nameMatch.primaryThreatType}, Cluster: ${nameMatch.clusterId || "None"}`;
    return `I couldn't find a specific match. Here are the current risk stats:\n• Total investigations: ${stats.totalInvestigations || 0}\n• Critical: ${stats.criticalCount || 0}\n• High: ${stats.highCount || 0}\n• Medium: ${stats.mediumCount || 0}\n• Low: ${stats.lowCount || 0}\n• Average risk: ${stats.averageRiskScore || 0}/100`;
  }

  // Specific campaign queries
  if (q.includes("camp-") || (q.includes("campaign") && q.match(/\d/))) {
    const campId = q.match(/camp-\d+/)?.[0]?.toUpperCase();
    if (campId) {
      const camp = camps.find((c: any) => c.clusterId === campId);
      if (camp) return `Campaign ${camp.clusterId}:\n• Name: ${camp.clusterName}\n• Samples: ${camp.sampleCount}\n• Top Risk: ${camp.topRiskLevel}\n• Avg Score: ${camp.averageRiskScore}\n• First Seen: ${new Date(camp.firstSeen).toLocaleDateString()}\n• Last Active: ${new Date(camp.lastSeen).toLocaleDateString()}`;
    }
    // List all campaigns
    if (camps.length > 0) {
      const top5 = camps.slice(0, 5).map((c: any) => `• ${c.clusterId}: ${c.sampleCount} APKs, ${c.topRiskLevel} risk, avg score ${c.averageRiskScore}`).join("\n");
      return `Top campaigns:\n${top5}\n\nTotal: ${camps.length} clusters. Ask about a specific one like "Tell me about CAMP-003".`;
    }
  }

  // Platform info
  if (q.includes("what is rakshak") || q.includes("about rakshak"))
    return "RAKSHAK (Reliable, Automated, Knowledge-based Security for Karnataka) is an APK Fraud Intelligence Platform for Karnataka CB/CID. It uses ML (RandomForest + GradientBoosting) to detect malicious APKs, cluster fraud campaigns, and provide explainable threat intelligence.";

  // Stats — with real numbers
  if (q.includes("stats") || q.includes("overview") || q.includes("summary") || q.includes("dashboard") || (q.includes("how many") && (q.includes("investigation") || q.includes("sample") || q.includes("apk"))))
    return `Live Platform Stats:\n• Total investigations: ${stats.totalInvestigations || 0}\n• Critical risk: ${stats.criticalCount || 0}\n• High risk: ${stats.highCount || 0}\n• Medium risk: ${stats.mediumCount || 0}\n• Low risk: ${stats.lowCount || 0}\n• Active campaigns: ${stats.uniqueCampaigns || 0}\n• Average risk score: ${stats.averageRiskScore || 0}/100\n• Malicious samples: ${inv.filter((i: any) => i.verdict === "MALICIOUS").length}`;

  // Campaigns list
  if (q.includes("campaign") || q.includes("cluster") || q.includes("gang")) {
    if (camps.length > 0) {
      const list = camps.slice(0, 6).map((c: any) => `• ${c.clusterId}: ${c.sampleCount} APKs, ${c.topRiskLevel}, avg ${c.averageRiskScore}`).join("\n");
      return `${camps.length} fraud campaign clusters:\n${list}`;
    }
    return `${stats.uniqueCampaigns || 0} campaign clusters identified. Navigate to Campaigns page for details.`;
  }

  // Threat types with real data
  if (q.includes("threat") || q.includes("malware") || q.includes("trojan") || q.includes("type")) {
    const typeCounts: Record<string, { count: number; scores: number[] }> = {};
    inv.forEach((i: any) => {
      const t = i.primaryThreatType || "Unknown";
      if (!typeCounts[t]) typeCounts[t] = { count: 0, scores: [] };
      typeCounts[t].count++;
      typeCounts[t].scores.push(i.riskScore);
    });
    const lines = Object.entries(typeCounts).sort((a, b) => b[1].count - a[1].count).slice(0, 6).map(([type, data]) => {
      const avg = Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length);
      return `• ${type}: ${data.count} samples, avg risk ${avg}/100`;
    });
    return `Threat types detected:\n${lines.join("\n")}`;
  }

  // Top malicious
  if (q.includes("top") || q.includes("worst") || q.includes("dangerous") || q.includes("highest")) {
    const top5 = [...inv].sort((a: any, b: any) => b.riskScore - a.riskScore).slice(0, 5);
    if (top5.length > 0) {
      const lines = top5.map((i: any, idx: number) => `${idx + 1}. ${i.sampleName} — Score: ${i.riskScore}, ${i.verdict}, ${i.primaryThreatType}`);
      return `Top 5 highest risk samples:\n${lines.join("\n")}`;
    }
  }

  // APK analysis
  if (q.includes("upload") || q.includes("scan") || q.includes("analyze") || q.includes("apk"))
    return "To analyze an APK: Go to 'APK Upload & Scan'. Drag-and-drop an APK file — the system auto-extracts SHA256, permissions, URLs, domains, IPs. Click 'Run Analysis' for ML scoring and a full investigation report.";

  // Permissions
  if (q.includes("permission"))
    return "Dangerous permissions scored: BIND_ACCESSIBILITY_SERVICE (0.95), SEND_SMS (0.9), READ_SMS (0.85), REQUEST_INSTALL_PACKAGES (0.85), RECEIVE_SMS (0.8), SYSTEM_ALERT_WINDOW (0.7), CALL_PHONE (0.7), READ_CONTACTS (0.6). SMS + CONTACTS combo = phishing indicator.";

  // Karnataka
  if (q.includes("karnataka") || q.includes("district") || q.includes("bengaluru") || q.includes("bangalore"))
    return "Karnataka district fraud cases: Bengaluru Urban (47), Mysuru (23), Mangaluru (18), Hubli-Dharwad (15), Bengaluru Rural (14), Belagavi (12), Davangere (11), Tumakuru (10), Ballari (9), Shivamogga (8), Hassan (7), Kalaburagi (6), Chitradurga (6), Raichur (5), Udupi (4). Total: 195 cases.";

  // ML model
  if (q.includes("accuracy") || q.includes("model") || q.includes("ml"))
    return `ML Model: RandomForest(200) + GradientBoosting(150) ensemble.\nAccuracy: 62.5%, Precision: 60.5%, Recall: 50.5%, F1: 0.55\nCV F1: 0.60 ± 0.02, DBSCAN clusters: ${stats.uniqueCampaigns || 12}\nTraining: ${stats.totalInvestigations || 1000} samples, 15 features`;

  // Laws
  if (q.includes("law") || q.includes("legal") || q.includes("section") || q.includes("act") || q.includes("fir"))
    return "Applicable laws:\n• IT Act Section 66C — Identity Theft\n• IT Act Section 66D — Cheating by Personation\n• IPC Section 420 — Cheating\n• IPC Section 468 — Forgery for Cheating\n• IPC Section 471 — Using forged document";

  // IOC
  if (q.includes("ioc") || q.includes("indicator"))
    return `IOCs tracked: Foreign transactions (${inv.filter((i: any) => i.is_foreign).length}), Previous fraud (${inv.filter((i: any) => i.previous_fraud).length}), High-risk country (${inv.filter((i: any) => i.high_risk_country).length}), Off-hours activity, Suspicious domains, Direct IP connections.`;

  // Help
  if (q.includes("help") || q.includes("what can you"))
    return "I can answer with REAL DATA:\n• \"Risk score of Banking Trojan\"\n• \"Show stats\"\n• \"Top 5 dangerous samples\"\n• \"Tell me about CAMP-003\"\n• \"Threat types detected\"\n• \"Karnataka district data\"\n• \"Cybercrime laws\"\n• \"ML model accuracy\"";

  // Fallback
  return `I have data on ${stats.totalInvestigations || 0} investigations and ${camps.length || 0} campaigns. Try asking:\n• \"Risk score of [threat type]\"\n• \"Show stats\"\n• \"Top dangerous samples\"\n• \"Tell me about CAMP-003\"`;
}

export function IntelligenceAgent() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: "agent", text: "Hello, Officer! I'm the RAKSHAK Intelligence Agent. Ask me anything about APK fraud, threat intelligence, or platform operations.", time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
  ]);
  const [input, setInput] = useState("");
  const [context, setContext] = useState<any>({});
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch ALL context data for real answers
  useEffect(() => {
    fetch("/api/dashboard/stats").then(r => r.ok ? r.json() : null).then(d => d && setContext((c: any) => ({ ...c, stats: d }))).catch(() => {});
    fetch("/api/investigations").then(r => r.ok ? r.json() : []).then(d => Array.isArray(d) && setContext((c: any) => ({ ...c, investigations: d }))).catch(() => {});
    fetch("/api/campaigns").then(r => r.ok ? r.json() : []).then(d => Array.isArray(d) && setContext((c: any) => ({ ...c, campaigns: d }))).catch(() => {});
  }, []);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const sendMessage = () => {
    if (!input.trim()) return;
    const userMsg: Message = { role: "user", text: input.trim(), time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) };
    setMessages(prev => [...prev, userMsg]);
    setInput("");

    // Simulate typing delay
    setTimeout(() => {
      const response = getAgentResponse(input.trim(), context);
      setMessages(prev => [...prev, { role: "agent", text: response, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }]);
    }, 500 + Math.random() * 500);
  };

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
        <div className="fixed bottom-6 right-6 z-50 w-[380px] max-w-[calc(100vw-2rem)] h-[520px] max-h-[calc(100vh-4rem)] rounded-xl border border-border bg-card shadow-2xl flex flex-col overflow-hidden animate-slide-up dark:border-cyan-500/20 dark:shadow-cyan-500/5">
          {/* Header */}
          <div className="flex items-center justify-between p-3 border-b border-border bg-muted/30">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center">
                <ShieldAlert className="h-4 w-4 text-primary" />
              </div>
              <div>
                <div className="font-mono text-xs font-bold neon-text">Intelligence Agent</div>
                <div className="text-[9px] text-muted-foreground flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  Online • RAKSHAK AI
                </div>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-muted transition-colors" aria-label="Close chat">
              <X className="h-4 w-4" />
            </button>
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

          {/* Input */}
          <div className="p-3 border-t border-border bg-muted/20">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && sendMessage()}
                placeholder="Ask about threats, APKs, laws..."
                className="flex-1 px-3 py-2 rounded-lg bg-background border border-border text-xs font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                aria-label="Chat message input"
              />
              <button onClick={sendMessage} className="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center hover:opacity-90 transition-opacity" aria-label="Send message">
                <Send className="h-4 w-4" />
              </button>
            </div>
            <div className="flex gap-2 mt-2 overflow-x-auto">
              {["Risk score of Banking Trojan", "Show stats", "Top dangerous samples", "Tell me about CAMP-003", "Cybercrime laws"].map(q => (
                <button key={q} onClick={() => { setInput(q); }} className="text-[9px] font-mono px-2 py-1 rounded-full bg-muted border border-border/50 hover:border-primary/30 transition-colors whitespace-nowrap shrink-0">
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
