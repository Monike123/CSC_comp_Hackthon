import Link from "next/link";
import { EXERCISE_LIST } from "@/lib/exercises";

export default function LandingPage() {
  const coreModules = EXERCISE_LIST.filter((ex) => ex.tier === "core");
  const betaModules = EXERCISE_LIST.filter((ex) => ex.tier === "beta");

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-16">
      {/* Asymmetric Split Hero — Direct Clinical Clarity, Zero Eyebrow Pills */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-7 space-y-6">
          <h1 className="font-display text-4xl sm:text-5xl font-bold leading-[1.08] text-[var(--text-primary)]">
            Real-time joint goniometry and compensation detection from a phone or laptop camera
          </h1>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-2xl leading-relaxed">
            RehabCoach.AI tracks 17 anatomical landmarks across 10 physiotherapy protocols, flags knee valgus, torso lean, and Trendelenburg compensation as you move, and logs every completed repetition directly into structured SOAP analytics.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/auth"
              className="inline-flex items-center justify-center px-6 min-h-[48px] rounded-lg bg-[var(--accent-primary)] hover:opacity-90 text-[oklch(0.14_0.02_165)] font-bold text-sm transition-opacity"
            >
              Create patient account
            </Link>
            <Link
              href="/coach"
              className="inline-flex items-center justify-center px-6 min-h-[48px] rounded-lg surface-card hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold text-sm transition-colors"
            >
              Open live coach
            </Link>
          </div>
        </div>

        {/* Live Telemetry Spec Specimen — Real Module Capabilities Only */}
        <aside className="lg:col-span-5 surface-card rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-baseline justify-between border-b border-[var(--border-hairline)] pb-4">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Session telemetry snapshot
            </h2>
            <span className="font-telemetry text-xs text-[var(--accent-primary)]">
              10 active modules
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="elevated-card rounded-lg p-4">
              <p className="text-xs text-[var(--text-muted)]">Core modules</p>
              <p className="font-telemetry text-2xl font-bold text-[var(--text-primary)] mt-1">
                5
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Squat, curl, press, raise, lunge
              </p>
            </div>
            <div className="elevated-card rounded-lg p-4">
              <p className="text-xs text-[var(--text-muted)]">Clinical beta</p>
              <p className="font-telemetry text-2xl font-bold text-[var(--text-primary)] mt-1">
                5
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Knee ext, hip abd, calf, hinge, STS
              </p>
            </div>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between py-2 border-b border-[var(--border-hairline)]">
              <span className="text-[var(--text-secondary)]">Camera frame privacy</span>
              <span className="font-telemetry text-xs text-[var(--text-primary)]">Transient RAM only</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[var(--border-hairline)]">
              <span className="text-[var(--text-secondary)]">Repetition verification</span>
              <span className="font-telemetry text-xs text-[var(--text-primary)]">Phase hysteresis FSM</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-[var(--text-secondary)]">Clinical charting output</span>
              <span className="font-telemetry text-xs text-[var(--text-primary)]">Per-session SOAP summary</span>
            </div>
          </div>
        </aside>
      </section>

      {/* Complete 10-Module Clinical Matrix */}
      <section className="space-y-6 border-t border-[var(--border-hairline)] pt-12">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Exercise library mapped to AAOS &amp; APTA norms
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Every movement selects either Open Kinetic Chain (OKC) or Closed Kinetic Chain (CKC) joint tracking rules.
            </p>
          </div>
          <Link href="/dashboard" className="text-sm font-semibold text-[var(--accent-primary)] hover:underline">
            View session analytics
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="surface-card rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)] border-b border-[var(--border-hairline)] pb-3">
              Core verified modules (5)
            </h3>
            <ul className="divide-y divide-[var(--border-hairline)]">
              {coreModules.map((ex) => (
                <li key={ex.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{ex.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">{ex.targetBodyPart}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-telemetry text-xs font-bold text-[var(--accent-primary)]">
                      {ex.targetRom[0]}–{ex.targetRom[1]}°
                    </p>
                    <p className="font-telemetry text-[11px] text-[var(--text-muted)]">
                      {ex.kineticChain} / {ex.cardinalPlane}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="surface-card rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)] border-b border-[var(--border-hairline)] pb-3">
              Clinical beta modules (5)
            </h3>
            <ul className="divide-y divide-[var(--border-hairline)]">
              {betaModules.map((ex) => (
                <li key={ex.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{ex.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">{ex.targetBodyPart}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-telemetry text-xs font-bold text-[var(--accent-amber)]">
                      {ex.targetRom[0]}–{ex.targetRom[1]}°
                    </p>
                    <p className="font-telemetry text-[11px] text-[var(--text-muted)]">
                      {ex.kineticChain} / {ex.cardinalPlane}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
