"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, ChevronDown, ChevronUp } from "lucide-react";
import { DbSession, DbExerciseRecord, getActiveIdentity } from "@/lib/supabase";
import { getRecentSessions, getSessionDetail } from "@/lib/api";
import { EXERCISES } from "@/lib/exercises";
import { RequireAuth } from "@/components/RequireAuth";

type SessionDetail = DbSession & {
  records?: DbExerciseRecord[];
  status?: string;
  ended_at?: string | null;
};

function ProgressPageInner() {
  const [sessions, setSessions] = useState<DbSession[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detailsById, setDetailsById] = useState<Record<string, SessionDetail>>({});
  const [detailLoadingId, setDetailLoadingId] = useState<string | null>(null);

  const fetchSessions = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const id = await getActiveIdentity();
      const rows = await getRecentSessions(25, id.userId);
      setSessions(rows);
    } catch {
      setError("Unable to load session history. Check connection to backend API.");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleDetails = async (sessionId: string) => {
    if (expandedId === sessionId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(sessionId);
    if (detailsById[sessionId]?.records) return;

    setDetailLoadingId(sessionId);
    try {
      const detail = await getSessionDetail(sessionId);
      setDetailsById((prev) => ({ ...prev, [sessionId]: detail }));
    } catch {
      const fallback = sessions.find((s) => s.id === sessionId);
      if (fallback) {
        setDetailsById((prev) => ({ ...prev, [sessionId]: { ...fallback, records: [] } }));
      }
    } finally {
      setDetailLoadingId(null);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Session history &amp; rep log
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Review completed repetitions, joint angle ROM bounds, and compensation flags per session.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchSessions}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] surface-card hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          <span>Refresh log</span>
        </button>
      </div>

      {isLoading && (
        <div className="surface-card rounded-xl p-12 text-center text-sm text-[var(--text-muted)]">
          Loading recorded sessions...
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-[oklch(0.65_0.21_20_/_0.14)] border border-[oklch(0.65_0.21_20_/_0.45)] p-5 text-sm text-[oklch(0.86_0.12_20)]">
          {error}
        </div>
      )}

      {!isLoading && sessions.length === 0 && !error && (
        <div className="surface-card rounded-xl p-12 text-center space-y-4">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            No recorded sessions yet
          </h2>
          <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
            Complete your first coached repetition in Live coach to populate your clinical log.
          </p>
          <Link
            href="/coach"
            className="inline-flex items-center justify-center px-5 min-h-[44px] bg-[var(--accent-primary)] text-[oklch(0.14_0.02_165)] font-bold rounded-lg text-xs"
          >
            Open live coach
          </Link>
        </div>
      )}

      {!isLoading && sessions.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sessions.map((sess) => {
            const dateStr = new Date(sess.started_at).toLocaleString(undefined, {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });
            const expanded = expandedId === sess.id;
            const detail = detailsById[sess.id];
            const records = detail?.records || [];
            const exTitle = EXERCISES[sess.exercise_name]?.name || sess.exercise_name;

            return (
              <div key={sess.id} className="surface-card rounded-xl p-5 flex flex-col gap-4">
                <div className="flex items-baseline justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
                  <span className="font-display text-sm font-bold text-[var(--text-primary)]">{exTitle}</span>
                  <span className="font-telemetry text-[11px] text-[var(--text-muted)]">{dateStr}</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="elevated-card rounded-lg p-3">
                    <p className="text-xs text-[var(--text-muted)]">Reps</p>
                    <p className="font-telemetry text-2xl font-bold text-[var(--text-primary)] mt-0.5">
                      {sess.total_reps}
                    </p>
                  </div>
                  <div className="elevated-card rounded-lg p-3">
                    <p className="text-xs text-[var(--text-muted)]">Avg score</p>
                    <p className="font-telemetry text-2xl font-bold text-[var(--accent-primary)] mt-0.5">
                      {sess.average_score > 0 ? `${Math.round(sess.average_score)}%` : "--"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleDetails(sess.id)}
                  className="min-h-[44px] px-3.5 rounded-lg elevated-card text-xs font-semibold text-[var(--text-secondary)] hover:text-white flex items-center justify-between cursor-pointer"
                >
                  <span>{expanded ? "Hide rep details" : "Inspect rep telemetry"}</span>
                  {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>

                {expanded && (
                  <div className="elevated-card rounded-lg p-3 space-y-2 max-h-60 overflow-y-auto">
                    {detailLoadingId === sess.id ? (
                      <p className="text-xs text-[var(--text-muted)]">Loading repetitions...</p>
                    ) : records.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">No completed reps stored for this session.</p>
                    ) : (
                      records.map((r, idx) => (
                        <div key={r.id || `${sess.id}-${idx}`} className="surface-card rounded-md p-2.5 text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[var(--text-primary)]">Rep {r.rep_number}</span>
                            <span className="font-telemetry font-bold text-[var(--accent-primary)]">
                              {Math.round(r.score)}%
                            </span>
                          </div>
                          {(r.min_angle != null || r.max_angle != null) && (
                            <p className="font-telemetry text-[11px] text-[var(--text-muted)]">
                              ROM: {r.min_angle ?? "--"}° to {r.max_angle ?? "--"}°
                            </p>
                          )}
                          {r.feedback_summary && (
                            <p className="text-[11px] text-[var(--text-secondary)]">{r.feedback_summary}</p>
                          )}
                          {r.compensation_flags && r.compensation_flags.length > 0 && (
                            <p className="text-[11px] text-[var(--accent-amber)]">
                              Flags: {r.compensation_flags.join(", ")}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ProgressPage() {
  return (
    <RequireAuth featureName="Session history & rep log">
      <ProgressPageInner />
    </RequireAuth>
  );
}
