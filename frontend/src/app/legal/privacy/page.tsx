import Link from "next/link";

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="border-b border-[var(--border-hairline)] pb-4 flex items-baseline justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Privacy policy
        </h1>
        <Link href="/auth" className="text-sm font-semibold text-[var(--accent-primary)] hover:underline">
          Back to account signup
        </Link>
      </div>

      <div className="surface-card rounded-xl p-6 space-y-5 text-sm text-[var(--text-secondary)] leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            1. Transient camera frame processing
          </h2>
          <p>
            Camera frames sent during live exercise sessions are decoded solely in volatile server memory (RAM) to extract 17 skeletal coordinates and joint angles. Raw images and video streams are never written to disk, object storage, or external video servers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            2. Stored telemetry &amp; clinical profile records
          </h2>
          <p>
            We store only your account credentials (PBKDF2-SHA256 salted password hash), age confirmation (18+), timestamped legal consent flags, baseline pain &amp; condition focus from onboarding, and numerical exercise telemetry (rep count, ROM min/max angles, quality score, compensation flags) inside the dedicated <code className="font-telemetry text-[var(--text-primary)]">rehabcoach</code> database schema.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            3. Adult eligibility (18+) &amp; data control
          </h2>
          <p>
            Accounts are strictly restricted to adults aged 18 years or older. You may stop camera capture at any moment, switch to demo mode without webcam hardware, or sign out to clear local session tokens immediately.
          </p>
        </section>
      </div>
    </div>
  );
}
