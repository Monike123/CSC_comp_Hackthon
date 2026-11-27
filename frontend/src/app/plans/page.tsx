"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Play, CheckCircle2 } from "lucide-react";
import { getActiveIdentity, ActiveIdentity, RehabPlan } from "@/lib/supabase";
import { createPlan, getPlans } from "@/lib/api";
import { EXERCISE_LIST, EXERCISES } from "@/lib/exercises";
import { RequireAuth } from "@/components/RequireAuth";

function PlansPageInner() {
  const [identity, setIdentity] = useState<ActiveIdentity | null>(null);
  const [plans, setPlans] = useState<RehabPlan[]>([]);
  const [title, setTitle] = useState("Lower Limb Stability & ROM Block");
  const [focus, setFocus] = useState("ACL / Knee & Hip Control");
  const [selectedExIds, setSelectedExIds] = useState<string[]>(["squat", "knee_extension", "hip_abduction"]);
  const [creating, setCreating] = useState(false);

  const loadPlans = async (uid: string) => {
    try {
      const data = await getPlans(uid);
      setPlans(data);
    } catch {
      // handled cleanly
    }
  };

  useEffect(() => {
    getActiveIdentity().then((id) => {
      setIdentity(id);
      loadPlans(id.userId);
    });
  }, []);

  const toggleExercise = (id: string) => {
    setSelectedExIds((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity) return;
    setCreating(true);
    try {
      await createPlan({
        user_id: identity.userId,
        title: title.trim() || "Custom Rehab Plan",
        condition_focus: focus.trim() || "General Mobility",
        tasks: selectedExIds.map((exId) => ({
          exercise_id: exId,
          target_sets: 3,
          target_reps: 10,
          scheduled_day: "Today",
        })),
      });
      await loadPlans(identity.userId);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="border-b border-[var(--border-hairline)] pb-5">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          Physiotherapy session plans
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Build daily protocols from all 10 Core and Clinical Beta modules. Completed reps auto-sync from Live coach.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form onSubmit={handleCreate} className="lg:col-span-5 surface-card rounded-xl p-6 space-y-5 h-fit">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Build new exercise block
          </h2>

          <div className="space-y-1.5">
            <label htmlFor="plan-title" className="block text-xs font-semibold text-[var(--text-secondary)]">
              Protocol title
            </label>
            <input
              id="plan-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-h-[44px] rounded-lg elevated-card px-3.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="plan-focus" className="block text-xs font-semibold text-[var(--text-secondary)]">
              Clinical objective
            </label>
            <input
              id="plan-focus"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              className="w-full min-h-[44px] rounded-lg elevated-card px-3.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[var(--text-secondary)]">
              Select exercises ({selectedExIds.length} selected)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {EXERCISE_LIST.map((ex) => {
                const picked = selectedExIds.includes(ex.id);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => toggleExercise(ex.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-lg border text-left text-xs font-semibold transition-colors cursor-pointer ${
                      picked
                        ? "bg-[var(--accent-primary-dim)] border-[var(--accent-primary)] text-[var(--text-primary)]"
                        : "elevated-card text-[var(--text-secondary)] hover:text-white"
                    }`}
                  >
                    <div>{ex.name}</div>
                    <div className="font-telemetry text-[10px] text-[var(--text-muted)]">
                      {ex.tier === "beta" ? "Clinical beta" : "Core"} / {ex.kineticChain}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full min-h-[48px] rounded-lg bg-[var(--accent-primary)] hover:opacity-90 disabled:opacity-50 text-[oklch(0.14_0.02_165)] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{creating ? "Creating plan..." : "Save session plan"}</span>
          </button>
        </form>

        <div className="lg:col-span-7 space-y-5">
          {plans.map((plan) => (
            <div key={plan.id} className="surface-card rounded-xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">{plan.title}</h3>
                  <p className="text-xs text-[var(--text-muted)]">{plan.condition_focus}</p>
                </div>
                <span className="font-telemetry text-xs text-[var(--text-muted)]">
                  {plan.tasks.filter((t) => t.is_completed).length} / {plan.tasks.length} complete
                </span>
              </div>

              <div className="space-y-2.5">
                {plan.tasks.map((task) => {
                  const ex = EXERCISES[task.exercise_id];
                  return (
                    <div key={task.id} className="elevated-card rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[var(--text-primary)]">
                            {ex?.name || task.exercise_id}
                          </span>
                          {task.is_completed && <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)]" />}
                        </div>
                        <p className="font-telemetry text-xs text-[var(--text-muted)]">
                          {task.completed_reps} / {task.target_reps} reps | Target ROM {ex?.targetRom[0]}–{ex?.targetRom[1]}° | {ex?.kineticChain}
                        </p>
                      </div>

                      <Link
                        href={`/coach?exercise=${task.exercise_id}&task_id=${task.id}`}
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[var(--accent-primary)] text-[oklch(0.14_0.02_165)] font-bold text-xs shrink-0"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Launch</span>
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function PlansPage() {
  return (
    <RequireAuth featureName="Session plans">
      <PlansPageInner />
    </RequireAuth>
  );
}
