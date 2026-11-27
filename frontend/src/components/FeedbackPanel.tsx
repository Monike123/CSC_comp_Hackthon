"use client";

import React from "react";
import { CheckCircle2, AlertTriangle, AlertOctagon, TrendingUp, Award } from "lucide-react";

interface FeedbackPanelProps {
  score: number;
  repCount: number;
  feedback: string;
  severity: "good" | "warning" | "critical";
  primaryAngle: number | null;
  targetAngleName: string;
  recentRepScores: number[];
  phase?: string | null;
}

const phaseLabels: Record<string, string> = {
  READY: "Ready",
  INFLECTION: "Active",
  RETURNING: "Returning",
  rest: "Rest",
  active: "Active",
};

export const FeedbackPanel: React.FC<FeedbackPanelProps> = ({
  score,
  repCount,
  feedback,
  severity,
  primaryAngle,
  targetAngleName,
  recentRepScores,
  phase,
}) => {
  // SVG Ring calculation
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

  let ringColor = "stroke-emerald-400";
  let textColor = "text-emerald-400";
  let statusBg = "bg-emerald-500/10 border-emerald-500/20 text-emerald-300";
  let StatusIcon = CheckCircle2;

  if (severity === "critical" || score < 50) {
    ringColor = "stroke-rose-500";
    textColor = "text-rose-500";
    statusBg = "bg-rose-500/10 border-rose-500/20 text-rose-300";
    StatusIcon = AlertOctagon;
  } else if (severity === "warning" || score < 80) {
    ringColor = "stroke-amber-400";
    textColor = "text-amber-400";
    statusBg = "bg-amber-500/10 border-amber-500/20 text-amber-300";
    StatusIcon = AlertTriangle;
  }

  return (
    <div className="flex flex-col gap-4 bg-slate-900/90 backdrop-blur-md rounded-2xl p-5 border border-slate-800 shadow-xl">
      {/* Top Metrics Row */}
      <div className="grid grid-cols-3 gap-3 items-center">
        {/* Metric 1: Circular Score Gauge */}
        <div className="flex flex-col items-center justify-center p-3 bg-slate-950/60 rounded-xl border border-slate-800/80">
          <div className="relative w-24 h-24 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                className="stroke-slate-800"
                strokeWidth="8"
                fill="transparent"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                className={`${ringColor} transition-all duration-300`}
                strokeWidth="8"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-2xl font-black ${textColor}`}>{Math.round(score)}</span>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Score</span>
            </div>
          </div>
        </div>

        {/* Metric 2: Rep Counter */}
        <div className="flex flex-col items-center justify-center p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 h-full">
          <div className="flex items-center gap-1.5 text-indigo-400 mb-1">
            <Award className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">Reps</span>
          </div>
          <span className="text-4xl font-extrabold text-white">{repCount}</span>
          <span className="text-[11px] text-slate-400 mt-1">Completed</span>
        </div>

        {/* Metric 3: Live Joint Angle */}
        <div className="flex flex-col items-center justify-center p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 h-full">
          <div className="flex items-center gap-1.5 text-cyan-400 mb-1">
            <TrendingUp className="w-4 h-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider truncate max-w-[80px]">
              {targetAngleName}
            </span>
          </div>
          <span className="text-3xl font-bold text-white">
            {primaryAngle !== null ? `${Math.round(primaryAngle)}°` : "--"}
          </span>
          <span className="text-[11px] text-slate-400 mt-1">Real-time ROM</span>
        </div>
      </div>

      {/* Dynamic Knowledge of Performance (KP) Feedback Banner */}
      <div className={`flex items-start gap-3 p-4 rounded-xl border transition-all ${statusBg}`}>
        <StatusIcon className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <p className="text-sm font-semibold leading-relaxed">{feedback}</p>
          </div>
          {phase && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-950/30 border border-white/10 text-[10px] font-bold uppercase tracking-wider">
              Phase: {phaseLabels[phase] || phase}
            </span>
          )}
        </div>
      </div>

      {/* Last 10 Reps Score Mini-History Bar Chart */}
      {recentRepScores.length > 0 && (
        <div className="bg-slate-950/50 rounded-xl p-3 border border-slate-800/60">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="font-medium">Recent Reps Quality</span>
            <span>Last {recentRepScores.length} reps</span>
          </div>
          <div className="flex items-end gap-1.5 h-12 w-full pt-2">
            {recentRepScores.slice(-10).map((repScore, idx) => {
              let barColor = "bg-emerald-500";
              if (repScore < 50) barColor = "bg-rose-500";
              else if (repScore < 80) barColor = "bg-amber-400";

              return (
                <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                  <div
                    style={{ height: `${Math.max(15, repScore)}%` }}
                    className={`w-full rounded-t-sm ${barColor} transition-all duration-300`}
                  />
                  {/* Tooltip on hover */}
                  <div className="absolute -top-7 opacity-0 group-hover:opacity-100 bg-slate-800 text-[10px] text-white px-1.5 py-0.5 rounded shadow pointer-events-none transition-opacity">
                    {Math.round(repScore)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
