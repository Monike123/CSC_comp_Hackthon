"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertCircle, LogOut } from "lucide-react";
import {
  ActiveIdentity,
  CoachPreferences,
  clearStoredSession,
  getActiveIdentity,
  getCoachPreferences,
  saveCoachPreferences,
  saveStoredSession,
} from "@/lib/supabase";
import { updateProfileSettings } from "@/lib/api";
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

function SettingsPageInner() {
  const router = useRouter();
  const [identity, setIdentity] = useState<ActiveIdentity | null>(null);
  const [fullName, setFullName] = useState("");
  const [conditionFocus, setConditionFocus] = useState(CONDITIONS[0]);
  const [affectedSide, setAffectedSide] = useState("Bilateral");
  const [postOpPrecaution, setPostOpPrecaution] = useState("None");
  const [baselinePain, setBaselinePain] = useState(2);

  const [prefs, setPrefs] = useState<CoachPreferences>({
    voiceEnabled: false,
    cameraFacing: "user",
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    getActiveIdentity().then((id) => {
      setIdentity(id);
      if (id.profile) {
        setFullName(id.profile.full_name || "");
        setConditionFocus(id.profile.condition_focus || CONDITIONS[0]);
        setAffectedSide(id.profile.affected_side || "Bilateral");
        setPostOpPrecaution(id.profile.post_op_precaution || "None");
        if (typeof id.profile.baseline_pain === "number") {
          setBaselinePain(id.profile.baseline_pain);
        }
      }
    });
    setPrefs(getCoachPreferences());
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);

    if (!identity || identity.isDemo || !identity.profile) {
      if (typeof window !== "undefined" && fullName.trim()) {
        localStorage.setItem("rehab_demo_name", fullName.trim());
      }
      setStatusMessage("Guest preferences updated locally.");
      return;
    }

    setSavingProfile(true);
    try {
      const res = await updateProfileSettings(identity.userId, {
        full_name: fullName.trim() || identity.profile.full_name,
        condition_focus: conditionFocus,
        affected_side: affectedSide,
        post_op_precaution: postOpPrecaution,
        baseline_pain: baselinePain,
      });
      const token =
        typeof window !== "undefined" ? localStorage.getItem("rehabcoach_token_v1") || "" : "";
      saveStoredSession(res.patient, token);
      setIdentity({
        userId: res.patient.id,
        label: res.patient.full_name || res.patient.email,
        isDemo: false,
        profile: res.patient,
      });
      setStatusMessage("Clinical profile and rehabilitation settings saved.");
    } catch {
      setErrorMessage("Could not save profile to backend. Check connection and try again.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePrefs = (next: CoachPreferences) => {
    setPrefs(next);
    saveCoachPreferences(next);
    setStatusMessage("Camera and audio preferences updated.");
  };

  const handleSignOut = () => {
    clearStoredSession();
    router.push("/auth");
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Patient &amp; coach settings
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Update clinical targets, pain baseline, mobile camera orientation, and voice guidance.
          </p>
        </div>

        <Link
          href="/onboarding"
          className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg surface-card hover:bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-primary)] shrink-0"
        >
          Re-run setup walkthrough
        </Link>
      </div>

      {statusMessage && (
        <div role="status" className="rounded-lg bg-[var(--accent-primary-dim)] border border-[oklch(0.74_0.16_165_/_0.45)] p-3.5 flex items-center gap-2.5 text-xs text-[var(--text-primary)]">
          <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div role="alert" className="rounded-lg bg-[oklch(0.65_0.21_20_/_0.14)] border border-[oklch(0.65_0.21_20_/_0.45)] p-3.5 flex items-center gap-2.5 text-xs text-[oklch(0.86_0.12_20)]">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 1. Clinical Profile & Pain Baseline */}
      <form onSubmit={handleSaveProfile} className="surface-card rounded-xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            Clinical profile &amp; precautions
          </h2>
          <span className="font-telemetry text-xs text-[var(--text-muted)]">
            {identity?.profile?.email || "Guest mode (sign in to sync across devices)"}
          </span>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="settings-fullname" className="block text-xs font-semibold text-[var(--text-secondary)]">
            Display name
          </label>
          <input
            id="settings-fullname"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={identity?.label || "Patient name"}
            className="w-full min-h-[44px] rounded-lg elevated-card px-3.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
          />
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-semibold text-[var(--text-secondary)]">
            Primary rehabilitation focus
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {CONDITIONS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setConditionFocus(c)}
                className={`min-h-[44px] px-4 rounded-lg border text-left text-xs font-semibold transition-colors cursor-pointer ${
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
          <span className="block text-xs font-semibold text-[var(--text-secondary)]">
            Affected side
          </span>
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

        <div className="space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              Current baseline pain (NPRS 0–10)
            </span>
            <span className="font-telemetry text-base font-bold text-[var(--text-primary)]">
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
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-semibold text-[var(--text-secondary)]">
            Post-operative precaution
          </span>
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

        <button
          type="submit"
          disabled={savingProfile}
          className="min-h-[48px] px-6 rounded-lg bg-[var(--accent-primary)] hover:opacity-90 disabled:opacity-50 text-[oklch(0.14_0.02_165)] font-bold text-xs cursor-pointer"
        >
          {savingProfile ? "Saving changes..." : "Save profile changes"}
        </button>
      </form>

      {/* 2. Live Coach Camera & Audio Preferences */}
      <section className="surface-card rounded-xl p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)] border-b border-[var(--border-hairline)] pb-3">
          Live coach hardware &amp; audio defaults
        </h2>

        <div className="space-y-2">
          <span className="block text-xs font-semibold text-[var(--text-secondary)]">
            Mobile camera lens default
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleUpdatePrefs({ ...prefs, cameraFacing: "user" })}
              className={`min-h-[48px] px-4 rounded-lg border text-left text-xs font-semibold cursor-pointer ${
                prefs.cameraFacing === "user"
                  ? "bg-[var(--accent-primary-dim)] border-[var(--accent-primary)] text-[var(--text-primary)]"
                  : "elevated-card text-[var(--text-secondary)] hover:text-white"
              }`}
            >
              Front camera (selfie mirror view)
            </button>
            <button
              type="button"
              onClick={() => handleUpdatePrefs({ ...prefs, cameraFacing: "environment" })}
              className={`min-h-[48px] px-4 rounded-lg border text-left text-xs font-semibold cursor-pointer ${
                prefs.cameraFacing === "environment"
                  ? "bg-[var(--accent-primary-dim)] border-[var(--accent-primary)] text-[var(--text-primary)]"
                  : "elevated-card text-[var(--text-secondary)] hover:text-white"
              }`}
            >
              Rear camera (for tripod or partner filming)
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 elevated-card rounded-lg p-4">
          <div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Default spoken posture cues (Web Speech)
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Speak form corrections and rep completions aloud when starting Live coach.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleUpdatePrefs({ ...prefs, voiceEnabled: !prefs.voiceEnabled })}
            className={`min-h-[44px] px-4 rounded-lg text-xs font-bold border shrink-0 cursor-pointer ${
              prefs.voiceEnabled
                ? "bg-[var(--accent-primary)] text-[oklch(0.14_0.02_165)] border-[var(--accent-primary)]"
                : "surface-card text-[var(--text-secondary)]"
            }`}
          >
            {prefs.voiceEnabled ? "Enabled" : "Muted"}
          </button>
        </div>
      </section>

      {/* 3. Account & Legal Status */}
      <section className="surface-card rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)] border-b border-[var(--border-hairline)] pb-3">
          Consent record &amp; session control
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="elevated-card rounded-lg p-3.5">
            <p className="text-[var(--text-muted)]">Age verification</p>
            <p className="font-telemetry font-bold text-[var(--text-primary)] mt-1">
              {identity?.profile?.is_18_plus ? "18+ verified" : "Guest mode"}
            </p>
          </div>
          <div className="elevated-card rounded-lg p-3.5">
            <p className="text-[var(--text-muted)]">Legal consent version</p>
            <p className="font-telemetry font-bold text-[var(--text-primary)] mt-1">
              {identity?.profile?.consent_version || "Not signed"}
            </p>
          </div>
          <div className="elevated-card rounded-lg p-3.5">
            <p className="text-[var(--text-muted)]">Policy links</p>
            <div className="flex flex-wrap gap-3 mt-1 text-[var(--accent-primary)]">
              <Link href="/legal/privacy" className="underline">Privacy</Link>
              <Link href="/legal/terms" className="underline">Terms</Link>
              <Link href="/legal/consent" className="underline">Consent</Link>
            </div>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          {identity && identity.userId !== "anonymous-user" ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-lg bg-[oklch(0.65_0.21_20_/_0.14)] border border-[oklch(0.65_0.21_20_/_0.45)] text-[oklch(0.86_0.12_20)] text-xs font-bold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out of account</span>
            </button>
          ) : (
            <Link
              href="/auth"
              className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[var(--accent-primary)] text-[oklch(0.14_0.02_165)] text-xs font-bold"
            >
              Sign in or create account
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <RequireAuth featureName="Patient & coach settings">
      <SettingsPageInner />
    </RequireAuth>
  );
}
