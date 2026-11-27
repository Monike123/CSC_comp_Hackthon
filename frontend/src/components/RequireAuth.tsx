"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock } from "lucide-react";
import { getStoredPatient, PatientProfile } from "@/lib/supabase";

interface RequireAuthProps {
  children: React.ReactNode;
  featureName?: string;
}

export const RequireAuth: React.FC<RequireAuthProps> = ({
  children,
  featureName = "this physiotherapy workspace",
}) => {
  const pathname = usePathname();
  const [checked, setChecked] = useState(false);
  const [patient, setPatient] = useState<PatientProfile | null>(null);

  useEffect(() => {
    setPatient(getStoredPatient());
    setChecked(true);
  }, [pathname]);

  if (!checked) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center text-sm text-[var(--text-muted)]">
        Checking patient session...
      </div>
    );
  }

  if (!patient?.id) {
    const authHref = `/auth?next=${encodeURIComponent(pathname || "/dashboard")}`;
    return (
      <div className="max-w-lg mx-auto px-4 py-12 sm:py-16">
        <div className="surface-card rounded-xl p-6 sm:p-8 space-y-5 text-center">
          <div className="w-12 h-12 rounded-xl bg-[var(--accent-primary-dim)] border border-[oklch(0.74_0.16_165_/_0.35)] flex items-center justify-center text-[var(--accent-primary)] mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Patient sign in required
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Sign in or create a verified adult (18+) account to access {featureName} and persist your repetitions, ROM history, and preferences.
            </p>
          </div>
          <div className="pt-2">
            <Link
              href={authHref}
              className="inline-flex items-center justify-center w-full min-h-[48px] px-6 rounded-lg bg-[var(--accent-primary)] hover:opacity-90 text-[oklch(0.14_0.02_165)] font-bold text-sm transition-opacity"
            >
              Sign in or create account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
