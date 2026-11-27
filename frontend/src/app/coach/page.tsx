"use client";

import React, { useState, useRef, useCallback } from "react";
import { Webcam } from "@/components/Webcam";
import { SkeletonOverlay } from "@/components/SkeletonOverlay";
import { FeedbackPanel } from "@/components/FeedbackPanel";
import { ExerciseSelector } from "@/components/ExerciseSelector";
import { SessionControls } from "@/components/SessionControls";
import { EXERCISES } from "@/lib/exercises";
import { analyzeFrame, createSession } from "@/lib/api";
import { AlertCircle, Wifi, WifiOff } from "lucide-react";

export default function CoachPage() {
  const [selectedExercise, setSelectedExercise] = useState<string>("squat");
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [sessionId, setSessionId] = useState<string | null>(null);

  // Analysis State
  const [keypoints, setKeypoints] = useState<any[]>([]);
  const [imageShape, setImageShape] = useState<[number, number]>([480, 640]);
  const [currentScore, setCurrentScore] = useState<number>(0);
  const [primaryAngle, setPrimaryAngle] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string>("Stand back so your full body is visible in the frame.");
  const [feedbackSeverity, setFeedbackSeverity] = useState<"good" | "warning" | "critical">("warning");
  const [repCount, setRepCount] = useState<number>(0);
  const [recentRepScores, setRecentRepScores] = useState<number[]>([]);
  const [backendOnline, setBackendOnline] = useState<boolean>(true);

  // In-flight request lock & RepCounter state ref
  const inFlightRef = useRef<boolean>(false);
  const repStateRef = useRef<any>(null);

  const currentExerciseConfig = EXERCISES[selectedExercise] || EXERCISES.squat;

  // Start Session handler
  const handleStartSession = async () => {
    try {
      const newSessionId = await createSession(selectedExercise);
      setSessionId(newSessionId);
    } catch (e) {
      console.warn("Using offline fallback session UUID:", e);
      setSessionId(`offline-${Date.now()}`);
    }
    setRepCount(0);
    setRecentRepScores([]);
    repStateRef.current = null;
    setIsStreaming(true);
  };

  // Stop Session handler
  const handleStopSession = () => {
    setIsStreaming(false);
  };

  // Frame processing callback
  const handleFrame = useCallback(
    async (base64Image: string) => {
      // In-flight lock: drop frame if backend inference is still running
      if (inFlightRef.current) return;
      inFlightRef.current = true;

      try {
        const result = await analyzeFrame({
          image: base64Image,
          exercise_type: selectedExercise,
          session_id: sessionId || undefined,
          rep_counter_state: repStateRef.current,
        });

        setBackendOnline(true);
        setKeypoints(result.keypoints || []);
        setImageShape(result.image_shape || [480, 640]);
        setCurrentScore(result.score);
        setPrimaryAngle(result.primary_angle);
        setFeedback(result.feedback);
        setFeedbackSeverity(result.feedback_severity);
        setRepCount(result.rep_count);

        // Update persistent rep counter state
        repStateRef.current = result.rep_counter_state;

        // If a rep was completed on this frame, record its score
        if (result.rep_completed && result.rep_score !== null) {
          setRecentRepScores((prev) => [...prev, result.rep_score!]);
        }
      } catch (err) {
        console.warn("Inference error:", err);
        setBackendOnline(false);
      } finally {
        inFlightRef.current = false;
      }
    },
    [selectedExercise, sessionId]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      {/* Exercise Selector Header */}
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
          }}
          disabled={isStreaming}
        />
      </div>

      {/* Main Vision Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Video Feed with Skeleton Overlay (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-slate-800">
            <Webcam onFrame={handleFrame} isStreaming={isStreaming} />
            <SkeletonOverlay
              keypoints={keypoints}
              imageShape={imageShape}
              score={currentScore}
              primaryAngle={primaryAngle}
              exerciseType={selectedExercise}
            />
          </div>

          <SessionControls
            isStreaming={isStreaming}
            onStartSession={handleStartSession}
            onStopSession={handleStopSession}
            exerciseName={currentExerciseConfig.name}
          />
        </div>

        {/* Right: Metrics & Feedback Panel (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <FeedbackPanel
            score={currentScore}
            repCount={repCount}
            feedback={feedback}
            severity={feedbackSeverity}
            primaryAngle={primaryAngle}
            targetAngleName={currentExerciseConfig.targetAngleName}
            recentRepScores={recentRepScores}
          />

          {/* Clinical Instructions Card */}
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
