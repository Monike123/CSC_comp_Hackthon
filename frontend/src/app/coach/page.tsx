"use client";

import React, { Suspense, useState, useRef, useCallback, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Webcam } from "@/components/Webcam";
import { SkeletonOverlay } from "@/components/SkeletonOverlay";
import { FeedbackPanel } from "@/components/FeedbackPanel";
import { ExerciseSelector } from "@/components/ExerciseSelector";
import { SessionControls } from "@/components/SessionControls";
import { RequireAuth } from "@/components/RequireAuth";
import { EXERCISES } from "@/lib/exercises";
import { analyzeFrame } from "@/lib/api";
import { getActiveIdentity, getCoachPreferences, saveCoachPreferences } from "@/lib/supabase";
import { AlertCircle, Wifi, WifiOff } from "lucide-react";

const BACKEND_URL = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000").replace(/\/$/, "");

function CoachPageInner() {
  const searchParams = useSearchParams();
  const exerciseParam = searchParams.get("exercise");
  const taskIdParam = searchParams.get("task_id");

  const initialExercise = exerciseParam && EXERCISES[exerciseParam] ? exerciseParam : "squat";
  const [selectedExercise, setSelectedExercise] = useState<string>(initialExercise);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [taskId, setTaskId] = useState<string | null>(taskIdParam);

  const [keypoints, setKeypoints] = useState<any[]>([]);
  const [imageShape, setImageShape] = useState<[number, number]>([480, 640]);
  const [currentScore, setCurrentScore] = useState<number>(0);
  const [primaryAngle, setPrimaryAngle] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string>("Stand back so your full body is visible in the frame.");
  const [feedbackSeverity, setFeedbackSeverity] = useState<"good" | "warning" | "critical">("warning");
  const [repCount, setRepCount] = useState<number>(0);
  const [recentRepScores, setRecentRepScores] = useState<number[]>([]);
  const [backendOnline, setBackendOnline] = useState<boolean>(true);
  const [phase, setPhase] = useState<string | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(false);
  const [cameraFacing, setCameraFacing] = useState<"user" | "environment">("user");
  const [framesAnalyzed, setFramesAnalyzed] = useState<number>(0);
  const [lastLatencyMs, setLastLatencyMs] = useState<number | null>(null);
  const [detectedPose, setDetectedPose] = useState<boolean>(false);
  const [inferenceError, setInferenceError] = useState<string | null>(null);

  const inFlightRef = useRef<boolean>(false);
  const repStateRef = useRef<any>(null);
  const lastSpokenRef = useRef<string>("");

  const currentExerciseConfig = EXERCISES[selectedExercise] || EXERCISES.squat;

  useEffect(() => {
    if (exerciseParam && EXERCISES[exerciseParam]) {
      setSelectedExercise(exerciseParam);
    }
  }, [exerciseParam]);

  useEffect(() => {
    setTaskId(taskIdParam);
  }, [taskIdParam]);

  useEffect(() => {
    const prefs = getCoachPreferences();
    setVoiceEnabled(prefs.voiceEnabled);
    setCameraFacing(prefs.cameraFacing);
  }, []);

  const handleToggleCamera = () => {
    setCameraFacing((prev) => {
      const next = prev === "user" ? "environment" : "user";
      const prefs = getCoachPreferences();
      saveCoachPreferences({ ...prefs, cameraFacing: next });
      return next;
    });
  };

  useEffect(() => {
    if (!voiceEnabled || !isStreaming || !feedback) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (feedback === lastSpokenRef.current) return;
    // Avoid spamming: only speak warnings/critical or rep completion cues
    const shouldSpeak = feedbackSeverity !== "good" || /rep|completed|great|excellent/i.test(feedback);
    if (!shouldSpeak) return;
    lastSpokenRef.current = feedback;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(feedback);
    utter.rate = 1;
    utter.pitch = 1;
    utter.volume = 0.9;
    window.speechSynthesis.speak(utter);
  }, [feedback, feedbackSeverity, voiceEnabled, isStreaming]);

  const createSessionDirect = async (exerciseName: string) => {
    const identity = await getActiveIdentity();
    const payload: any = { exercise_name: exerciseName, user_id: identity.userId };
    if (taskId) payload.plan_task_id = taskId;
    const res = await fetch(`${BACKEND_URL}/api/v1/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`Create session failed: ${res.status}`);
    const data = await res.json();
    return data.session_id as string;
  };

  const endSessionDirect = async (id: string) => {
    try {
      await fetch(`${BACKEND_URL}/api/v1/sessions/${id}/end`, { method: "POST" });
    } catch (e) {
      console.warn("End session failed:", e);
    }
  };

  const handleStartSession = async () => {
    try {
      const newSessionId = await createSessionDirect(selectedExercise);
      setSessionId(newSessionId);
    } catch (e) {
      console.warn("Using offline fallback session UUID:", e);
      setSessionId(`offline-${Date.now()}`);
    }
    setRepCount(0);
    setRecentRepScores([]);
    repStateRef.current = null;
    setPhase(null);
    setFramesAnalyzed(0);
    setLastLatencyMs(null);
    setDetectedPose(false);
    setInferenceError(null);
    lastSpokenRef.current = "";
    setIsStreaming(true);
  };

  const handleStopSession = async () => {
    setIsStreaming(false);
    if (sessionId && !sessionId.startsWith("offline-")) {
      await endSessionDirect(sessionId);
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  const handleFrame = useCallback(
    async (base64Image: string) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;

      try {
        const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
        const result: any = await analyzeFrame({
          image: base64Image,
          exercise_type: selectedExercise,
          session_id: sessionId || undefined,
          plan_task_id: taskId || undefined,
          rep_counter_state: repStateRef.current,
        });
        const dt = Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - t0);

        setBackendOnline(true);
        setInferenceError(null);
        setFramesAnalyzed((c) => c + 1);
        setLastLatencyMs(dt);
        setDetectedPose(Boolean(result.detected));
        setKeypoints(result.keypoints || []);
        setImageShape(result.image_shape || [480, 640]);
        setCurrentScore(result.score ?? 0);
        setPrimaryAngle(result.primary_angle ?? null);
        setFeedback(result.feedback || "No feedback");
        setFeedbackSeverity(result.feedback_severity || "warning");
        setRepCount(result.rep_count ?? 0);
        setPhase(result.phase || result?.rep_counter_state?.phase || result?.rep_counter_state?.state || null);

        repStateRef.current = result.rep_counter_state;

        if (result.rep_completed && result.rep_score !== null && result.rep_score !== undefined) {
          setRecentRepScores((prev) => [...prev, result.rep_score]);
        }
      } catch (err: any) {
        console.warn("Inference error:", err);
        const status = err?.response?.status;
        setInferenceError(status ? `HTTP ${status}` : err?.message || "Connection error");
        setBackendOnline(false);
      } finally {
        inFlightRef.current = false;
      }
    },
    [selectedExercise, sessionId, taskId]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-white">Live Coaching Session</h1>
            <p className="text-xs text-slate-400">Select exercise, position yourself, and start coaching</p>
          </div>
          <div className="flex items-center gap-2">
            {backendOnline ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                <Wifi className="w-3.5 h-3.5" /> AI Engine Online
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold">
                <WifiOff className="w-3.5 h-3.5" /> Backend Reconnecting
              </span>
            )}
          </div>
        </div>

        <ExerciseSelector
          selectedExercise={selectedExercise}
          onSelect={(id) => {
            setSelectedExercise(id);
            setRepCount(0);
            setRecentRepScores([]);
            repStateRef.current = null;
            setPhase(null);
          }}
          disabled={isStreaming}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-[var(--border-hairline)]">
            <Webcam
              onFrame={handleFrame}
              isStreaming={isStreaming}
              facingMode={cameraFacing}
              onToggleFacing={handleToggleCamera}
            />
            <SkeletonOverlay
              keypoints={keypoints}
              imageShape={imageShape}
              score={currentScore}
              primaryAngle={primaryAngle}
              exerciseType={selectedExercise}
              mirrored={cameraFacing === "user"}
            />
          </div>

          {/* Live AI / ML Pipeline Telemetry Indicator */}
          <div className="surface-card rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  inferenceError
                    ? "bg-[var(--accent-crimson)]"
                    : !isStreaming
                    ? "bg-slate-500"
                    : detectedPose
                    ? "bg-[var(--accent-primary)] animate-pulse"
                    : "bg-[var(--accent-amber)] animate-pulse"
                }`}
              />
              <span className="font-medium text-[var(--text-primary)] truncate">
                {inferenceError
                  ? `AI inference error (${inferenceError}) — backend restarting or busy`
                  : !isStreaming
                  ? "Camera preview only — press Start Session below to start AI pose analysis"
                  : detectedPose
                  ? `AI tracking active (${keypoints.filter((k) => k.visible).length}/17 joints visible)`
                  : framesAnalyzed === 0
                  ? "Sending first frame to YOLOv8n-pose..."
                  : "AI scanning — no full body detected yet (step back ~2m)"}
              </span>
            </div>
            <div className="font-telemetry text-[11px] text-[var(--text-muted)] shrink-0">
              {isStreaming && lastLatencyMs !== null
                ? `Frame #${framesAnalyzed} | ${lastLatencyMs} ms`
                : "YOLOv8n-pose"}
            </div>
          </div>

          <SessionControls
            isStreaming={isStreaming}
            onStartSession={handleStartSession}
            onStopSession={handleStopSession}
            exerciseName={currentExerciseConfig.name}
            phase={phase}
            voiceEnabled={voiceEnabled}
            onToggleVoice={() => setVoiceEnabled((v) => !v)}
          />
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <FeedbackPanel
            score={currentScore}
            repCount={repCount}
            feedback={feedback}
            severity={feedbackSeverity}
            primaryAngle={primaryAngle}
            targetAngleName={currentExerciseConfig.targetAngleName}
            recentRepScores={recentRepScores}
            phase={phase}
          />

          <div className="bg-slate-900/80 rounded-2xl p-5 border border-slate-800">
            <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-indigo-400" />
              Clinical Execution Guide
            </h3>
            <ul className="space-y-2">
              {currentExerciseConfig.instructions.map((step, idx) => (
                <li key={idx} className="text-xs text-slate-300 flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-slate-800 text-indigo-300 flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CoachPage() {
  return (
    <RequireAuth featureName="Live pose coaching">
      <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-10 text-slate-400">Loading coach...</div>}>
        <CoachPageInner />
      </Suspense>
    </RequireAuth>
  );
}