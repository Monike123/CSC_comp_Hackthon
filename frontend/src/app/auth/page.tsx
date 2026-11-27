"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, AlertCircle, Lock, Mail, User as UserIcon } from "lucide-react";
import { loginPatient, signupPatient } from "@/lib/api";
import { saveStoredSession } from "@/lib/supabase";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [is18Plus, setIs18Plus] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const triggerError = (msg: string) => {
    setError(msg);
    setShakeKey((k) => k + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      triggerError("Please enter your email address and password.");
      return;
    }

    if (mode === "signup") {
      if (fullName.trim().length < 2) {
        triggerError("Please enter your full name (minimum 2 characters).");
        return;
      }
      if (password.length < 6) {
        triggerError("Password must be at least 6 characters long.");
        return;
      }
      if (!is18Plus) {
        triggerError("You must confirm that you are 18 years of age or older.");
        return;
      }
      if (!consentAccepted) {
        triggerError("Please accept the Privacy Policy, Terms & Conditions, and Tele-Rehab Consent.");
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === "signup") {
        const res = await signupPatient({
          email: email.trim(),
          password,
          full_name: fullName.trim(),
          is_18_plus: true,
          consent_accepted: true,
        });
        saveStoredSession(res.patient, res.token);
        router.push("/onboarding");
      } else {
        const res = await loginPatient({
          email: email.trim(),
          password,
        });
        saveStoredSession(res.patient, res.token);
        router.push(res.patient.onboarding_completed ? "/dashboard" : "/onboarding");
      }
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      triggerError(typeof detail === "string" ? detail : "Unable to connect to authentication server.");
    } finally {
      setLoading(false);
    }
  };

  const handleGuestDemo = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem("rehab_demo_name", "Guest Evaluation");
    }
    router.push("/dashboard");
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-10 sm:py-14">
      <div
        key={shakeKey}
        className={`surface-card rounded-xl p-6 sm:p-8 space-y-6 ${error ? "animate-shake" : ""}`}
      >
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            {mode === "signup" ? "Create patient account" : "Sign in to your account"}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Instant verified onboarding with no email confirmation wait.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-lg elevated-card">
          <button
            type="button"
            onClick={() => { setMode("signup"); setError(null); }}
            className={`min-h-[44px] rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              mode === "signup"
                ? "bg-[var(--accent-primary)] text-[oklch(0.14_0.02_165)]"
                : "text-[var(--text-secondary)] hover:text-white"
            }`}
          >
            Create account
          </button>
          <button
            type="button"
            onClick={() => { setMode("login"); setError(null); }}
            className={`min-h-[44px] rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              mode === "login"
                ? "bg-[var(--accent-primary)] text-[oklch(0.14_0.02_165)]"
                : "text-[var(--text-secondary)] hover:text-white"
            }`}
          >
            Sign in
          </button>
        </div>

        {error && (
          <div role="alert" className="rounded-lg bg-[oklch(0.65_0.21_20_/_0.14)] border border-[oklch(0.65_0.21_20_/_0.45)] p-3.5 flex items-start gap-2.5 text-xs text-[oklch(0.86_0.12_20)]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div className="space-y-1.5">
              <label htmlFor="auth-fullname" className="block text-xs font-semibold text-[var(--text-secondary)]">
                Full name
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3.5" />
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full min-h-[44px] rounded-lg elevated-card pl-10 pr-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-xs font-semibold text-[var(--text-secondary)]">
              Email address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3.5" />
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="patient@example.com"
                className="w-full min-h-[44px] rounded-lg elevated-card pl-10 pr-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="block text-xs font-semibold text-[var(--text-secondary)]">
              Password (minimum 6 characters)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3.5" />
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full min-h-[44px] rounded-lg elevated-card pl-10 pr-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
              />
            </div>
          </div>

          {mode === "signup" && (
            <div className="space-y-3 pt-2 border-t border-[var(--border-hairline)]">
              <label className="flex items-start gap-3 cursor-pointer py-1">
                <input
                  type="checkbox"
                  checked={is18Plus}
                  onChange={(e) => setIs18Plus(e.target.checked)}
                  className="mt-0.5 w-5 h-5 rounded accent-[var(--accent-primary)] shrink-0"
                />
                <span className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  I confirm that I am <strong className="text-[var(--text-primary)]">18 years of age or older</strong>.
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer py-1">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-0.5 w-5 h-5 rounded accent-[var(--accent-primary)] shrink-0"
                />
                <span className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  I accept the{" "}
                  <Link href="/legal/privacy" className="text-[var(--accent-primary)] underline">
                    Privacy policy
                  </Link>
                  ,{" "}
                  <Link href="/legal/terms" className="text-[var(--accent-primary)] underline">
                    Terms &amp; conditions
                  </Link>
                  , and{" "}
                  <Link href="/legal/consent" className="text-[var(--accent-primary)] underline">
                    Tele-rehab informed consent
                  </Link>
                  .
                </span>
              </label>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] rounded-lg bg-[var(--accent-primary)] hover:opacity-90 disabled:opacity-50 text-[oklch(0.14_0.02_165)] font-bold text-sm transition-opacity cursor-pointer"
          >
            {loading
              ? "Saving account..."
              : mode === "signup"
              ? "Create account & start walkthrough"
              : "Sign in"}
          </button>
        </form>

        <div className="border-t border-[var(--border-hairline)] pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <ShieldCheck className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            <span>PBKDF2-SHA256 secured, zero raw image storage</span>
          </div>
          <button
            type="button"
            onClick={handleGuestDemo}
            className="text-xs font-semibold text-[var(--text-secondary)] hover:text-white underline text-left sm:text-right min-h-[36px] cursor-pointer"
          >
            Continue in guest demo
          </button>
        </div>
      </div>
    </div>
  );
}
