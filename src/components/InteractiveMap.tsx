import { useState, useRef, useEffect, MouseEvent } from "react";
import { IssueReport, Location } from "../types";
import { MapPin, Info, AlertTriangle, CheckCircle, HelpCircle } from "lucide-react";

interface InteractiveMapProps {
  reports: IssueReport[];
  onSelectReport?: (report: IssueReport) => void;
  selectedReportId?: string | null;
  isReportingMode?: boolean;
  reportingLocation?: Location | null;
  onSetReportingLocation?: (loc: Location) => void;
}

// Bounding box coordinates for Karol Bagh Ward (Delhi segment)
const LAT_MIN = 37.7700;
const LAT_MAX = 37.7850;
const LNG_MIN = -122.4300;
const LNG_MAX = -122.4100;

export default function InteractiveMap({
  reports,
  onSelectReport,
  selectedReportId,
  isReportingMode = false,
  reportingLocation,
  onSetReportingLocation
}: InteractiveMapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoveredReport, setHoveredReport] = useState<IssueReport | null>(null);

  // Convert Lat/Lng to SVG coordinate (0 - 500)
  const getCoords = (lat: number, lng: number) => {
    const x = ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * 500;
    const y = (1 - (lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * 500;
    return { x, y };
  };

  // Convert SVG Click back to Lat/Lng
  const handleMapClick = (e: MouseEvent<SVGSVGElement>) => {
    if (!isReportingMode || !onSetReportingLocation || !svgRef.current) return;

    const rect = svgRef.current.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 500;
    const clickY = ((e.clientY - rect.top) / rect.height) * 500;

    // Convert to lat/lng
    const lng = LNG_MIN + (clickX / 500) * (LNG_MAX - LNG_MIN);
    const lat = LAT_MIN + (1 - clickY / 500) * (LAT_MAX - LAT_MIN);

    // Simulate a high-fidelity street address based on the click coordinates
    let street = "Pusa Road";
    let houseNumber = Math.floor(10 + (clickX + clickY) * 0.8);
    
    if (clickY < 180) {
      street = "Ajmal Khan Road";
    } else if (clickY > 320) {
      street = "Padam Singh Road";
    } else if (clickX < 200) {
      street = "Guru Ravidas Marg";
      houseNumber = Math.floor(1 + clickY / 15);
    } else if (clickX > 350) {
      street = "Arya Samaj Road";
    } else {
      street = "Pyare Lal Road";
    }

    const address = `${houseNumber}, ${street}, Karol Bagh, New Delhi, DL`;

    onSetReportingLocation({
      lat: parseFloat(lat.toFixed(6)),
      lng: parseFloat(lng.toFixed(6)),
      address
    });
  };

  // Color mapping based on severity
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "Critical": return "text-red-600 bg-red-100 border-red-500 fill-red-500";
      case "High": return "text-orange-500 bg-orange-100 border-orange-400 fill-orange-400";
      case "Medium": return "text-amber-500 bg-amber-100 border-amber-400 fill-amber-400";
      default: return "text-blue-500 bg-blue-100 border-blue-400 fill-blue-400";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "Resolved": return <CheckCircle className="w-3 h-3 text-blue-600" />;
      case "In Progress": return <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />;
      default: return <AlertTriangle className="w-3 h-3 text-amber-500" />;
    }
  };

  return (
    <div className="relative w-full aspect-square md:aspect-[4/3] bg-slate-50 rounded-2xl overflow-hidden border border-slate-200 shadow-inner">
      {/* HUD Bar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex justify-between items-center bg-white/95 backdrop-blur-md px-3 py-2 rounded-xl border border-slate-200/80 shadow-sm text-xs">
        <div className="flex items-center gap-2 text-slate-700 font-medium">
          <MapPin className="w-4 h-4 text-blue-600" />
          <span>Interactive Community Map: <strong>Karol Bagh Ward (Ward 95)</strong></span>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-slate-500 font-mono">
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-red-500"></span> Critical</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-orange-400"></span> High</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span> Medium</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-400"></span> Low</span>
        </div>
      </div>

      {isReportingMode && (
        <div className="absolute bottom-3 left-3 right-3 z-10 bg-blue-50 border border-blue-200 px-4 py-2.5 rounded-xl text-blue-800 text-xs shadow-sm flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
            </span>
            <span>
              {reportingLocation 
                ? `Pin dropped: ${reportingLocation.address}` 
                : "Click anywhere on the map grid below to pin your issue's location."}
            </span>
          </div>
          {reportingLocation && (
            <span className="text-[10px] bg-blue-100 font-mono text-blue-700 px-2 py-0.5 rounded-md">
              {reportingLocation.lat.toFixed(4)}, {reportingLocation.lng.toFixed(4)}
            </span>
          )}
        </div>
      )}

      {/* Vector SVG Map Layer */}
      <svg
        ref={svgRef}
        viewBox="0 0 500 500"
        className={`w-full h-full select-none transition-all duration-300 ${isReportingMode ? "cursor-crosshair bg-blue-50/10" : "bg-slate-100"}`}
        onClick={handleMapClick}
        id="interactive-svg-map"
      >
        {/* PARKS (Blocks of green) */}
        <rect x="20" y="320" width="160" height="150" rx="16" fill="#e8f5e9" opacity="0.9" /> {/* Mission Park */}
        <text x="100" y="400" textAnchor="middle" fill="#2e7d32" fontSize="12" fontWeight="600" opacity="0.65" fontFamily="sans-serif">
          Karol Bagh Central Park
        </text>

        <rect x="330" y="40" width="140" height="110" rx="12" fill="#e8f5e9" opacity="0.9" /> {/* North Gardens */}
        <text x="400" y="100" textAnchor="middle" fill="#2e7d32" fontSize="10" fontWeight="600" opacity="0.65" fontFamily="sans-serif">
          Ajmal Khan District Park
        </text>

        {/* RIVER / CANAL (Blue ribbon) */}
        <path d="M 0,50 Q 150,80 250,0 T 500,20" fill="none" stroke="#e0f2f1" strokeWidth="24" strokeLinecap="round" opacity="0.7" />
        <path d="M 0,50 Q 150,80 250,0 T 500,20" fill="none" stroke="#b2dfdb" strokeWidth="12" strokeLinecap="round" opacity="0.6" />
        <text x="130" y="44" fill="#00796b" fontSize="8" fontWeight="500" opacity="0.5" transform="rotate(10, 130, 44)" fontFamily="sans-serif">
          Najafgarh Drain Channel
        </text>

        {/* STREET GRID */}
        {/* Horizontal Streets */}
        <line x1="0" y1="120" x2="500" y2="120" stroke="#ffffff" strokeWidth="16" /> {/* Pine St */}
        <line x1="0" y1="120" x2="500" y2="120" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="4 4" />
        <text x="30" y="114" fill="#64748b" fontSize="9" fontWeight="500" opacity="0.8" fontFamily="sans-serif">AJMAL KHAN ROAD</text>

        <line x1="0" y1="260" x2="500" y2="260" stroke="#ffffff" strokeWidth="20" /> {/* Main St */}
        <line x1="0" y1="260" x2="500" y2="260" stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 4" />
        <text x="260" y="254" fill="#475569" fontSize="10" fontWeight="600" opacity="0.9" fontFamily="sans-serif">PUSA ROAD</text>

        <line x1="0" y1="380" x2="500" y2="380" stroke="#ffffff" strokeWidth="16" /> {/* Valencia St */}
        <line x1="0" y1="380" x2="500" y2="380" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="4 4" />
        <text x="240" y="374" fill="#64748b" fontSize="9" fontWeight="500" opacity="0.8" fontFamily="sans-serif">PADAM SINGH ROAD</text>

        {/* Vertical Streets */}
        <line x1="120" y1="0" x2="120" y2="500" stroke="#ffffff" strokeWidth="16" /> {/* West Path / 3rd Ave */}
        <line x1="120" y1="0" x2="120" y2="500" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="4 4" />
        <text x="126" y="470" fill="#64748b" fontSize="9" fontWeight="500" opacity="0.8" transform="rotate(-90, 126, 470)" fontFamily="sans-serif">GURU RAVIDAS MARG</text>

        <line x1="280" y1="0" x2="280" y2="500" stroke="#ffffff" strokeWidth="18" /> {/* 5th Ave */}
        <line x1="280" y1="0" x2="280" y2="500" stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 4" />
        <text x="286" y="200" fill="#475569" fontSize="10" fontWeight="600" opacity="0.9" transform="rotate(-90, 286, 200)" fontFamily="sans-serif">PYARE LAL ROAD</text>

        <line x1="420" y1="0" x2="420" y2="500" stroke="#ffffff" strokeWidth="14" /> {/* Broad St */}
        <line x1="420" y1="0" x2="420" y2="500" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="4 4" />
        <text x="426" y="180" fill="#64748b" fontSize="9" fontWeight="500" opacity="0.8" transform="rotate(-90, 426, 180)" fontFamily="sans-serif">ARYA SAMAJ ROAD</text>

        {/* NEIGHBORHOOD LABELS */}
        <text x="60" y="160" fill="#94a3b8" fontSize="10" fontWeight="600" opacity="0.5" fontFamily="sans-serif">BLOCK 10</text>
        <text x="360" y="300" fill="#94a3b8" fontSize="10" fontWeight="600" opacity="0.5" fontFamily="sans-serif">BLOCK 24</text>

        {/* EXISTING ISSUE MARKERS */}
        {!isReportingMode && reports.map((report) => {
          const { x, y } = getCoords(report.location.lat, report.location.lng);
          const isSelected = selectedReportId === report.id;
          const isHovered = hoveredReport?.id === report.id;

          const severityColor = report.severity === "Critical" ? "#ef4444" :
                                report.severity === "High" ? "#f97316" :
                                report.severity === "Medium" ? "#f59e0b" : "#3b82f6";

          return (
            <g
              key={report.id}
              onClick={(e) => {
                e.stopPropagation();
                if (onSelectReport) onSelectReport(report);
              }}
              onMouseEnter={() => setHoveredReport(report)}
              onMouseLeave={() => setHoveredReport(null)}
              className="cursor-pointer group"
              id={`marker-${report.id}`}
            >
              {/* Outer pulsing halo for selected or hovered item */}
              {(isSelected || isHovered) && (
                <circle
                  cx={x}
                  cy={y}
                  r="22"
                  fill={severityColor}
                  fillOpacity="0.15"
                  className="animate-ping"
                  style={{ animationDuration: "1.8s" }}
                />
              )}

              {/* Normal Hover Ring */}
              <circle
                cx={x}
                cy={y}
                r={isSelected ? "15" : "11"}
                fill="none"
                stroke={severityColor}
                strokeWidth={isSelected ? "3" : "2"}
                className="transition-all duration-300"
              />

              {/* Inner Pin Dot */}
              <circle
                cx={x}
                cy={y}
                r={isSelected ? "7" : "5"}
                fill={severityColor}
                className="transition-all duration-300 drop-shadow"
              />

              {/* Small indicator label for high priority */}
              {report.priorityScore >= 80 && (
                <circle
                  cx={x + 6}
                  cy={y - 6}
                  r="3.5"
                  fill="#ef4444"
                  stroke="#ffffff"
                  strokeWidth="1"
                />
              )}
            </g>
          );
        })}

        {/* REPORTING DROP PIN PREVIEW */}
        {isReportingMode && reportingLocation && (() => {
          const { x, y } = getCoords(reportingLocation.lat, reportingLocation.lng);
          return (
            <g className="animate-bounce">
              <circle cx={x} cy={y} r="16" fill="#10b981" fillOpacity="0.2" />
              <circle cx={x} cy={y} r="8" fill="none" stroke="#10b981" strokeWidth="2.5" />
              <path
                d={`M ${x} ${y} L ${x - 6} ${y - 18} A 6 6 0 1 1 ${x + 6} ${y - 18} Z`}
                fill="#10b981"
                stroke="#ffffff"
                strokeWidth="1.5"
                className="drop-shadow-md"
              />
              <circle cx={x} cy={y - 18} r="2.5" fill="#ffffff" />
            </g>
          );
        })()}
      </svg>

      {/* Hover Mini Card */}
      {hoveredReport && !isReportingMode && (() => {
        const { x, y } = getCoords(hoveredReport.location.lat, hoveredReport.location.lng);
        // Position tooltip nicely relative to map size
        const tooltipLeft = x > 250 ? "auto" : `${(x / 500) * 100}%`;
        const tooltipRight = x > 250 ? `${100 - (x / 500) * 100}%` : "auto";
        const tooltipTop = y > 250 ? "auto" : `${(y / 500) * 100 + 4}%`;
        const tooltipBottom = y > 250 ? `${100 - (y / 500) * 100 + 4}%` : "auto";

        const severityBadgeColor = hoveredReport.severity === "Critical" ? "bg-red-50 text-red-700 border-red-200" :
                                   hoveredReport.severity === "High" ? "bg-orange-50 text-orange-700 border-orange-200" :
                                   hoveredReport.severity === "Medium" ? "bg-amber-50 text-amber-700 border-amber-200" :
                                   "bg-blue-50 text-blue-700 border-blue-200";

        return (
          <div
            className="absolute z-30 pointer-events-none bg-white/95 backdrop-blur-md p-3 rounded-xl border border-slate-200 shadow-xl max-w-[220px] transition-all duration-200 text-xs flex flex-col gap-1.5 animate-fade-in"
            style={{
              left: tooltipLeft,
              right: tooltipRight,
              top: tooltipTop,
              bottom: tooltipBottom
            }}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${severityBadgeColor}`}>
                {hoveredReport.severity}
              </span>
              <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded flex items-center gap-1 font-mono">
                {getStatusIcon(hoveredReport.status)}
                {hoveredReport.status}
              </span>
            </div>
            <h4 className="font-bold text-slate-800 line-clamp-1">{hoveredReport.title}</h4>
            <p className="text-[11px] text-slate-500 line-clamp-2 leading-snug">{hoveredReport.description}</p>
            <div className="flex justify-between items-center text-[10px] text-slate-400 border-t border-slate-100 pt-1.5 mt-0.5">
              <span>👤 {hoveredReport.upvotes} confirmations</span>
              <span className="font-semibold text-blue-600 font-mono">Score: {hoveredReport.priorityScore}</span>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
