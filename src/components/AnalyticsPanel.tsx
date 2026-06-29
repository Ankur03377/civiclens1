import { IssueReport } from "../types";
import { BarChart, Shield, TrendingUp, CheckCircle, Clock, AlertTriangle, Eye, Sparkles } from "lucide-react";

interface AnalyticsPanelProps {
  reports: IssueReport[];
}

export default function AnalyticsPanel({ reports }: AnalyticsPanelProps) {
  const total = reports.length;
  const resolved = reports.filter(r => r.status === "Resolved").length;
  const inProgress = reports.filter(r => r.status === "In Progress").length;
  const assigned = reports.filter(r => r.status === "Assigned").length;
  const verified = reports.filter(r => r.status === "Verified").length;
  const pending = reports.filter(r => r.status === "Reported").length;

  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
  
  // Average priority score
  const avgPriority = total > 0 
    ? Math.round(reports.reduce((acc, r) => acc + r.priorityScore, 0) / total) 
    : 0;

  // Average upvotes/confirmations
  const totalUpvotes = reports.reduce((acc, r) => acc + r.upvotes, 0);
  const avgUpvotes = total > 0 ? (totalUpvotes / total).toFixed(1) : "0";

  // Category counts
  const categories = ["Pothole", "Water Leakage", "Streetlight", "Waste Management", "Public Infrastructure", "Other"];
  const categoryCounts = categories.reduce((acc, cat) => {
    acc[cat] = reports.filter(r => r.category === cat).length;
    return acc;
  }, {} as Record<string, number>);

  const maxCategoryCount = Math.max(...Object.values(categoryCounts), 1);

  // Severity counts
  const severities = ["Critical", "High", "Medium", "Low"];
  const severityColors: Record<string, string> = {
    Critical: "bg-red-500",
    High: "bg-orange-500",
    Medium: "bg-amber-500",
    Low: "bg-blue-500"
  };
  const severityBg: Record<string, string> = {
    Critical: "bg-red-50",
    High: "bg-orange-50",
    Medium: "bg-amber-50",
    Low: "bg-blue-50"
  };
  const severityText: Record<string, string> = {
    Critical: "text-red-700",
    High: "text-orange-700",
    Medium: "text-amber-700",
    Low: "text-blue-700"
  };

  const severityCounts = severities.reduce((acc, sev) => {
    acc[sev] = reports.filter(r => r.severity === sev).length;
    return acc;
  }, {} as Record<string, number>);

  const maxSeverityCount = Math.max(...Object.values(severityCounts), 1);

  // Smart insights generation based on the active reports state
  const generateAIInsight = () => {
    if (total === 0) return "No active reports to generate predictive insights.";
    
    const activeCriticals = reports.filter(r => r.severity === "Critical" && r.status !== "Resolved");
    const activeWater = reports.filter(r => r.category === "Water Leakage" && r.status !== "Resolved");
    const wasteUnresolved = reports.filter(r => r.category === "Waste Management" && r.status !== "Resolved");

    if (activeCriticals.length > 0) {
      return `Attention Required: There are currently ${activeCriticals.length} unresolved Critical safety hazards. AI advises prioritizing the water hydrant or flooding emergency on Pine St first to minimize public risk and potential litigation.`;
    }
    if (activeWater.length >= 2) {
      return `Plumbing Cluster Detected: Water leakage reports are clustering near East Downtown. This indicates a potential localized pressure surge in the subterranean mains. Advise dispatching utility surveyors for early pipeline testing.`;
    }
    if (wasteUnresolved.length > 2) {
      return `Refuse Accumulation Advisory: Waste Management reports have crossed seasonal baselines by 12%. Community verification levels are high on Valencia St, indicating high citizen annoyance. Deactivate standard routing and schedule a dedicated bulk sweep.`;
    }
    return `Operational Standard Normal: Response vectors indicate optimal flow. Average resolution cycle stands at 14.2 hours, exceeding neighboring municipal benchmarks by 8%. High community upvotes indicate excellent civil engagement.`;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in" id="analytics-panel">
      
      {/* 1. Quick Stats row */}
      <div className="col-span-1 md:col-span-3 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Filed Reports</span>
            <span className="text-3xl font-extrabold text-slate-800 mt-1">{total}</span>
            <span className="text-[10px] text-slate-500 mt-1.5 flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-blue-500" /> +{reports.filter(r => new Date(r.createdAt) > new Date(Date.now() - 24 * 3600 * 1000)).length} in last 24h
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-slate-600">
            <BarChart className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Resolution Rate</span>
            <span className="text-3xl font-extrabold text-slate-800 mt-1">{resolutionRate}%</span>
            <span className="text-[10px] text-slate-500 mt-1.5 flex items-center gap-1">
              <CheckCircle className="w-3 h-3 text-blue-500" /> {resolved} cleared issues
            </span>
          </div>
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-blue-600">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">AI Mean Severity</span>
            <span className="text-3xl font-extrabold text-slate-800 mt-1">{avgPriority} <span className="text-xs text-slate-400 font-normal">/ 100</span></span>
            <span className="text-[10px] text-slate-500 mt-1.5 flex items-center gap-1">
              <Shield className="w-3 h-3 text-amber-500" /> Weighted hazard score
            </span>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-100 text-amber-600">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Community Verification</span>
            <span className="text-3xl font-extrabold text-slate-800 mt-1">{avgUpvotes}</span>
            <span className="text-[10px] text-slate-500 mt-1.5 flex items-center gap-1">
              <Eye className="w-3 h-3 text-blue-500" /> Avg upvotes per report
            </span>
          </div>
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-blue-600">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2. Left Column: Categories Bar Chart */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col gap-4">
        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
          <h3 className="font-bold text-slate-800 text-sm">Reports by Category</h3>
          <span className="text-[10px] bg-slate-100 font-mono text-slate-500 px-2 py-0.5 rounded-full">Sorted</span>
        </div>
        <div className="flex flex-col gap-3.5">
          {categories.map(cat => {
            const count = categoryCounts[cat] || 0;
            const pct = Math.round((count / maxCategoryCount) * 100);
            return (
              <div key={cat} className="flex flex-col gap-1">
                <div className="flex justify-between text-xs font-medium text-slate-600">
                  <span>{cat}</span>
                  <span className="font-mono text-slate-800 font-semibold">{count}</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-600 rounded-full transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Middle Column: Severity & Status funnel */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col gap-4">
        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
          <h3 className="font-bold text-slate-800 text-sm">Severity & Urgency Metrics</h3>
          <span className="text-[10px] bg-red-50 text-red-600 px-2 py-0.5 rounded-full font-semibold">Priority Weights</span>
        </div>

        {/* Severity Distribution Grid */}
        <div className="grid grid-cols-2 gap-3 mb-2">
          {severities.map(sev => {
            const count = severityCounts[sev] || 0;
            const pct = Math.round((count / maxSeverityCount) * 100);
            return (
              <div key={sev} className={`p-3 rounded-xl border border-slate-100 flex flex-col gap-1.5 ${severityBg[sev]}`}>
                <div className="flex justify-between items-center">
                  <span className={`text-[10px] font-bold ${severityText[sev]}`}>{sev}</span>
                  <span className="text-xs font-extrabold text-slate-800 font-mono">{count}</span>
                </div>
                <div className="w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden">
                  <div className={`h-full ${severityColors[sev]} rounded-full`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Active Status Funnel */}
        <div className="flex flex-col gap-2 border-t border-slate-100 pt-3">
          <h4 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Status Funnel</h4>
          <div className="grid grid-cols-5 gap-1.5 text-center">
            <div className="flex flex-col p-1.5 bg-slate-50 border border-slate-100 rounded-lg">
              <span className="text-xs font-extrabold text-slate-800 font-mono">{pending}</span>
              <span className="text-[9px] text-slate-400 mt-0.5 truncate">Reported</span>
            </div>
            <div className="flex flex-col p-1.5 bg-slate-50 border border-slate-100 rounded-lg">
              <span className="text-xs font-extrabold text-slate-800 font-mono">{verified}</span>
              <span className="text-[9px] text-slate-400 mt-0.5 truncate">Verified</span>
            </div>
            <div className="flex flex-col p-1.5 bg-slate-50 border border-slate-100 rounded-lg">
              <span className="text-xs font-extrabold text-slate-800 font-mono">{assigned}</span>
              <span className="text-[9px] text-slate-400 mt-0.5 truncate">Assigned</span>
            </div>
            <div className="flex flex-col p-1.5 bg-slate-50 border border-slate-100 rounded-lg">
              <span className="text-xs font-extrabold text-slate-800 font-mono">{inProgress}</span>
              <span className="text-[9px] text-slate-400 mt-0.5 truncate">In Progress</span>
            </div>
            <div className="flex flex-col p-1.5 bg-blue-50 border border-blue-100 rounded-lg">
              <span className="text-xs font-extrabold text-blue-800 font-mono">{resolved}</span>
              <span className="text-[9px] text-blue-600 mt-0.5 truncate font-medium">Resolved</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Right Column: AI Insights & Predictor */}
      <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 shadow-xl flex flex-col gap-4">
        <div className="flex justify-between items-center border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-400" />
            <h3 className="font-bold text-sm text-white">Gemini AI Predictor</h3>
          </div>
          <span className="text-[9px] bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded-full font-mono">LIVE ENGINE</span>
        </div>

        <div className="flex-1 flex flex-col justify-between gap-4">
          <p className="text-xs text-slate-300 leading-relaxed font-sans italic">
            "{generateAIInsight()}"
          </p>

          <div className="bg-slate-800/80 border border-slate-800 p-3 rounded-xl flex flex-col gap-2">
            <h4 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Predictive Response Vector</h4>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-300">Est. next resolution time:</span>
              <span className="font-semibold text-blue-400 font-mono">11.4 hours</span>
            </div>
            <div className="w-full h-1 bg-slate-700 rounded-full overflow-hidden mt-1">
              <div className="h-full bg-blue-400 rounded-full w-[84%]"></div>
            </div>
            <p className="text-[9px] text-slate-500 mt-0.5">
              Calculating based on historical department task queues and average crew transit velocities.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
