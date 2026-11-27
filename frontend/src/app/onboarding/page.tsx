"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { saveOnboarding } from "@/lib/api";
import { getStoredPatient, saveStoredSession } from "@/lib/supabase";
import { RequireAuth } from "@/components/RequireAuth";

const CONDITIONS = [
  "Knee / ACL / TKA Rehab",
  "Shoulder / Rotator Cuff",
  "Lumbar / Core Stability",
  "Hip / Balance & Gait",
  "General Mobility",
];

const SIDES = ["Left", "Right", "Bilateral"];

const PRECAUTIONS = [
  "None",
  "THA Posterior (<90° hip flexion limit)",
  "ACLR Early Graft Protection (OKC 90–40°)",
  "Lumbar BLT (No Bending/Lifting/Twisting)",
];

function OnboardingPageInner() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [conditionFocus, setConditionFocus] = useState(CONDITIONS[0]);
  const [affectedSide, setAffectedSide] = useState("Bilateral");
  const [postOpPrecaution, setPostOpPrecaution] = useState("None");
  const [baselinePain, setBaselinePain] = useState(2);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const p = getStoredPatient();
    if (p) {
      if (p.condition_focus) setConditionFocus(p.condition_focus);
      if (p.affected_side) setAffectedSide(p.affected_side);
      if (p.post_op_precaution) setPostOpPrecaution(p.post_op_precaution);
      if (typeof p.baseline_pain === "number") setBaselinePain(p.baseline_pain);
    }
  }, []);

  const painZone =
    baselinePain <= 2
      ? { label: "Green zone (0–2): Cleared for controlled progression", color: "text-[var(--accent-primary)]" }
      : baselinePain <= 5
      ? { label: "Amber zone (3–5): Acceptable discomfort, monitor 24h post-session", color: "text-[var(--accent-amber)]" }
      : { label: "Red zone (6–10): Pause loading and consult clinician before heavy sets", color: "text-[var(--accent-crimson)]" };

  const handleFinish = async () => {
    const patient = getStoredPatient();
    if (!patient?.id) {
      router.push("/dashboard");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await saveOnboarding({
        user_id: patient.id,
        condition_focus: conditionFocus,
        affected_side: affectedSide,
        post_op_precaution: postOpPrecaution,
        baseline_pain: baselinePain,
      });
      const token = typeof window !== "undefined" ? localStorage.getItem("rehabcoach_token_v1") || "" : "";
      saveStoredSession(res.patient, token);
      router.push("/dashboard");
    } catch {
      setError("Could not save onboarding profile to backend. Check connection and retry.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 sm:py-14 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Clinical setup walkthrough
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Tailors your starter physiotherapy exercises and sets camera safety checks.
          </p>
        </div>
        <span className="font-telemetry text-xs font-bold text-[var(--accent-primary)] shrink-0">
          Step {step} of 3
        </span>
      </div>

      {/* Step progress bar */}
      <div className="grid grid-cols-3 gap-2">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className={`h-1.5 rounded-full transition-colors ${
              step >= n ? "bg-[var(--accent-primary)]" : "bg-[var(--bg-elevated)]"
            }`}
          />
        ))}
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-[oklch(0.65_0.21_20_/_0.14)] border border-[oklch(0.65_0.21_20_/_0.45)] p-3.5 text-xs text-[oklch(0.86_0.12_20)]">
          {error}
        </div>
      )}

      <div key={step} className="surface-card rounded-xl p-6 sm:p-8 space-y-6 animate-step-enter">
        {step === 1 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Primary rehabilitation focus
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CONDITIONS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setConditionFocus(c)}
                    className={`min-h-[48px] px-4 rounded-lg border text-left text-xs font-semibold transition-colors cursor-pointer ${
                      conditionFocus === c
                        ? "bg-[var(--accent-primary-dim)] border-[var(--accent-primary)] text-[var(--text-primary)]"
                        : "elevated-card text-[var(--text-secondary)] hover:text-white"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Affected side
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {SIDES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setAffectedSide(s)}
                    className={`min-h-[44px] rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      affectedSide === s
                        ? "bg-[var(--accent-primary-dim)] border-[var(--accent-primary)] text-[var(--text-primary)]"
                        : "elevated-card text-[var(--text-secondary)] hover:text-white"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Baseline resting pain (NPRS 0–10)
                </label>
                <span className="font-telemetry text-lg font-bold text-[var(--text-primary)]">
                  {baselinePain} / 10
                </span>
              </div>
              <div className="grid grid-cols-11 gap-1.5">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setBaselinePain(val)}
                    className={`min-h-[44px] rounded-md font-telemetry text-xs font-bold border transition-colors cursor-pointer ${
                      baselinePain === val
                        ? "bg-[var(--accent-primary)] text-[oklch(0.14_0.02_165)] border-[var(--accent-primary)]"
                        : "elevated-card text-[var(--text-secondary)] hover:text-white"
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
              <p className={`text-xs font-medium ${painZone.color}`}>{painZone.label}</p>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Post-operative or clinical precaution
              </label>
              <div className="space-y-2">
                {PRECAUTIONS.map((prec) => (
                  <button
                    key={prec}
                    type="button"
                    onClick={() => setPostOpPrecaution(prec)}
                    className={`w-full min-h-[44px] px-4 rounded-lg border text-left text-xs font-semibold transition-colors cursor-pointer ${
                      postOpPrecaution === prec
                        ? "bg-[var(--accent-primary-dim)] border-[var(--accent-primary)] text-[var(--text-primary)]"
                        : "elevated-card text-[var(--text-secondary)] hover:text-white"
                    }`}
                  >
                    {prec}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5 text-sm text-[var(--text-secondary)]">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Optimal phone &amp; laptop camera placement
            </h2>
            <ul className="space-y-3">
              <li className="elevated-card rounded-lg p-4">
                <p className="font-semibold text-[var(--text-primary)] text-xs">
                  1. Set camera 2 meters away at hip height
                </p>
                <p className="text-xs mt-1">
                  Ensure full shoulders, hips, knees, and ankles fit inside the viewport before pressing Start session.
                </p>
              </li>
              <li className="elevated-card rounded-lg p-4">
                <p className="font-semibold text-[var(--text-primary)] text-xs">
                  2. Stand at a 30–45 degree half-profile angle
                </p>
                <p className="text-xs mt-1">
                  Half-profile positioning lets monocular pose track both knee/elbow flexion depth and frontal asymmetry simultaneously.
                </p>
              </li>
              <li className="elevated-card rounded-lg p-4">
                <p className="font-semibold text-[var(--text-primary)] text-xs">
                  3. Keep stable balance support nearby
                </p>
                <p className="text-xs mt-1">
                  Place a sturdy chair beside you for Standing Hip Abduction, Calf Raise, and Sit-to-Stand Transfer modules.
                </p>
              </li>
            </ul>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--border-hairline)]">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="min-h-[44px] px-5 rounded-lg elevated-card text-xs font-semibold text-[var(--text-secondary)] hover:text-white cursor-pointer"
            >
              Previous
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              className="min-h-[44px] px-6 rounded-lg bg-[var(--accent-primary)] hover:opacity-90 text-[oklch(0.14_0.02_165)] font-bold text-xs cursor-pointer"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              disabled={saving}
              className="min-h-[48px] px-6 rounded-lg bg-[var(--accent-primary)] hover:opacity-90 disabled:opacity-50 text-[oklch(0.14_0.02_165)] font-bold text-xs cursor-pointer"
            >
              {saving ? "Generating protocol..." : "Finish & open dashboard"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <RequireAuth featureName="Clinical setup walkthrough">
      <OnboardingPageInner />
    </RequireAuth>
  );
}
