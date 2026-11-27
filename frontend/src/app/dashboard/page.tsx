"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Copy, Check, Play, ClipboardList } from "lucide-react";
import { getActiveIdentity, ActiveIdentity, RehabPlan } from "@/lib/supabase";
import { AnalyticsSummary, getAnalytics, getPlans } from "@/lib/api";
import { EXERCISE_LIST, EXERCISES } from "@/lib/exercises";
import { RequireAuth } from "@/components/RequireAuth";

const COMP_LABELS: Record<string, string> = {
  knee_valgus: "Medial knee collapse (valgus)",
  excessive_trunk_lean: "Excessive forward trunk lean",
  shoulder_asymmetry: "Uneven shoulder elevation",
  shoulder_shrug_asymmetry: "Upper trapezius shrug / asymmetry",
  bilateral_asymmetry: "Left-right ROM asymmetry",
  trendelenburg_trunk_lean: "Trendelenburg lateral trunk lean",
  excessive_lumbar_flexion: "Excessive lumbar hinge flexion",
};

function DashboardPageInner() {
  const [identity, setIdentity] = useState<ActiveIdentity | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<string>("all");
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [plans, setPlans] = useState<RehabPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedSoap, setCopiedSoap] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const id = await getActiveIdentity();
      if (cancelled) return;
      setIdentity(id);
      try {
        const [a, p] = await Promise.all([
          getAnalytics(id.userId, selectedExercise === "all" ? undefined : selectedExercise),
          getPlans(id.userId),
        ]);
        if (!cancelled) {
          setAnalytics(a);
          setPlans(p);
        }
      } catch {
        // Handled cleanly via empty state
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [selectedExercise]);

  const soapText = useMemo(() => {
    const profile = identity?.profile;
    const focus = profile?.condition_focus || "General Mobility";
    const side = profile?.affected_side || "Bilateral";
    const pain = profile?.baseline_pain ?? 2;
    const prec = profile?.post_op_precaution || "None";
    const exLabel = selectedExercise === "all" ? "All Active Modules" : (EXERCISES[selectedExercise]?.name || selectedExercise);
    const comps = Object.entries(analytics?.compensation_counts || {})
      .map(([k, v]) => `${COMP_LABELS[k] || k} (${v}x)`)
      .join(", ");

    return [
      `REHABCOACH.AI CLINICAL SOAP TELEMETRY NOTE`,
      `Patient: ${identity?.label || "Patient"} | Focus: ${focus} (${side}) | Filter: ${exLabel}`,
      `S (Subjective): Baseline NPRS ${pain}/10. Precaution: ${prec}. Silbernagel status: ${pain <= 2 ? "Green" : pain <= 5 ? "Amber" : "Red"}.`,
      `O (Objective): ${analytics?.session_count ?? 0} sessions, ${analytics?.total_reps ?? 0} completed reps, mean quality ${analytics?.mean_score ?? 0}/100, ROM span ${analytics?.rom_min_avg ?? "--"}° to ${analytics?.rom_max_avg ?? "--"}°. Compensations: ${comps || "None flagged"}.`,
      `A (Assessment): Automated 2D monocular kinematics recorded via phase-hysteresis FSM.`,
      `P (Plan): Continue assigned OKC/CKC sets; verify <5/10 pain response at 24h post-session.`,
    ].join("\n");
  }, [identity, analytics, selectedExercise]);

  const copySoap = async () => {
    try {
      await navigator.clipboard.writeText(soapText);
      setCopiedSoap(true);
      setTimeout(() => setCopiedSoap(false), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const todayTasks = plans[0]?.tasks || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Clinical dashboard &amp; exercise analytics
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {identity?.profile
              ? `${identity.label} — Focus: ${identity.profile.condition_focus} (${identity.profile.affected_side})`
              : "Per-session and per-exercise ROM attainment, compensation frequency, and SOAP notes."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href={selectedExercise !== "all" ? `/coach?exercise=${selectedExercise}` : "/coach"}
            className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-lg bg-[var(--accent-primary)] hover:opacity-90 text-[oklch(0.14_0.02_165)] font-bold text-xs"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start coached session</span>
          </Link>
          <Link
            href="/plans"
            className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-lg surface-card hover:bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-primary)]"
          >
            <ClipboardList className="w-4 h-4" />
            <span>Edit session plan</span>
          </Link>
        </div>
      </div>

      {/* Per-Exercise Module Filter Strip (All 10 Modules) */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[var(--text-muted)]">Filter telemetry by exercise module</p>
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => setSelectedExercise("all")}
            className={`min-h-[44px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
              selectedExercise === "all"
                ? "bg-[var(--accent-primary-dim)] text-[var(--accent-primary)] border-[var(--accent-primary)]"
                : "surface-card text-[var(--text-secondary)] hover:text-white"
            }`}
          >
            All modules (10)
          </button>
          {EXERCISE_LIST.map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => setSelectedExercise(ex.id)}
              className={`min-h-[44px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                selectedExercise === ex.id
                  ? "bg-[var(--accent-primary-dim)] text-[var(--accent-primary)] border-[var(--accent-primary)]"
                  : "surface-card text-[var(--text-secondary)] hover:text-white"
              }`}
            >
              {ex.name}
            </button>
          ))}
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card rounded-xl p-5">
          <p className="text-xs text-[var(--text-muted)]">Sessions recorded</p>
          <p className="font-telemetry text-3xl font-bold text-[var(--text-primary)] mt-1.5">
            {loading ? "--" : analytics?.session_count ?? 0}
          </p>
        </div>
        <div className="surface-card rounded-xl p-5">
          <p className="text-xs text-[var(--text-muted)]">Completed reps</p>
          <p className="font-telemetry text-3xl font-bold text-[var(--text-primary)] mt-1.5">
            {loading ? "--" : analytics?.total_reps ?? 0}
          </p>
        </div>
        <div className="surface-card rounded-xl p-5">
          <p className="text-xs text-[var(--text-muted)]">Mean form score</p>
          <p className="font-telemetry text-3xl font-bold text-[var(--accent-primary)] mt-1.5">
            {loading ? "--" : `${analytics?.mean_score ?? 0}%`}
          </p>
        </div>
        <div className="surface-card rounded-xl p-5">
          <p className="text-xs text-[var(--text-muted)]">Average ROM span</p>
          <p className="font-telemetry text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1.5">
            {loading || analytics?.rom_min_avg == null
              ? "--"
              : `${analytics.rom_min_avg}° – ${analytics.rom_max_avg}°`}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Per-Exercise Breakdown & Daily Tasks */}
        <div className="lg:col-span-7 space-y-6">
          <div className="surface-card rounded-xl p-5 space-y-4">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Per-exercise breakdown
            </h2>
            {analytics && analytics.exercise_breakdown.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                    <tr>
                      <th className="py-2.5 pr-3">Exercise</th>
                      <th className="py-2.5 px-3">Sessions</th>
                      <th className="py-2.5 px-3">Reps</th>
                      <th className="py-2.5 px-3">Mean / Peak</th>
                      <th className="py-2.5 pl-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {analytics.exercise_breakdown.map((row) => (
                      <tr key={row.exercise_name}>
                        <td className="py-3 pr-3 font-semibold text-[var(--text-primary)]">
                          {EXERCISES[row.exercise_name]?.name || row.exercise_name}
                        </td>
                        <td className="py-3 px-3 font-telemetry text-[var(--text-secondary)]">{row.sessions}</td>
                        <td className="py-3 px-3 font-telemetry text-[var(--text-secondary)]">{row.total_reps}</td>
                        <td className="py-3 px-3 font-telemetry text-[var(--accent-primary)]">
                          {row.average_score}% / {row.best_score}%
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <Link
                            href={`/coach?exercise=${row.exercise_name}`}
                            className="inline-flex items-center px-3 py-1.5 rounded-md elevated-card text-[var(--text-primary)] hover:text-[var(--accent-primary)] font-semibold"
                          >
                            Train
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)] py-4">
                No completed repetitions recorded yet for this filter. Launch Live coach to capture your first set.
              </p>
            )}
          </div>

          <div className="surface-card rounded-xl p-5 space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Assigned session plan tasks
              </h2>
              <span className="text-xs text-[var(--text-muted)]">{plans[0]?.title || "Starter Protocol"}</span>
            </div>
            <div className="space-y-2.5">
              {todayTasks.map((task) => {
                const ex = EXERCISES[task.exercise_id];
                return (
                  <div key={task.id} className="elevated-card rounded-lg p-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {ex?.name || task.exercise_id}
                      </p>
                      <p className="font-telemetry text-xs text-[var(--text-muted)] mt-0.5">
                        Progress: {task.completed_reps} / {task.target_reps} reps ({task.target_sets} sets target)
                      </p>
                    </div>
                    <Link
                      href={`/coach?exercise=${task.exercise_id}&task_id=${task.id}`}
                      className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg bg-[var(--accent-primary)] text-[oklch(0.14_0.02_165)] font-bold text-xs shrink-0"
                    >
                      {task.is_completed ? "Repeat" : "Start"}
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Compensation Summary + Copyable SOAP Note */}
        <div className="lg:col-span-5 space-y-6">
          <div className="surface-card rounded-xl p-5 space-y-4">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Detected compensation patterns
            </h2>
            {analytics && Object.keys(analytics.compensation_counts).length > 0 ? (
              <ul className="space-y-2.5">
                {Object.entries(analytics.compensation_counts).map(([flag, count]) => (
                  <li key={flag} className="elevated-card rounded-lg px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <span className="text-[var(--text-secondary)]">{COMP_LABELS[flag] || flag}</span>
                    <span className="font-telemetry font-bold text-[var(--accent-amber)]">{count} reps</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                No compensation flags triggered in recorded reps for this selection.
              </p>
            )}
          </div>

          <div className="surface-card rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Clinical SOAP export note
              </h2>
              <button
                type="button"
                onClick={copySoap}
                className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-md elevated-card text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
              >
                {copiedSoap ? <Check className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSoap ? "Copied" : "Copy note"}</span>
              </button>
            </div>
            <pre className="elevated-card rounded-lg p-3.5 text-[11px] font-telemetry text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed overflow-x-auto">
              {soapText}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <RequireAuth featureName="Clinical analytics dashboard">
      <DashboardPageInner />
    </RequireAuth>
  );
}
