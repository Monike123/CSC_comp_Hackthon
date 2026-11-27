import Link from "next/link";
import { Activity, ShieldCheck, Zap, ArrowRight, Eye, CheckCircle, BarChart3 } from "lucide-react";

export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center">
      {/* Hero Section */}
      <section className="relative w-full overflow-hidden py-20 lg:py-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center flex flex-col items-center">
        {/* Subtle background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-gradient-to-tr from-indigo-600/20 via-emerald-500/10 to-transparent blur-3xl -z-10 rounded-full" />

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold mb-6">
          <Zap className="w-3.5 h-3.5 text-indigo-400" />
          <span>Real-Time Biomechanics Feedback • Zero Wearables Required</span>
        </div>

        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white max-w-4xl leading-tight sm:leading-none">
          Your Personal AI <br />
          <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-indigo-400 bg-clip-text text-transparent">
            Physiotherapy Coach
          </span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-slate-400 max-w-2xl leading-relaxed">
          Clinically validated computer vision tracking that scores Range of Motion (ROM), counts repetitions with
          hysteresis precision, and guides every movement with instant corrective cues.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row items-center gap-4">
          <Link
            href="/coach"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-base shadow-xl shadow-emerald-500/20 transition-all hover:scale-105"
          >
            <Activity className="w-5 h-5" /> Start Live Session
            <ArrowRight className="w-4 h-4 ml-1" />
          </Link>

          <Link
            href="/progress"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 font-semibold text-base transition-colors"
          >
            <BarChart3 className="w-4 h-4 text-slate-400" /> View Past Sessions
          </Link>
        </div>

        {/* Feature Grid */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6 w-full text-left">
          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4">
              <Eye className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">17-Keypoint YOLO Pose</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Detects joint coordinates at 5 FPS in-browser with confidence gating (&gt;0.5) to prevent noisy occlusions.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4">
              <CheckCircle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Clinical ROM Scoring</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Calculates 3-point dot-product angles with deterministic 2 pts/degree penalty scoring and peak-valley rep detection.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Knowledge of Performance</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Provides actionable verbal cues and audio-visual form alerts (FORM ALERT: &lt;50) prioritized by worst joint angle.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
