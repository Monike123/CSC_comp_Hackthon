import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="border-b border-[var(--border-hairline)] pb-4 flex items-baseline justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Terms &amp; conditions
        </h1>
        <Link href="/auth" className="text-sm font-semibold text-[var(--accent-primary)] hover:underline">
          Back to account signup
        </Link>
      </div>

      <div className="surface-card rounded-xl p-6 space-y-5 text-sm text-[var(--text-secondary)] leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            1. Non-diagnostic decision support scope
          </h2>
          <p>
            RehabCoach.AI is a biomechanical posture and range-of-motion feedback tool intended to support prescribed home physiotherapy routines. It does not diagnose disease, prescribe medication, or replace in-person evaluation by a licensed physiotherapist or physician.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            2. Mandatory red-flag stop criteria
          </h2>
          <p>
            Discontinue exercise immediately and seek urgent medical evaluation if you experience chest pain, dizziness, sudden shortness of breath, radiating numbness or progressive weakness, sudden joint locking, or acute pain exceeding 5/10 on the Numeric Pain Rating Scale (Silbernagel red zone).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            3. Safe environment &amp; post-operative precautions
          </h2>
          <p>
            Users are responsible for exercising on a non-slip surface with stable support nearby (chair or wall) and strictly observing surgeon or therapist weight-bearing and range-of-motion limits (such as Total Hip Arthroplasty flexion &lt;90° or Lumbar BLT precautions).
          </p>
        </section>
      </div>
    </div>
  );
}
