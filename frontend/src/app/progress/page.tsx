"use client";

import React, { useEffect, useState } from "react";
import { supabase, DbSession } from "@/lib/supabase";
import { History, Calendar, Award, Activity, ArrowRight, RefreshCw } from "lucide-react";
import Link from "next/link";

export default function ProgressPage() {
  const [sessions, setSessions] = useState<DbSession[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSessions = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: dbError } = await supabase
        .from("sessions")
        .select("*")
        .order("started_at", { ascending: false })
        .limit(20);

      if (dbError) throw dbError;
      setSessions(data || []);
    } catch (err: any) {
      console.warn("Supabase fetch failed, attempting API fallback:", err);
      // Attempt backend fallback
      try {
        const res = await fetch("http://localhost:8000/api/v1/sessions");
        const json = await res.json();
        setSessions(json.sessions || []);
      } catch (apiErr) {
        setError("Unable to load session history. Check network or database connection.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <History className="w-7 h-7 text-indigo-400" />
            Rehabilitation Progress
          </h1>
          <p className="text-sm text-slate-400 mt-1">Review completed therapy reps, scores, and kinematic history</p>
        </div>

        <button
          onClick={fetchSessions}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {isLoading && (
        <div className="flex flex-col items-center justify-center p-16 text-slate-400">
          <RefreshCw className="w-8 h-8 animate-spin text-indigo-400 mb-3" />
          <p className="text-sm">Loading sessions from Supabase...</p>
        </div>
      )}

      {error && (
        <div className="p-6 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-2xl text-sm">
          {error}
        </div>
      )}

      {!isLoading && sessions.length === 0 && !error && (
        <div className="flex flex-col items-center justify-center p-16 bg-slate-900/40 rounded-2xl border border-slate-800 text-center">
          <Activity className="w-12 h-12 text-slate-600 mb-3" />
          <h3 className="text-lg font-bold text-white mb-1">No recorded sessions yet</h3>
          <p className="text-sm text-slate-400 max-w-sm mb-6">
            Complete your first coached exercise repetition in the Live Coach room to see your biomechanical history.
          </p>
          <Link
            href="/coach"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-sm transition-all"
          >
            Start Coached Session <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {!isLoading && sessions.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sessions.map((sess) => {
            const dateStr = new Date(sess.started_at).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <div
                key={sess.id}
                className="flex flex-col bg-slate-900/80 rounded-2xl p-5 border border-slate-800 hover:border-slate-700 transition-colors shadow-lg"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-md">
                    {sess.exercise_name}
                  </span>
                  <div className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{dateStr}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 my-3">
                  <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                      <Award className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Total Reps</span>
                    </div>
                    <span className="text-2xl font-extrabold text-white">{sess.total_reps}</span>
                  </div>

                  <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                      <Activity className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Avg Score</span>
                    </div>
                    <span className="text-2xl font-extrabold text-white">
                      {sess.average_score > 0 ? Math.round(sess.average_score) : "--"}
                    </span>
                  </div>
                </div>

                <div className="mt-auto pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                  <span className="truncate max-w-[150px]">ID: {sess.id.slice(0, 8)}...</span>
                  <span className="text-emerald-400 font-medium">Completed</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
