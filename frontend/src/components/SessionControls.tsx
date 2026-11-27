"use client";

import React, { useState, useEffect } from "react";
import { Play, Square, Info, Volume2, VolumeX } from "lucide-react";

interface SessionControlsProps {
  isStreaming: boolean;
  onStartSession: () => void;
  onStopSession: () => void;
  exerciseName: string;
  phase?: string | null;
  voiceEnabled?: boolean;
  onToggleVoice?: () => void;
}

const phaseLabel: Record<string, string> = {
  READY: "Ready",
  INFLECTION: "Active",
  RETURNING: "Returning",
  rest: "Rest",
  active: "Active",
};

export const SessionControls: React.FC<SessionControlsProps> = ({
  isStreaming,
  onStartSession,
  onStopSession,
  exerciseName,
  phase,
  voiceEnabled = false,
  onToggleVoice,
}) => {
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  useEffect(() => {
    let timer: NodeJS.Timeout | undefined;
    if (isStreaming) {
      timer = setInterval(() => setElapsedSeconds((prev) => prev + 1), 1000);
    } else {
      setElapsedSeconds(0);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isStreaming]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const normalizedPhase = phase ? phaseLabel[phase] || phase : null;

  return (
    <div className="flex flex-col gap-3 w-full">
      <div className="flex items-center justify-between gap-4 bg-slate-900/80 backdrop-blur border border-slate-800 p-4 rounded-xl">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-3 h-3 rounded-full ${isStreaming ? "bg-emerald-400 animate-pulse" : "bg-slate-600"}`} />
          <div className="min-w-0">
            <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold flex items-center gap-2">
              <span>Active Session</span>
              {normalizedPhase && (
                <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[10px] font-bold normal-case tracking-normal">
                  {normalizedPhase}
                </span>
              )}
            </div>
            <div className="text-sm font-bold text-white truncate">
              {exerciseName} • <span className="text-indigo-400 font-mono">{formatTime(elapsedSeconds)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onToggleVoice && (
            <button
              onClick={onToggleVoice}
              className="inline-flex items-center gap-2 px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl text-sm border border-slate-700 transition-all cursor-pointer"
              title={voiceEnabled ? "Mute voice cues" : "Enable voice cues"}
              aria-label={voiceEnabled ? "Mute voice cues" : "Enable voice cues"}
            >
              {voiceEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
              <span className="hidden sm:inline">{voiceEnabled ? "Voice On" : "Voice Off"}</span>
            </button>
          )}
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

      <div className="flex items-center gap-2 px-3 py-2 bg-slate-950/60 rounded-lg border border-slate-800 text-slate-400 text-xs">
        <Info className="w-4 h-4 text-slate-500 flex-shrink-0" />
        <span>
          <strong>Medical Notice:</strong> AI motion tracking is for coaching and rehabilitation guidance only. Cease immediately if you experience sharp pain.
        </span>
      </div>
    </div>
  );
};