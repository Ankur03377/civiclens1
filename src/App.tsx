import { useState, useEffect, FormEvent, ChangeEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Sparkles, 
  MapPin, 
  Layers, 
  Eye, 
  CheckCircle, 
  AlertTriangle, 
  Plus, 
  Activity, 
  User, 
  ShieldAlert, 
  Search, 
  Filter, 
  UploadCloud, 
  HelpCircle, 
  ArrowRight,
  RefreshCw,
  Bell,
  Check,
  Type as FontIcon,
  ChevronRight,
  Info
} from "lucide-react";
import InteractiveMap from "./components/InteractiveMap";
import AnalyticsPanel from "./components/AnalyticsPanel";
import TimelineVisualizer from "./components/TimelineVisualizer";
import { IssueReport, Location, AIAnalysisResponse } from "./types";

// Base64-encoded SVG demo hazards for easy, one-click AI testing
const DEMO_HAZARDS = [
  {
    name: "Road Pothole (सड़क का गड्ढा)",
    category: "Pothole",
    svg: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='#f1f5f9'/><ellipse cx='50' cy='55' rx='35' ry='20' fill='#475569'/><ellipse cx='48' cy='52' rx='25' ry='12' fill='#334155'/><path d='M25,50 C35,45 65,45 75,50' stroke='#1e293b' strokeWidth='3'/></svg>`,
    fileName: "pothole_crater_damaged_road.svg"
  },
  {
    name: "Broken Light (खराब स्ट्रीटलाइट)",
    category: "Streetlight",
    svg: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='#1e293b'/><line x1='30' y1='80' x2='80' y2='30' stroke='#94a3b8' strokeWidth='6'/><circle cx='80' cy='30' r='14' fill='#f59e0b'/><path d='M75,25 L85,35' stroke='#ffffff' strokeWidth='3'/></svg>`,
    fileName: "broken_streetlight_pathway.svg"
  },
  {
    name: "Water Leak (पानी का रिसाव)",
    category: "Water Leakage",
    svg: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='#e0f2fe'/><path d='M50,15 C50,15 20,45 20,65 A30,30 0 0,0 80,65 C80,45 50,15 50,15 Z' fill='#0284c7'/><path d='M50,30 C50,30 30,55 30,65 A20,20 0 0,0 70,65 C70,55 50,30 50,30 Z' fill='#38bdf8'/></svg>`,
    fileName: "hydrant_flooding_leakage.svg"
  },
  {
    name: "Garbage Dump (कचरे का ढेर)",
    category: "Waste Management",
    svg: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='#fafaf9'/><rect x='25' y='45' width='50' height='40' rx='4' fill='#57534e'/><ellipse cx='50' cy='45' rx='25' ry='8' fill='#78716c'/><circle cx='38' cy='60' r='6' fill='#ef4444'/><circle cx='62' cy='70' r='5' fill='#e7e5e4'/></svg>`,
    fileName: "overflowing_garbage_refuse.svg"
  }
];

export default function App() {
  // Session User Identity to track verification upvotes
  const [userId, setUserId] = useState<string>("");
  
  // App Layout State
  const [activePanel, setActivePanel] = useState<"citizen" | "authority">("citizen");
  const [citizenSubTab, setCitizenSubTab] = useState<"feed" | "report">("feed");
  const [authoritySubTab, setAuthoritySubTab] = useState<"analytics" | "dispatch">("dispatch");
  
  // Font-size Zoom Accessibility Factor for elderly users
  const [zoomFactor, setZoomFactor] = useState<"normal" | "large" | "largest">("normal");

  // Data State
  const [reports, setReports] = useState<IssueReport[]>([]);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  
  // Search & Filtering State
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  // Reporting Form State
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [reportingLocation, setReportingLocation] = useState<Location | null>(null);
  
  // Form fields
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formCategory, setFormCategory] = useState("Other");
  const [formSeverity, setFormSeverity] = useState<"Low" | "Medium" | "High" | "Critical">("Medium");
  const [formAgency, setFormAgency] = useState("");
  const [formScore, setFormScore] = useState<number>(50);

  // Authority Action Form State
  const [authorityStatus, setAuthorityStatus] = useState<IssueReport['status']>("Reported");
  const [authorityAssigned, setAuthorityAssigned] = useState("");
  const [authorityNotes, setAuthorityNotes] = useState("");
  const [isUpdatingDispatch, setIsUpdatingDispatch] = useState(false);

  // Notification State
  const [notification, setNotification] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Initialize and fetch reports
  useEffect(() => {
    // Retrieve or establish user ID
    let id = localStorage.getItem("civiclens_user_id");
    if (!id) {
      id = `user-${Math.floor(100000 + Math.random() * 900000)}`;
      localStorage.setItem("civiclens_user_id", id);
    }
    setUserId(id);

    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const res = await fetch("/api/reports");
      if (res.ok) {
        const data = await res.json();
        setReports(data);
        if (data.length > 0 && !selectedReportId) {
          setSelectedReportId(data[0].id);
        }
      }
    } catch (err) {
      showToast("Error connecting to server. Local backup active.", "error");
    }
  };

  const showToast = (message: string, type: "success" | "error") => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Convert SVG string to data-uri
  const triggerDemoAI = (svgString: string, fileName: string) => {
    const base64 = btoa(unescape(encodeURIComponent(svgString)));
    const dataUri = `data:image/svg+xml;base64,${base64}`;
    handleImageUpload(dataUri);
  };

  // Process selected/dragged images
  const handleImageFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        handleImageUpload(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleImageUpload = async (base64String: string) => {
    setImagePreview(base64String);
    setIsAnalyzing(true);
    setFormTitle("");
    setFormDesc("");

    try {
      const res = await fetch("/api/analyze-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64String })
      });

      if (res.ok) {
        const data: AIAnalysisResponse = await res.json();
        
        // Auto populate fields with Gemini's response
        setFormTitle(data.title);
        setFormDesc(data.description);
        setFormCategory(data.category);
        setFormSeverity(data.severity);
        setFormAgency(data.recommendedAgency);
        setFormScore(data.priorityScore);
        
        showToast("Gemini auto-analysis completed successfully!", "success");
      } else {
        throw new Error("Analysis failed");
      }
    } catch (err) {
      showToast("AI analysis offline. Standard report fields active.", "error");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Submit Official Citizen Report
  const handleSubmitReport = async (e: FormEvent) => {
    e.preventDefault();

    if (!reportingLocation) {
      showToast("Please drop a marker pin on the map to specify location.", "error");
      return;
    }

    if (!formTitle.trim()) {
      showToast("Please specify a report title.", "error");
      return;
    }

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formTitle,
          description: formDesc,
          category: formCategory,
          severity: formSeverity,
          priorityScore: formScore,
          location: reportingLocation,
          imageUrl: imagePreview || undefined
        })
      });

      if (response.ok) {
        const newReport = await response.json();
        setReports(prev => [newReport, ...prev]);
        setSelectedReportId(newReport.id);
        
        // Reset form
        setImagePreview(null);
        setReportingLocation(null);
        setFormTitle("");
        setFormDesc("");
        setFormCategory("Other");
        setFormSeverity("Medium");
        setFormAgency("");
        setFormScore(50);
        
        // Switch view back to feed
        setCitizenSubTab("feed");
        showToast("Civic report submitted to city dispatch!", "success");
      } else {
        showToast("Failed to submit report. Please check fields.", "error");
      }
    } catch (error) {
      showToast("Server error. Submission failed.", "error");
    }
  };

  // Citizen Community Upvote/Verification
  const handleVerifyIssue = async (reportId: string) => {
    try {
      const res = await fetch(`/api/reports/${reportId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId })
      });

      if (res.ok) {
        const updatedReport = await res.json();
        setReports(prev => prev.map(r => r.id === reportId ? updatedReport : r));
        showToast("You verified this hazard. Upvote registered!", "success");
      } else {
        const errData = await res.json();
        showToast(errData.error || "Verification upvote failed.", "error");
      }
    } catch (err) {
      showToast("Network error during upvote.", "error");
    }
  };

  // Authority Queue Dispatch Update
  const handleApplyDispatch = async (e: FormEvent, reportId: string) => {
    e.preventDefault();
    setIsUpdatingDispatch(true);

    try {
      const res = await fetch(`/api/reports/${reportId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: authorityStatus,
          assignedTo: authorityAssigned,
          authorityNotes: authorityNotes
        })
      });

      if (res.ok) {
        const updated = await res.json();
        setReports(prev => prev.map(r => r.id === reportId ? updated : r));
        setAuthorityNotes(""); // clear note form
        showToast("Dispatcher logs successfully updated!", "success");
      } else {
        showToast("Update failed.", "error");
      }
    } catch (err) {
      showToast("Server connection error.", "error");
    } finally {
      setIsUpdatingDispatch(false);
    }
  };

  // Find currently active report object
  const activeReport = reports.find(r => r.id === selectedReportId) || null;

  // Initialize authority form fields when active report changes
  useEffect(() => {
    if (activeReport) {
      setAuthorityStatus(activeReport.status);
      setAuthorityAssigned(activeReport.assignedTo || "");
    }
  }, [selectedReportId, activeReport]);

  // Filtering reports
  const filteredReports = reports.filter(r => {
    const matchesSearch = r.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          r.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          r.location.address.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = categoryFilter === "All" || r.category === categoryFilter;
    const matchesStatus = statusFilter === "All" || r.status === statusFilter;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Calculate accessibility sizing classes
  const getAccessibilityTextSize = () => {
    switch (zoomFactor) {
      case "largest": return "text-lg md:text-xl";
      case "large": return "text-base md:text-lg";
      default: return "text-sm md:text-base";
    }
  };

  const getHeadingSize = (level: 1 | 2 | 3) => {
    if (level === 1) {
      return zoomFactor === "normal" ? "text-2xl md:text-3xl" : zoomFactor === "large" ? "text-3xl md:text-4xl" : "text-4xl md:text-5xl";
    }
    if (level === 2) {
      return zoomFactor === "normal" ? "text-xl md:text-2xl" : zoomFactor === "large" ? "text-2xl md:text-3xl" : "text-3xl md:text-4xl";
    }
    return zoomFactor === "normal" ? "text-base md:text-lg" : zoomFactor === "large" ? "text-lg md:text-xl" : "text-xl md:text-2xl";
  };

  return (
    <div className={`min-h-screen bg-slate-50 font-sans text-slate-800 ${
      zoomFactor === "large" ? "font-medium" : zoomFactor === "largest" ? "font-bold" : ""
    }`} id="civiclens-app">
      
      {/* Toast Notification Container */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-5 py-3 rounded-2xl shadow-xl border ${
              notification.type === "success" 
                ? "bg-blue-900 border-blue-800 text-blue-50" 
                : "bg-red-950 border-red-900 text-red-100"
            }`}
          >
            {notification.type === "success" ? (
              <CheckCircle className="w-5 h-5 text-blue-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
            )}
            <span className="text-xs font-semibold">{notification.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Header navigation */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-sm px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          {/* Logo & Slogan */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-slate-900 text-white shadow-md">
              <Sparkles className="w-5 h-5 text-blue-400 animate-pulse" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <h1 className="font-display font-bold text-lg tracking-tight text-slate-900">CivicLens</h1>
                <span className="text-[10px] font-mono bg-blue-50 text-blue-700 px-1.5 py-0.2 rounded border border-blue-100 uppercase tracking-widest font-extrabold">HACKATHON MVP</span>
              </div>
              <p className="text-[10px] text-slate-500 font-medium">See it. Report it. Solve it.</p>
            </div>
          </div>

          {/* Accessibilities, Toggles and Role switcher */}
          <div className="flex items-center flex-wrap gap-2 md:gap-4 justify-between">
            {/* Accessibility zoom controls for elderly users */}
            <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-xl border border-slate-200 text-xs">
              <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                <FontIcon className="w-3.5 h-3.5" />
                SIZE:
              </span>
              <button 
                onClick={() => setZoomFactor("normal")}
                className={`px-1.5 py-0.5 rounded-md font-semibold transition-all ${zoomFactor === "normal" ? "bg-white shadow-sm text-slate-900" : "text-slate-400 hover:text-slate-600"}`}
              >
                A
              </button>
              <button 
                onClick={() => setZoomFactor("large")}
                className={`px-1.5 py-0.5 rounded-md font-bold transition-all text-sm ${zoomFactor === "large" ? "bg-white shadow-sm text-slate-900" : "text-slate-400 hover:text-slate-600"}`}
              >
                A+
              </button>
              <button 
                onClick={() => setZoomFactor("largest")}
                className={`px-1.5 py-0.5 rounded-md font-extrabold transition-all text-base ${zoomFactor === "largest" ? "bg-white shadow-sm text-slate-900" : "text-slate-400 hover:text-slate-600"}`}
              >
                A++
              </button>
            </div>

            {/* Instant Role Portal Switcher */}
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => {
                  setActivePanel("citizen");
                  setCitizenSubTab("feed");
                }}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-300 ${
                  activePanel === "citizen" 
                    ? "bg-white text-slate-900 shadow" 
                    : "text-slate-500 hover:text-slate-900"
                }`}
                id="switch-citizen-portal"
              >
                <User className="w-3.5 h-3.5" />
                Citizen Portal
              </button>
              <button
                onClick={() => {
                  setActivePanel("authority");
                  setAuthoritySubTab("dispatch");
                }}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-300 ${
                  activePanel === "authority" 
                    ? "bg-slate-900 text-white shadow" 
                    : "text-slate-500 hover:text-slate-900"
                }`}
                id="switch-authority-portal"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                Authority Hub
              </button>
            </div>

          </div>

        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-7xl mx-auto px-4 py-6 flex flex-col gap-6">
        
        {/* Active Portal 1: CITIZEN VIEW */}
        {activePanel === "citizen" && (
          <div className="flex flex-col gap-6 w-full">

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left Side: Feed of Reports (span 5) */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                
                {/* Tabs for Feed List vs New Report */}
                <div className="flex flex-col sm:flex-row gap-2.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shadow-sm">
                  <button
                    onClick={() => setCitizenSubTab("feed")}
                    className={`flex-1 flex flex-col items-center justify-center gap-1 py-3 px-4 rounded-xl transition-all ${
                      citizenSubTab === "feed" 
                        ? "bg-white border border-slate-300 text-slate-950 shadow-md" 
                        : "bg-slate-50 border border-transparent text-slate-600 hover:text-slate-950 hover:bg-white"
                    }`}
                    id="tab-citizen-feed"
                  >
                    <div className="flex items-center gap-2">
                      <Activity className="w-5 h-5 text-blue-600 shrink-0" />
                      <span className="text-sm font-extrabold tracking-tight">1. View Local Problems</span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-medium">शिकायतें देखें (Delhi Area)</span>
                  </button>
                  <button
                    onClick={() => setCitizenSubTab("report")}
                    className={`flex-1 flex flex-col items-center justify-center gap-1 py-3 px-4 rounded-xl transition-all ${
                      citizenSubTab === "report" 
                        ? "bg-blue-900 text-white border border-blue-800 shadow-md" 
                        : "bg-blue-50 text-blue-800 border border-blue-100 hover:bg-blue-100/70"
                    }`}
                    id="tab-citizen-report"
                  >
                    <div className="flex items-center gap-2">
                      <Plus className="w-5 h-5 shrink-0" />
                      <span className="text-sm font-extrabold tracking-tight">2. Report New Problem (AI)</span>
                    </div>
                    <span className={`text-[10px] font-medium ${citizenSubTab === "report" ? "text-blue-200" : "text-blue-700"}`}>नई शिकायत दर्ज करें (With Photos)</span>
                  </button>
                </div>

              {citizenSubTab === "feed" ? (
                /* Sub-tab: Feed List */
                <div className="flex flex-col gap-4">
                  
                  {/* Huge Quick-Action button for seniors to report instantly */}
                  <button
                    onClick={() => setCitizenSubTab("report")}
                    className="w-full bg-blue-900 text-white hover:bg-blue-950 px-5 py-4 rounded-2xl shadow-md flex items-center justify-between font-extrabold text-xs md:text-sm border border-blue-800 transition-all group shrink-0"
                  >
                    <div className="flex items-center gap-3 text-left">
                      <span className="text-2xl group-hover:scale-110 transition-transform">📸</span>
                      <div>
                        <p className="tracking-tight text-white font-extrabold">Found a new problem? Report with Photo</p>
                        <p className="text-[10px] text-blue-200 font-bold uppercase mt-0.5">नई शिकायत दर्ज करें (Gemini AI Active)</p>
                      </div>
                    </div>
                    <span className="text-blue-300 font-extrabold text-[10px] flex items-center gap-1.5 bg-blue-950 px-2.5 py-1.5 rounded-xl">
                      Start Here ➔
                    </span>
                  </button>
                  
                  {/* Search and Filters */}
                  <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col gap-3">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                      <input
                        type="text"
                        placeholder="Search street, category, or keyword..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-9 pr-4 text-xs font-medium focus:outline-none focus:border-slate-400 focus:bg-white transition-all"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {/* Category filter */}
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1">
                          <Filter className="w-2.5 h-2.5" /> Category
                        </span>
                        <select
                          value={categoryFilter}
                          onChange={(e) => setCategoryFilter(e.target.value)}
                          className="bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-[11px] font-semibold text-slate-600 focus:outline-none"
                        >
                          <option value="All">All Categories</option>
                          <option value="Pothole">Potholes</option>
                          <option value="Water Leakage">Water Leaks</option>
                          <option value="Streetlight">Streetlights</option>
                          <option value="Waste Management">Waste & Refuse</option>
                          <option value="Public Infrastructure">Infrastructure</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>

                      {/* Status filter */}
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1">
                          <Activity className="w-2.5 h-2.5" /> Status
                        </span>
                        <select
                          value={statusFilter}
                          onChange={(e) => setStatusFilter(e.target.value)}
                          className="bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-[11px] font-semibold text-slate-600 focus:outline-none"
                        >
                          <option value="All">All Statuses</option>
                          <option value="Reported">Reported</option>
                          <option value="Verified">Verified</option>
                          <option value="Assigned">Assigned</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Feed scroll area */}
                  <div className="flex flex-col gap-3 max-h-[560px] overflow-y-auto pr-1">
                    {filteredReports.length === 0 ? (
                      <div className="bg-white rounded-2xl p-8 text-center border border-slate-200/60 flex flex-col items-center gap-2">
                        <HelpCircle className="w-8 h-8 text-slate-300" />
                        <span className="text-xs font-semibold text-slate-500">No active reports matching current filters.</span>
                        <button
                          onClick={() => { setSearchQuery(""); setCategoryFilter("All"); setStatusFilter("All"); }}
                          className="text-[11px] font-bold text-blue-700 underline mt-1"
                        >
                          Clear filters
                        </button>
                      </div>
                    ) : (
                      filteredReports.map((report) => {
                        const isSelected = selectedReportId === report.id;
                        const hasUpvoted = report.verifiedBy.includes(userId);
                        
                        const sevColors = report.severity === "Critical" ? "bg-red-50 text-red-700 border-red-100" :
                                          report.severity === "High" ? "bg-orange-50 text-orange-700 border-orange-100" :
                                          report.severity === "Medium" ? "bg-amber-50 text-amber-700 border-amber-100" :
                                          "bg-blue-50 text-blue-700 border-blue-100";

                        const statusColors = report.status === "Resolved" ? "bg-blue-50 text-blue-800 border-blue-100" :
                                             report.status === "In Progress" ? "bg-blue-50 text-blue-700 border-blue-100 animate-pulse" :
                                             report.status === "Assigned" ? "bg-indigo-50 text-indigo-700 border-indigo-100" :
                                             "bg-slate-50 text-slate-600 border-slate-200";

                        return (
                          <div
                            key={report.id}
                            onClick={() => setSelectedReportId(report.id)}
                            className={`p-4 rounded-2xl border transition-all duration-200 cursor-pointer text-left flex flex-col gap-3 ${
                              isSelected 
                                ? "bg-white border-slate-800 shadow-md ring-2 ring-slate-800/10" 
                                : "bg-white border-slate-200/80 hover:border-slate-300 shadow-sm"
                            }`}
                            id={`feed-item-${report.id}`}
                          >
                            <div className="flex justify-between items-start gap-2">
                              <div className="flex flex-col gap-1.5">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[10px] font-mono font-bold text-slate-400">#{report.id}</span>
                                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${sevColors}`}>
                                    {report.severity}
                                  </span>
                                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${statusColors}`}>
                                    {report.status}
                                  </span>
                                </div>
                                <h3 className={`font-bold text-slate-900 ${getAccessibilityTextSize()} tracking-tight leading-snug`}>
                                  {report.title}
                                </h3>
                              </div>
                              {/* Mini Image Thumbnail if available */}
                              {report.imageUrl ? (
                                <img
                                  src={report.imageUrl}
                                  alt="Reported asset"
                                  className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0 shadow-inner"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="w-12 h-12 rounded-lg bg-slate-50 border border-slate-200 shrink-0 flex items-center justify-center text-slate-400">
                                  <Layers className="w-5 h-5" />
                                </div>
                              )}
                            </div>

                            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                              {report.description}
                            </p>

                            <div className="flex justify-between items-center text-[10px] border-t border-slate-100 pt-3 mt-1 text-slate-400">
                              <span className="flex items-center gap-1.5 font-medium truncate max-w-[65%]">
                                <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                {report.location.address}
                              </span>
                              
                              {/* Quick upvote verification button */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleVerifyIssue(report.id);
                                }}
                                disabled={hasUpvoted}
                                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-bold transition-all ${
                                  hasUpvoted 
                                    ? "bg-blue-50 border-blue-200 text-blue-700 cursor-default" 
                                    : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700"
                                }`}
                              >
                                <Check className={`w-3 h-3 ${hasUpvoted ? "text-blue-600" : "text-slate-400"}`} />
                                {hasUpvoted ? "Confirmed" : "Confirm"} ({report.upvotes})
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ) : (
                /* Sub-tab: File New Report (AI Photo Intake) */
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-5 text-left">
                  <div className="border-b border-slate-100 pb-3">
                    <h3 className={`font-display font-extrabold text-slate-900 ${getHeadingSize(3)}`}>Submit AI-Inspected Issue</h3>
                    <p className="text-xs text-slate-500 mt-1">Our server-side Gemini system auto-populates critical municipal diagnostic data from your image instantly.</p>
                  </div>

                  {/* Image Intake Area */}
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Step 1: Upload Photo Evidence</span>
                      {imagePreview && (
                        <button 
                          onClick={() => { setImagePreview(null); setFormTitle(""); setFormDesc(""); }}
                          className="text-[10px] font-bold text-red-600 hover:underline"
                        >
                          Clear image
                        </button>
                      )}
                    </div>

                    {!imagePreview ? (
                      <div className="flex flex-col gap-4">
                        {/* Drag and Drop Zone */}
                        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-2xl p-6 hover:border-slate-400 transition-colors cursor-pointer bg-slate-50/50">
                          <UploadCloud className="w-8 h-8 text-slate-400 mb-2" />
                          <span className="text-xs font-bold text-slate-700">Select or drop a photo of the hazard</span>
                          <span className="text-[10px] text-slate-400 mt-1">PNG, JPG up to 10MB</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageFileChange}
                            className="hidden"
                          />
                        </label>

                        {/* Demo Hazard Picker for Judges */}
                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex flex-col gap-2">
                          <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                            FAST DEMO FOR HACKATHON JUDGES:
                          </span>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                            {DEMO_HAZARDS.map((demo, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => triggerDemoAI(demo.svg, demo.fileName)}
                                className="flex flex-col items-center p-2 rounded-lg bg-white border border-slate-200/85 hover:border-blue-600/60 hover:shadow-sm transition-all text-[10px] font-medium"
                              >
                                <div 
                                  className="w-10 h-10 rounded border border-slate-100 overflow-hidden mb-1.5"
                                  dangerouslySetInnerHTML={{ __html: demo.svg }}
                                />
                                <span className="text-slate-700 truncate w-full text-center">{demo.name}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-200 bg-slate-900 group">
                        <img 
                          src={imagePreview} 
                          alt="Intake Preview" 
                          className="w-full h-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                        
                        {/* Neon AI scanning line overlay */}
                        {isAnalyzing && (
                          <div className="absolute left-0 right-0 h-1.5 bg-gradient-to-r from-blue-400 via-blue-500 to-sky-400 blur-sm animate-scan" />
                        )}

                        {isAnalyzing && (
                          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-[1px] flex flex-col items-center justify-center text-center p-4">
                            <RefreshCw className="w-8 h-8 text-blue-400 animate-spin mb-3" />
                            <span className="text-xs font-bold text-white tracking-wider uppercase flex items-center gap-1.5">
                              <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />
                              CivicLens AI Scanning Image
                            </span>
                            <span className="text-[10px] text-slate-400 mt-1 max-w-[200px]">
                              Analyzing structural defects, calculating hazard vectors, and routing department dispatch in standard schema...
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Submit Form (Only displayed when there is an image, even if still analyzing) */}
                  {imagePreview && !isAnalyzing && (
                    <form onSubmit={handleSubmitReport} className="flex flex-col gap-4 animate-fade-in">
                      {/* Section Title */}
                      <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1.5 border-t border-slate-100 pt-4">
                        <CheckCircle className="w-3.5 h-3.5 text-blue-600" />
                        Step 2: Review Diagnostic Report
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {/* Title */}
                        <div className="col-span-2 flex flex-col gap-1">
                          <label className="text-[10px] font-semibold text-slate-500 uppercase">Generated Title</label>
                          <input
                            type="text"
                            value={formTitle}
                            onChange={(e) => setFormTitle(e.target.value)}
                            className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-bold focus:outline-none"
                            placeholder="Determining title..."
                            required
                          />
                        </div>

                        {/* Description */}
                        <div className="col-span-2 flex flex-col gap-1">
                          <label className="text-[10px] font-semibold text-slate-500 uppercase">Analysis Description</label>
                          <textarea
                            value={formDesc}
                            onChange={(e) => setFormDesc(e.target.value)}
                            rows={3}
                            className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs leading-relaxed font-medium focus:outline-none"
                            placeholder="Awaiting AI report synthesis..."
                          />
                        </div>

                        {/* Category */}
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-semibold text-slate-500 uppercase">AI Category</label>
                          <select
                            value={formCategory}
                            onChange={(e) => setFormCategory(e.target.value)}
                            className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-bold text-slate-700"
                          >
                            <option value="Pothole">Pothole</option>
                            <option value="Water Leakage">Water Leakage</option>
                            <option value="Streetlight">Streetlight</option>
                            <option value="Waste Management">Waste Management</option>
                            <option value="Public Infrastructure">Public Infrastructure</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>

                        {/* Severity */}
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-semibold text-slate-500 uppercase">AI Severity</label>
                          <select
                            value={formSeverity}
                            onChange={(e) => setFormSeverity(e.target.value as any)}
                            className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-bold text-slate-700"
                          >
                            <option value="Low">Low</option>
                            <option value="Medium">Medium</option>
                            <option value="High">High</option>
                            <option value="Critical">Critical</option>
                          </select>
                        </div>

                        {/* Recommended Agency */}
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-semibold text-slate-500 uppercase">Target Agency</label>
                          <input
                            type="text"
                            value={formAgency}
                            onChange={(e) => setFormAgency(e.target.value)}
                            className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-semibold focus:outline-none"
                            placeholder="Recommended agency"
                          />
                        </div>

                        {/* Priority Score */}
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] font-semibold text-slate-500 uppercase">AI Priority Score ({formScore}/100)</label>
                          <div className="flex items-center gap-2 mt-1">
                            <input
                              type="range"
                              min="1"
                              max="100"
                              value={formScore}
                              onChange={(e) => setFormScore(parseInt(e.target.value))}
                              className="w-full accent-blue-800"
                            />
                            <span className="font-mono text-xs font-bold text-blue-800 shrink-0 w-8 text-right">{formScore}</span>
                          </div>
                        </div>
                      </div>

                      {/* Drop Location step prompt */}
                      <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1.5 border-t border-slate-100 pt-4 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-blue-600" />
                        Step 3: Drop Pin On Nearby Map
                      </div>

                      <div className="p-3 bg-blue-50 rounded-xl border border-blue-100 text-[11px] text-blue-800 font-medium">
                        {reportingLocation ? (
                          <div className="flex justify-between items-center">
                            <span>📍 <strong>Location Fixed:</strong> {reportingLocation.address}</span>
                            <span className="font-mono bg-white px-2 py-0.5 rounded shadow-sm shrink-0">{reportingLocation.lat.toFixed(4)}, {reportingLocation.lng.toFixed(4)}</span>
                          </div>
                        ) : (
                          "🚨 Map pin required. Please look at the interactive map on the right side of the screen and click exactly where the issue occurred."
                        )}
                      </div>

                      {/* Submit Trigger */}
                      <button
                        type="submit"
                        className="w-full bg-blue-900 text-white font-bold text-xs py-3 rounded-xl mt-2 shadow-md hover:bg-blue-950 transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        Submit Official Incident Report
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>

            {/* Right Side: Map and Details panel (span 7) */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              
              {/* Interactive map display */}
              <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-md">
                <InteractiveMap
                  reports={reports}
                  selectedReportId={selectedReportId}
                  onSelectReport={(rep) => {
                    setSelectedReportId(rep.id);
                    // Force Feed view to details
                    if (citizenSubTab === "report" && !imagePreview) {
                      setCitizenSubTab("feed");
                    }
                  }}
                  isReportingMode={citizenSubTab === "report" && imagePreview !== null}
                  reportingLocation={reportingLocation}
                  onSetReportingLocation={(loc) => setReportingLocation(loc)}
                />
              </div>

              {/* Bottom detail card of selected feed report */}
              {citizenSubTab === "feed" && activeReport && (
                <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-md flex flex-col gap-4 text-left animate-fade-in" id="report-detail-panel">
                  
                  {/* Title and Category block */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex flex-col gap-1 max-w-[70%]">
                      <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest font-extrabold flex items-center gap-1.5">
                        <Info className="w-3.5 h-3.5" />
                        OFFICIAL INCIDENT DOSSIER: #{activeReport.id}
                      </span>
                      <h2 className={`font-display font-black text-slate-900 ${getHeadingSize(2)} tracking-tight leading-snug mt-1`}>
                        {activeReport.title}
                      </h2>
                      <span className="text-xs text-slate-500 font-medium flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {activeReport.location.address}
                      </span>
                    </div>

                    {/* Meta stats tags */}
                    <div className="flex flex-row md:flex-col items-center md:items-end gap-2 shrink-0">
                      <span className="text-[10px] bg-blue-50 text-blue-700 font-extrabold font-mono px-3 py-1 rounded-full border border-blue-100 uppercase">
                        Score: {activeReport.priorityScore} / 100
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">
                        Reported {new Date(activeReport.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Description, Photo preview layout */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                    
                    {/* Narrative info */}
                    <div className="md:col-span-8 flex flex-col gap-3">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Citizen Statement</span>
                        <p className="text-xs text-slate-600 leading-relaxed font-medium">
                          {activeReport.description}
                        </p>
                      </div>

                      {activeReport.assignedTo && (
                        <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl flex items-center justify-between mt-2">
                          <div className="flex flex-col">
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Department In-charge</span>
                            <span className="text-xs font-bold text-slate-800">{activeReport.assignedTo}</span>
                          </div>
                          {activeReport.authorityNotes && (
                            <span className="text-[10px] bg-slate-200/60 font-medium text-slate-600 px-2.5 py-1 rounded-lg">Has municipal log</span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Photo panel */}
                    <div className="md:col-span-4 flex flex-col gap-2">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Photo File</span>
                      {activeReport.imageUrl ? (
                        <div className="aspect-square rounded-2xl overflow-hidden border border-slate-200 shadow-sm relative group">
                          <img 
                            src={activeReport.imageUrl} 
                            alt={activeReport.title} 
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      ) : (
                        <div className="aspect-square rounded-2xl bg-slate-50 border border-slate-200 flex flex-col items-center justify-center text-slate-400 p-2 text-center">
                          <Layers className="w-6 h-6 mb-1.5 text-slate-300" />
                          <span className="text-[9px] font-bold">No photo attached</span>
                        </div>
                      )}
                    </div>

                  </div>

                  {/* Dispatch progress tracking visualizer */}
                  <div className="border-t border-slate-100 pt-4 mt-2">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-2 block">Resolution Audit Trail</span>
                    <TimelineVisualizer timeline={activeReport.timeline} currentStatus={activeReport.status} />
                  </div>

                  {/* Quick verify button big for mobile touch */}
                  <div className="flex gap-2 items-center border-t border-slate-100 pt-4 mt-1">
                    <button
                      onClick={() => handleVerifyIssue(activeReport.id)}
                      disabled={activeReport.verifiedBy.includes(userId)}
                      className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border font-bold text-xs shadow-sm transition-all ${
                        activeReport.verifiedBy.includes(userId)
                          ? "bg-blue-50 border-blue-200 text-blue-800 cursor-default"
                          : "bg-blue-900 hover:bg-blue-950 border-blue-900 text-white"
                      }`}
                      id="detail-verify-button"
                    >
                      <CheckCircle className="w-4 h-4" />
                      {activeReport.verifiedBy.includes(userId) 
                        ? `Confirmed by You (${activeReport.upvotes} total)` 
                        : `Confirm Issue: "I saw this too" (${activeReport.upvotes} upvotes)`}
                    </button>
                  </div>

                </div>
              )}

            </div>

          </div>
          </div>
        )}

        {/* Active Portal 2: AUTHORITY PANEL */}
        {activePanel === "authority" && (
          <div className="flex flex-col gap-6">
            
            {/* Horizontal Subtabs inside Authority Panel */}
            <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm max-w-md mx-auto w-full">
              <button
                onClick={() => setAuthoritySubTab("dispatch")}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  authoritySubTab === "dispatch" 
                    ? "bg-slate-900 text-white shadow" 
                    : "text-slate-500 hover:text-slate-800"
                }`}
                id="tab-authority-dispatch"
              >
                <Layers className="w-4 h-4" />
                Dispatch & Queue Hub
              </button>
              <button
                onClick={() => setAuthoritySubTab("analytics")}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  authoritySubTab === "analytics" 
                    ? "bg-slate-900 text-white shadow" 
                    : "text-slate-500 hover:text-slate-800"
                }`}
                id="tab-authority-analytics"
              >
                <Activity className="w-4 h-4" />
                Command Analytics
              </button>
            </div>

            {/* Sub-tab 1: COMMAND ANALYTICS PANEL */}
            {authoritySubTab === "analytics" && (
              <AnalyticsPanel reports={reports} />
            )}

            {/* Sub-tab 2: RESOLUTION DISPATCH QUEUE */}
            {authoritySubTab === "dispatch" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* Left Queue Panel: Priority List sorted by score (span 5) */}
                <div className="lg:col-span-5 flex flex-col gap-4">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200/85 shadow-sm flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-slate-900" />
                      Incident Dispatch Queue
                    </span>
                    <span className="text-[10px] bg-slate-900 font-mono text-white font-extrabold px-2.5 py-0.5 rounded-full">
                      Sorted: AI priority score
                    </span>
                  </div>

                  {/* Scrollable incidents feed */}
                  <div className="flex flex-col gap-3 max-h-[580px] overflow-y-auto pr-1">
                    {reports
                      .slice()
                      .sort((a, b) => b.priorityScore - a.priorityScore)
                      .map((report) => {
                        const isSelected = selectedReportId === report.id;
                        
                        const priorityColor = report.priorityScore >= 80 ? "text-red-600 bg-red-50 border-red-200" :
                                              report.priorityScore >= 50 ? "text-orange-600 bg-orange-50 border-orange-200" :
                                              "text-blue-600 bg-blue-50 border-blue-200";

                        const statusClass = report.status === "Resolved" ? "bg-blue-50 text-blue-700 border-blue-100" :
                                            report.status === "In Progress" ? "bg-blue-50 text-blue-700 border-blue-100 animate-pulse" :
                                            "bg-slate-50 text-slate-600 border-slate-200";

                        return (
                          <div
                            key={report.id}
                            onClick={() => setSelectedReportId(report.id)}
                            className={`p-4 rounded-2xl border transition-all cursor-pointer text-left flex flex-col gap-2.5 ${
                              isSelected 
                                ? "bg-slate-50 border-slate-900 shadow-md ring-2 ring-slate-900/5" 
                                : "bg-white border-slate-200/80 hover:border-slate-300 shadow-sm"
                            }`}
                            id={`dispatch-item-${report.id}`}
                          >
                            <div className="flex justify-between items-start gap-2">
                              <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-mono font-bold text-slate-400">#{report.id}</span>
                                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${priorityColor}`}>
                                    AI Score: {report.priorityScore}
                                  </span>
                                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${statusClass}`}>
                                    {report.status}
                                  </span>
                                </div>
                                <h4 className="font-extrabold text-slate-900 text-xs tracking-tight line-clamp-1 mt-0.5">
                                  {report.title}
                                </h4>
                              </div>
                              <span className="text-[10px] font-bold text-slate-500 font-mono shrink-0">
                                👤 {report.upvotes} Confirm
                              </span>
                            </div>

                            <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                              {report.description}
                            </p>

                            <div className="flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-100 pt-2 mt-1">
                              <span className="flex items-center gap-1 truncate max-w-[70%]">
                                <MapPin className="w-3 h-3 text-slate-400" />
                                {report.location.address}
                              </span>
                              <span className="font-semibold text-slate-600">
                                {report.category}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>

                {/* Right Inspect View & Action form (span 7) */}
                <div className="lg:col-span-7 flex flex-col gap-4">
                  {activeReport ? (
                    <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-md flex flex-col gap-5 text-left animate-fade-in" id="dispatch-inspect-panel">
                      
                      {/* Header title */}
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] text-red-500 font-extrabold font-mono tracking-wider flex items-center gap-1">
                            <ShieldAlert className="w-4 h-4 text-slate-900" />
                            ACTIVE DISPATCH DESK INTAKE
                          </span>
                          <h3 className={`font-display font-black text-slate-900 ${getHeadingSize(2)} leading-snug mt-1`}>
                            {activeReport.title}
                          </h3>
                          <span className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {activeReport.location.address}
                          </span>
                        </div>
                        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-center shrink-0 flex flex-col justify-center min-w-[100px]">
                          <span className="text-[9px] text-red-700 font-extrabold tracking-wider uppercase">AI Priority</span>
                          <span className="text-2xl font-black text-red-800 font-mono mt-0.5">{activeReport.priorityScore}</span>
                        </div>
                      </div>

                      {/* Photo evidence and map locations details */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Photo */}
                        <div className="flex flex-col gap-2">
                          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Photo File Evidence</span>
                          {activeReport.imageUrl ? (
                            <img
                              src={activeReport.imageUrl}
                              alt="Defect analysis"
                              className="w-full aspect-video md:aspect-[4/3] object-cover rounded-xl border border-slate-200 shadow-sm"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-full aspect-video md:aspect-[4/3] bg-slate-50 border border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-400 p-2 text-center">
                              <Layers className="w-8 h-8 mb-2 text-slate-300" />
                              <span className="text-xs font-bold">No attached photo available</span>
                            </div>
                          )}
                        </div>

                        {/* Location Details block */}
                        <div className="flex flex-col gap-2 bg-slate-50 p-4 rounded-xl border border-slate-100">
                          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Geographic Vectors</span>
                          
                          <div className="flex flex-col gap-2 text-xs">
                            <div className="flex justify-between border-b border-slate-200/50 pb-1.5">
                              <span className="text-slate-400">GPS Latitude:</span>
                              <span className="font-mono font-bold text-slate-700">{activeReport.location.lat.toFixed(6)}</span>
                            </div>
                            <div className="flex justify-between border-b border-slate-200/50 pb-1.5">
                              <span className="text-slate-400">GPS Longitude:</span>
                              <span className="font-mono font-bold text-slate-700">{activeReport.location.lng.toFixed(6)}</span>
                            </div>
                            <div className="flex flex-col gap-1">
                              <span className="text-slate-400">Address string:</span>
                              <span className="font-bold text-slate-700 leading-snug">{activeReport.location.address}</span>
                            </div>
                            <div className="flex justify-between border-t border-slate-200/50 pt-2 mt-1">
                              <span className="text-slate-400">AI Category:</span>
                              <span className="font-extrabold text-slate-800">{activeReport.category}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Timeline status track audit trail */}
                      <div className="border-t border-slate-100 pt-4">
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-2 block">Resolution Audit Trail</span>
                        <TimelineVisualizer timeline={activeReport.timeline} currentStatus={activeReport.status} />
                      </div>

                      {/* Dispatch Action controls form */}
                      <form onSubmit={(e) => handleApplyDispatch(e, activeReport.id)} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col gap-4 text-left">
                        <div className="flex items-center gap-1.5 border-b border-slate-200/70 pb-2.5">
                          <Sparkles className="w-4 h-4 text-slate-700" />
                          <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider">Execute Resolution Dispatch Logs</h4>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Status */}
                          <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Transition Status</label>
                            <select
                              value={authorityStatus}
                              onChange={(e) => setAuthorityStatus(e.target.value as any)}
                              className="bg-white border border-slate-200 rounded-lg p-2 text-xs font-bold text-slate-700"
                            >
                              <option value="Reported">Reported</option>
                              <option value="Verified">Verified</option>
                              <option value="Assigned">Assigned</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Resolved">Resolved</option>
                            </select>
                          </div>

                          {/* Agency assigned to */}
                          <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Department Assignment</label>
                            <select
                              value={authorityAssigned}
                              onChange={(e) => setAuthorityAssigned(e.target.value)}
                              className="bg-white border border-slate-200 rounded-lg p-2 text-xs font-bold text-slate-700"
                            >
                              <option value="">-- Select Agency --</option>
                              <option value="PWD Delhi Road Maintenance">PWD Delhi Road Maintenance</option>
                              <option value="Delhi Jal Board (DJB)">Delhi Jal Board (DJB)</option>
                              <option value="BSES Power Distribution">BSES Power Distribution</option>
                              <option value="MCD Sanitation Department">MCD Sanitation Department</option>
                              <option value="Delhi Metro / Traffic Police">Delhi Metro / Traffic Police</option>
                              <option value="Ward Councilor Desk">Ward Councilor Desk</option>
                            </select>
                          </div>

                          {/* Official dispatcher log notes */}
                          <div className="col-span-1 md:col-span-2 flex flex-col gap-1.5">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Official Dispatcher Log Note</label>
                            <textarea
                              value={authorityNotes}
                              onChange={(e) => setAuthorityNotes(e.target.value)}
                              rows={2}
                              className="bg-white border border-slate-200 rounded-lg p-2 text-xs leading-relaxed font-semibold focus:outline-none"
                              placeholder="Describe actions taken, crew dispatch schedules, or resolution details..."
                            />
                          </div>
                        </div>

                        {/* Dispatch trigger */}
                        <button
                          type="submit"
                          disabled={isUpdatingDispatch}
                          className="w-full bg-slate-900 hover:bg-slate-950 text-white font-bold text-xs py-2.5 rounded-xl transition-all shadow flex items-center justify-center gap-2"
                        >
                          {isUpdatingDispatch ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle className="w-4 h-4" />
                          )}
                          Commit Dispatch Update logs
                        </button>
                      </form>

                    </div>
                  ) : (
                    <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center flex flex-col items-center justify-center gap-3">
                      <Layers className="w-12 h-12 text-slate-300 animate-pulse" />
                      <span className="text-xs font-bold text-slate-500">Please select an incident on the left to begin authority dispatch logs.</span>
                    </div>
                  )}
                </div>

              </div>
            )}

          </div>
        )}

      </main>

      {/* Humble Footer */}
      <footer className="bg-white border-t border-slate-100 py-6 px-4 mt-12 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          <p>© 2026 CivicLens. See it. Report it. Solve it.</p>
          <div className="flex gap-4 font-semibold text-slate-500">
            <span>District: Karol Bagh Ward (Ward 95), New Delhi</span>
            <span>•</span>
            <span className="text-blue-600 font-bold">Powered by Gemini 3.5 Flash</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
