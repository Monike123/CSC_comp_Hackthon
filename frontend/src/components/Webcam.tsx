"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import { Camera, AlertCircle, RefreshCw, MonitorPlay, SwitchCamera } from "lucide-react";

interface WebcamProps {
  onFrame: (base64Image: string) => void;
  isStreaming: boolean;
  facingMode?: "user" | "environment";
  onToggleFacing?: () => void;
  onVideoReady?: (video: HTMLVideoElement) => void;
}

export const Webcam: React.FC<WebcamProps> = ({
  onFrame,
  isStreaming,
  facingMode = "user",
  onToggleFacing,
  onVideoReady,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [demoMode, setDemoMode] = useState<boolean>(false);

  const stopTracks = useCallback(() => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopTracks();
    setIsInitializing(true);
    setError(null);
    setDemoMode(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: { ideal: facingMode },
        },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play();
          setIsInitializing(false);
          if (onVideoReady && videoRef.current) {
            onVideoReady(videoRef.current);
          }
        };
      }
    } catch (err: any) {
      console.error("Camera access error:", err);
      setIsInitializing(false);
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        setError("Camera permission denied. Allow camera access, or use Demo Mode.");
      } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        setError("No camera detected. You can continue with Demo Mode.");
      } else {
        setError(`Unable to access camera: ${err.message || "Unknown error"}`);
      }
    }
  }, [facingMode, onVideoReady, stopTracks]);

  useEffect(() => {
    startCamera();
    return () => stopTracks();
  }, [startCamera, stopTracks]);

  const startDemoMode = useCallback(() => {
    stopTracks();
    setError(null);
    setIsInitializing(false);
    setDemoMode(true);
  }, [stopTracks]);

  // Frame capture loop at ~5 FPS (every 200ms)
  useEffect(() => {
    if (!isStreaming || error || isInitializing) return;

    const interval = setInterval(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      if (demoMode) {
        const w = 640;
        const h = 480;
        canvas.width = w;
        canvas.height = h;
        // Simple demo frame with silhouette guide (no person) so backend returns "No person detected"
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, "#0f172a");
        bg.addColorStop(1, "#111827");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "rgba(148,163,184,0.35)";
        ctx.lineWidth = 2;
        ctx.strokeRect(120, 40, 400, 400);
        ctx.fillStyle = "rgba(226,232,240,0.85)";
        ctx.font = "bold 22px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("DEMO MODE", w / 2, 210);
        ctx.font = "16px sans-serif";
        ctx.fillStyle = "rgba(148,163,184,0.95)";
        ctx.fillText("No physical camera feed", w / 2, 245);
        ctx.fillText("Use a real camera for pose tracking", w / 2, 270);
        const base64Image = canvas.toDataURL("image/jpeg", 0.8);
        onFrame(base64Image);
        return;
      }

      const video = videoRef.current;
      if (!video || video.readyState !== 4) return;

      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const base64Image = canvas.toDataURL("image/jpeg", 0.8);
      onFrame(base64Image);
    }, 200);

    return () => clearInterval(interval);
  }, [isStreaming, error, isInitializing, onFrame, demoMode]);

  return (
    <div className="relative w-full aspect-[4/3] bg-slate-950 rounded-2xl overflow-hidden shadow-2xl border border-slate-800 flex items-center justify-center">
      <canvas ref={canvasRef} className="hidden" />

      <video
        ref={videoRef}
        playsInline
        muted
        className={`w-full h-full object-contain ${facingMode === "user" ? "transform -scale-x-100" : ""} ${
          isInitializing || error || demoMode ? "hidden" : "block"
        }`}
      />

      {onToggleFacing && !demoMode && !error && (
        <button
          type="button"
          onClick={onToggleFacing}
          title="Flip front / rear camera"
          aria-label="Flip front or rear camera"
          className="absolute top-3 right-3 z-30 inline-flex items-center gap-2 px-3 min-h-[44px] rounded-lg bg-[oklch(0.14_0.014_238_/_0.82)] hover:bg-[oklch(0.20_0.016_238_/_0.92)] border border-[var(--border-hairline)] text-xs font-semibold text-white backdrop-blur-sm transition-colors cursor-pointer"
        >
          <SwitchCamera className="w-4 h-4 text-[var(--accent-primary)]" />
          <span>{facingMode === "user" ? "Rear camera" : "Front camera"}</span>
        </button>
      )}

      {demoMode && !error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-300 p-6 text-center bg-slate-950">
          <MonitorPlay className="w-10 h-10 text-indigo-400" />
          <p className="text-sm font-semibold">Demo Mode active</p>
          <p className="text-xs text-slate-400 max-w-sm">Camera feed is simulated. Backend will respond, but real pose tracking requires a physical camera.</p>
          <button
            onClick={startCamera}
            className="mt-1 inline-flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold border border-slate-700 transition-colors"
          >
            <Camera className="w-4 h-4" /> Try Camera Again
          </button>
        </div>
      )}

      {isInitializing && (
        <div className="flex flex-col items-center justify-center gap-3 text-slate-400 p-6 text-center">
          <RefreshCw className="w-8 h-8 animate-spin text-emerald-400" />
          <p className="text-sm font-medium">Initializing camera stream...</p>
        </div>
      )}

      {error && (
        <div className="flex flex-col items-center justify-center gap-3 text-rose-400 p-8 text-center max-w-md">
          <AlertCircle className="w-10 h-10 text-rose-500" />
          <p className="text-sm font-semibold text-rose-200">{error}</p>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
            <button
              onClick={startCamera}
              className="inline-flex items-center gap-2 px-4 py-2 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 rounded-lg text-xs font-semibold border border-rose-500/30 transition-colors"
            >
              <Camera className="w-4 h-4" /> Try Again
            </button>
            <button
              onClick={startDemoMode}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 rounded-lg text-xs font-semibold border border-indigo-500/30 transition-colors"
            >
              <MonitorPlay className="w-4 h-4" /> Demo Mode
            </button>
          </div>
        </div>
      )}
    </div>
  );
};