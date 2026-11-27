import Link from "next/link";

export default function ConsentPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="border-b border-[var(--border-hairline)] pb-4 flex items-baseline justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Tele-rehab informed consent
        </h1>
        <Link href="/auth" className="text-sm font-semibold text-[var(--accent-primary)] hover:underline">
          Back to account signup
        </Link>
      </div>

      <div className="surface-card rounded-xl p-6 space-y-5 text-sm text-[var(--text-secondary)] leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Voluntary participation &amp; adult attestation (18+)
          </h2>
          <p>
            By creating an account, you attest that you are at least 18 years of age and voluntarily consent to real-time optical pose estimation via your device camera for movement form guidance and repetition logging.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Known accuracy limits of 2D monocular vision
          </h2>
          <p>
            Single-camera 2D pose estimation carries natural measurement variance (typically 5–15°) compared against clinical goniometry or 3D infrared motion capture, especially under occlusion, loose clothing, or oblique lighting. Follow pain-free clinical sensations first and use visual angles as supplementary biofeedback.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Consent version &amp; audit trail
          </h2>
          <p>
            Every signup records explicit boolean and UTC timestamp proof (<code className="font-telemetry text-[var(--text-primary)]">consent_version: v1.0</code>, <code className="font-telemetry text-[var(--text-primary)]">is_18_plus: true</code>) before enabling account access.
          </p>
        </section>
      </div>
    </div>
  );
}
