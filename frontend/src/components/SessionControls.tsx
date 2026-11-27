"use client";

import React, { useState, useEffect } from "react";
import { Play, Square, Info } from "lucide-react";

interface SessionControlsProps {
  isStreaming: boolean;
  onStartSession: () => void;
  onStopSession: () => void;
  exerciseName: string;
}

export const SessionControls: React.FC<SessionControlsProps> = ({
  isStreaming,
  onStartSession,
  onStopSession,
  exerciseName,
}) => {
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isStreaming) {
      timer = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setElapsedSeconds(0);
    }
    return () => clearInterval(timer);
  }, [isStreaming]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* Action Bar */}
      <div className="flex items-center justify-between gap-4 bg-slate-900/80 backdrop-blur border border-slate-800 p-4 rounded-xl">
        <div className="flex items-center gap-3">
          <div
            className={`w-3 h-3 rounded-full ${
              isStreaming ? "bg-emerald-400 animate-pulse" : "bg-slate-600"
            }`}
          />
          <div>
            <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Active Session</div>
            <div className="text-sm font-bold text-white">
              {exerciseName} • <span className="text-indigo-400 font-mono">{formatTime(elapsedSeconds)}</span>
            </div>
          </div>
        </div>

        <div>
          {!isStreaming ? (
            <button
              onClick={onStartSession}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-sm shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-white" /> Start Session
            </button>
          ) : (
            <button
              onClick={onStopSession}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-xl text-sm shadow-lg shadow-rose-600/20 transition-all cursor-pointer"
            >
              <Square className="w-4 h-4 fill-white" /> Stop Session
            </button>
          )}
        </div>
      </div>

      {/* Clinical Disclaimer */}
      <div className="flex items-center gap-2 px-3 py-2 bg-slate-950/60 rounded-lg border border-slate-800 text-slate-400 text-xs">
        <Info className="w-4 h-4 text-slate-500 flex-shrink-0" />
        <span>
          <strong>Medical Notice:</strong> AI motion tracking is for coaching and rehabilitation guidance only. Cease
          immediately if you experience sharp pain.
        </span>
      </div>
    </div>
  );
};
