import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileBarChart, Download, Calendar, MapPin, ShieldAlert, Clock, CheckCircle2, FileText } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { DISTRICTS } from "@/lib/constants";

const REPORT_TYPES = [
  { id: "district-summary", name: "District Summary Report", description: "Complete fraud intelligence summary for a specific district", icon: MapPin },
  { id: "threat-analysis", name: "Threat Analysis Report", description: "Detailed threat breakdown with risk scores and campaign data", icon: ShieldAlert },
  { id: "weekly-brief", name: "Weekly Intelligence Brief", description: "Weekly summary of new cases, trends, and recommendations", icon: Calendar },
  { id: "campaign-report", name: "Campaign Investigation Report", description: "Detailed report on identified fraud campaign clusters", icon: FileBarChart },
];

interface GeneratedReport {
  id: string;
  type: string;
  district: string;
  generatedAt: string;
  status: "ready" | "generating";
}

export default function Reports() {
  const { officer } = useAuth();
  const [selectedType, setSelectedType] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState(officer?.district || "");
  const [reports, setReports] = useState<GeneratedReport[]>([
    { id: "RPT-001", type: "District Summary Report", district: officer?.district || "Bengaluru Urban", generatedAt: new Date(Date.now() - 86400000).toISOString(), status: "ready" },
    { id: "RPT-002", type: "Weekly Intelligence Brief", district: officer?.district || "Bengaluru Urban", generatedAt: new Date(Date.now() - 3 * 86400000).toISOString(), status: "ready" },
  ]);
  const [generating, setGenerating] = useState(false);

  const handleGenerate = () => {
    if (!selectedType || !selectedDistrict) return;
    setGenerating(true);
    const typeName = REPORT_TYPES.find(r => r.id === selectedType)?.name || selectedType;
    const newReport: GeneratedReport = {
      id: `RPT-${String(reports.length + 1).padStart(3, "0")}`,
      type: typeName,
      district: selectedDistrict,
      generatedAt: new Date().toISOString(),
      status: "generating",
    };
    setReports(prev => [newReport, ...prev]);
    setTimeout(() => {
      setReports(prev => prev.map(r => r.id === newReport.id ? { ...r, status: "ready" } : r));
      setGenerating(false);
    }, 2000);
  };

  const handleDownload = (report: GeneratedReport) => {
    const content = `RAKSHAK — ${report.type}\nDistrict: ${report.district}\nGenerated: ${new Date(report.generatedAt).toLocaleString()}\nReport ID: ${report.id}\n\n--- SUMMARY ---\nThis is an auto-generated intelligence report for ${report.district} district.\nFor full analysis, refer to the RAKSHAK platform dashboard.\n\n© 2026 Karnataka Police CB/CID`;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report.id}-${report.district.replace(/\s/g, "-")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold flex items-center gap-2">
          <FileBarChart className="h-5 w-5 text-primary" /> Reports
        </h1>
        <p className="text-muted-foreground text-sm mt-0.5">Generate and download district-specific intelligence reports</p>
      </div>

      {/* Report Generator */}
      <Card className="cyber-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Generate New Report</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Report type */}
            <div className="md:col-span-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">Report Type</label>
              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Select report type" /></SelectTrigger>
                <SelectContent>
                  {REPORT_TYPES.map(r => (
                    <SelectItem key={r.id} value={r.id} className="text-xs">{r.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {/* District */}
            <div>
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">District</label>
              <Select value={selectedDistrict} onValueChange={setSelectedDistrict}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Select district" /></SelectTrigger>
                <SelectContent>
                  {DISTRICTS.map(d => (
                    <SelectItem key={d} value={d} className="text-xs">{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {/* Generate button */}
            <div className="flex items-end">
              <Button onClick={handleGenerate} disabled={!selectedType || !selectedDistrict || generating} className="w-full h-9 text-xs gap-1.5">
                {generating ? (
                  <><div className="h-3 w-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Generating...</>
                ) : (
                  <><FileBarChart className="h-3.5 w-3.5" /> Generate Report</>
                )}
              </Button>
            </div>
          </div>

          {/* Report type descriptions */}
          {selectedType && (
            <div className="mt-4 p-3 rounded-lg bg-muted/30 border border-border/50">
              <p className="text-xs text-muted-foreground">
                {REPORT_TYPES.find(r => r.id === selectedType)?.description}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Generated Reports */}
      <Card className="cyber-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Generated Reports</CardTitle>
        </CardHeader>
        <CardContent>
          {reports.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              <FileText className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p className="text-xs">No reports generated yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {reports.map((report) => (
                <div key={report.id} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/20 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${report.status === "ready" ? "bg-green-50 dark:bg-green-500/10" : "bg-amber-50 dark:bg-amber-500/10"}`}>
                      {report.status === "ready" ? <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" /> : <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400 animate-pulse" />}
                    </div>
                    <div>
                      <p className="text-xs font-medium">{report.type}</p>
                      <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                        <span>{report.id}</span>
                        <span>•</span>
                        <span>{report.district}</span>
                        <span>•</span>
                        <span>{new Date(report.generatedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="h-7 text-[10px] gap-1" disabled={report.status !== "ready"} onClick={() => handleDownload(report)}>
                    <Download className="h-3 w-3" /> Download
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
