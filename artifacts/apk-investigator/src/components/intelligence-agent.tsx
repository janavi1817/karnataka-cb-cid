import React, { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Bot, User, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Message {
  role: "user" | "agent";
  text: string;
  time: string;
}

// Knowledge base for the intelligence agent
function getAgentResponse(query: string, context: any): string {
  const q = query.toLowerCase().trim();

  // Greetings
  if (q.match(/^(hi|hello|hey|namaste)/)) return "Hello, Officer! I'm the RAKSHAK Intelligence Agent. I can help you with APK fraud analysis, threat intelligence, Karnataka cybercrime data, and platform operations. What would you like to know?";

  // Platform info
  if (q.includes("what is rakshak") || q.includes("about rakshak") || q.includes("what does rakshak do"))
    return "RAKSHAK (Reliable, Automated, Knowledge-based Security for Karnataka) is an APK Fraud Intelligence Platform built for Karnataka CB/CID. It uses ML-powered analysis (RandomForest + GradientBoosting ensemble) to detect malicious APKs, cluster fraud campaigns, and provide explainable threat intelligence.";

  // ML model
  if (q.includes("accuracy") || q.includes("model") || q.includes("ml") || q.includes("machine learning"))
    return `The RAKSHAK ML engine uses an ensemble of RandomForest (200 trees) + GradientBoosting (150 trees). It trains on ${context.stats?.totalInvestigations || 1000} samples with 15 engineered features. The model achieves ~62.5% accuracy with F1 score of 0.55. DBSCAN clustering identifies ${context.stats?.uniqueCampaigns || 12} fraud campaign clusters.`;

  // Stats
  if (q.includes("how many") && (q.includes("investigation") || q.includes("sample") || q.includes("apk")))
    return `Currently tracking ${context.stats?.totalInvestigations || 200} investigations. ${context.stats?.criticalCount || 0} are Critical risk, with ${context.stats?.uniqueCampaigns || 12} active campaign clusters identified.`;

  // Campaigns
  if (q.includes("campaign") || q.includes("cluster") || q.includes("gang"))
    return `RAKSHAK has identified ${context.stats?.uniqueCampaigns || 12} fraud campaign clusters using DBSCAN clustering. Each cluster groups APKs that share similar fraud patterns — same transaction amounts, timing, geographic origin, and risk factors. Navigate to the Campaigns page to see all clusters.`;

  // APK analysis
  if (q.includes("upload") || q.includes("scan") || q.includes("analyze") || q.includes("apk"))
    return "To analyze an APK: Go to 'APK Upload & Scan' in the sidebar. You can drag-and-drop an APK file or click to browse. The system auto-extracts SHA256, permissions, URLs, domains, and IPs. Then click 'Run Analysis' — the ML engine scores it and generates a full investigation report with behaviors, IOCs, and MITRE ATT&CK mapping.";

  // Permissions
  if (q.includes("permission") || q.includes("dangerous"))
    return "RAKSHAK scores 13 Android permissions by risk: BIND_ACCESSIBILITY_SERVICE (0.95), SEND_SMS (0.9), READ_SMS (0.85), REQUEST_INSTALL_PACKAGES (0.85), RECEIVE_SMS (0.8), SYSTEM_ALERT_WINDOW (0.7), CALL_PHONE (0.7), READ_CONTACTS (0.6), READ_PHONE_STATE (0.6). The SMS + CONTACTS combination is a classic phishing/banking trojan indicator.";

  // Karnataka
  if (q.includes("karnataka") || q.includes("district") || q.includes("bengaluru") || q.includes("bangalore"))
    return "RAKSHAK monitors 15 Karnataka districts. Bengaluru Urban has the highest fraud cases (47), followed by Mysuru (23), Mangaluru (18), and Hubli-Dharwad (15). The platform is designed for Karnataka CB/CID officers to track APK-based fraud across the state.";

  // Threat types
  if (q.includes("threat") || q.includes("malware") || q.includes("trojan") || q.includes("type"))
    return "RAKSHAK classifies threats into: Banking Trojan (overlay attacks), SMS Interceptor (OTP theft), Credential Stealer (phishing), High-Value Fraud (large transactions), and POS Malware. Classification is based on ML feature analysis — permission patterns, domain TLDs, transaction amounts, and geographic risk factors.";

  // IOC
  if (q.includes("ioc") || q.includes("indicator") || q.includes("compromise"))
    return "IOCs (Indicators of Compromise) are extracted from each investigation: foreign transaction flags, high-risk country origins, previous fraud history, off-hours activity, suspicious domains (.tk, .xyz, .ru), and embedded IP addresses. These are aggregated on the dashboard's IOC chart.";

  // Network graph
  if (q.includes("network") || q.includes("graph") || q.includes("tree") || q.includes("decision"))
    return "The Network Graph page shows a decision tree visualization. The root node is 'RAKSHAK Threat Intelligence', branching into campaign clusters, which further branch into individual APK samples. Click any campaign to expand its members. Each node shows risk score and verdict (MALICIOUS/SUSPICIOUS/CLEAN).";

  // Laws
  if (q.includes("law") || q.includes("legal") || q.includes("section") || q.includes("act") || q.includes("fir"))
    return "Applicable laws for APK fraud in India: IT Act Section 66C (Identity Theft), IT Act Section 66D (Cheating by Personation using Computer), IPC Section 420 (Cheating), IPC Section 468 (Forgery for Cheating). For filing FIRs, officers should reference the investigation report's IOCs and campaign attribution.";

  // Help
  if (q.includes("help") || q.includes("what can you"))
    return "I can help with:\n• Platform usage (how to upload APKs, read reports)\n• ML model details (accuracy, features, clustering)\n• Threat intelligence (IOCs, campaigns, threat types)\n• Karnataka district data\n• Cybercrime laws and FIR guidance\n• Technical details (permissions, domains, code analysis)\n\nJust ask!";

  // Fallback
  return "I'm not sure about that specific topic. I can help with: APK analysis, ML model details, threat intelligence, Karnataka district data, cybercrime laws, and platform operations. Try asking about one of these areas!";
}

export function IntelligenceAgent() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: "agent", text: "Hello, Officer! I'm the RAKSHAK Intelligence Agent. Ask me anything about APK fraud, threat intelligence, or platform operations.", time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
  ]);
  const [input, setInput] = useState("");
  const [context, setContext] = useState<any>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch context data
  useEffect(() => {
    fetch("/api/dashboard/stats").then(r => r.ok ? r.json() : null).then(d => d && setContext((c: any) => ({ ...c, stats: d }))).catch(() => {});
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
              {["What is RAKSHAK?", "How to scan APK?", "Show stats", "Cybercrime laws"].map(q => (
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
