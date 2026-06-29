import { TimelineEvent } from "../types";
import { CheckCircle, Clock, Send, Shield, User } from "lucide-react";

interface TimelineVisualizerProps {
  timeline: TimelineEvent[];
  currentStatus: string;
}

export default function TimelineVisualizer({ timeline, currentStatus }: TimelineVisualizerProps) {
  // Ordered statuses
  const order: Array<TimelineEvent['status']> = ['Reported', 'Verified', 'Assigned', 'In Progress', 'Resolved'];
  
  const getStatusIndex = (st: string) => {
    return order.indexOf(st as any);
  };

  const currentIndex = getStatusIndex(currentStatus);

  const getStatusIcon = (status: string, isDone: boolean, isActive: boolean) => {
    if (isDone) {
      return <CheckCircle className="w-5 h-5 text-blue-600" />;
    }
    if (isActive) {
      return (
        <span className="flex h-5 w-5 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-5 w-5 bg-blue-600 flex items-center justify-center">
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
          </span>
        </span>
      );
    }
    return <Clock className="w-5 h-5 text-slate-300" />;
  };

  return (
    <div className="flex flex-col gap-5 py-2">
      {/* Visual Progress Steps Header */}
      <div className="flex items-center justify-between w-full px-2 mb-2 relative">
        {/* Background track line */}
        <div className="absolute top-[18px] left-[10%] right-[10%] h-1 bg-slate-100 -z-10" />
        {/* Active progress track line */}
        <div 
          className="absolute top-[18px] left-[10%] h-1 bg-gradient-to-r from-blue-500 to-sky-500 -z-10 transition-all duration-700" 
          style={{ width: `${currentIndex > 0 ? (currentIndex / 4) * 80 : 0}%` }}
        />

        {order.map((step, idx) => {
          const isDone = idx < currentIndex || (currentStatus === "Resolved" && idx <= currentIndex);
          const isActive = currentStatus === step && currentStatus !== "Resolved";
          
          return (
            <div key={step} className="flex flex-col items-center flex-1 relative">
              <div className="z-10 bg-white p-1 rounded-full">
                {getStatusIcon(step, isDone, isActive)}
              </div>
              <span className={`text-[10px] font-medium mt-1.5 ${isActive ? "text-blue-600 font-bold" : isDone ? "text-slate-600 font-semibold" : "text-slate-400"}`}>
                {step}
              </span>
            </div>
          );
        })}
      </div>

      {/* Narrative list of events */}
      <div className="flex flex-col gap-4 border-l-2 border-slate-100 pl-4 ml-3.5 mt-2">
        {timeline.map((event, idx) => {
          const isSystem = event.actor === "CivicLens System";
          const isAuthority = event.actor === "City Administrator" || event.actor.includes("Lead") || event.actor.includes("Dispatcher");

          return (
            <div key={idx} className="relative group animate-fade-in">
              {/* Bullet Node */}
              <span className="absolute -left-[23px] top-1 bg-white p-0.5 rounded-full border-2 border-slate-200 group-hover:border-slate-400 transition-colors">
                <span className={`block w-1.5 h-1.5 rounded-full ${isSystem ? "bg-purple-500" : isAuthority ? "bg-blue-500" : "bg-slate-400"}`} />
              </span>
              
              <div className="flex flex-col">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    {event.status}
                    <span className="text-[10px] text-slate-400 font-normal">|</span>
                    <span className={`text-[10px] font-medium px-1.5 py-0.2 rounded-md ${
                      isSystem ? "bg-purple-50 text-purple-600" : 
                      isAuthority ? "bg-blue-50 text-blue-600" : "bg-slate-50 text-slate-600"
                    }`}>
                      {event.actor}
                    </span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {event.message}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
