"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import { Camera, AlertCircle, RefreshCw } from "lucide-react";

interface WebcamProps {
  onFrame: (base64Image: string) => void;
  isStreaming: boolean;
  onVideoReady?: (video: HTMLVideoElement) => void;
}

export const Webcam: React.FC<WebcamProps> = ({ onFrame, isStreaming, onVideoReady }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);

  // Initialize camera stream
  const startCamera = useCallback(async () => {
    setIsInitializing(true);
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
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
        setError("Camera permission denied. Please click the camera icon in your browser URL bar and allow access.");
      } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        setError("No video camera detected on your device.");
      } else {
        setError(`Unable to access camera: ${err.message || "Unknown error"}`);
      }
    }
  }, [onVideoReady]);

  useEffect(() => {
    startCamera();

    return () => {
      // Cleanup tracks on unmount
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [startCamera]);

  // Frame capture loop at ~5 FPS (every 200ms)
  useEffect(() => {
    if (!isStreaming || error || isInitializing) return;

    const interval = setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState !== 4) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;

      // Draw current video frame to hidden canvas
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Convert to base64 JPEG (0.8 quality keeps payload well under 100KB)
      const base64Image = canvas.toDataURL("image/jpeg", 0.8);
      onFrame(base64Image);
    }, 200);

    return () => clearInterval(interval);
  }, [isStreaming, error, isInitializing, onFrame]);

  return (
    <div className="relative w-full aspect-[4/3] bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-800 flex items-center justify-center">
      {/* Hidden processing canvas */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Video Element */}
      <video
        ref={videoRef}
        playsInline
        muted
        className={`w-full h-full object-cover transform -scale-x-100 ${
          isInitializing || error ? "hidden" : "block"
        }`}
      />

      {/* Loading state */}
      {isInitializing && (
        <div className="flex flex-col items-center justify-center gap-3 text-slate-400 p-6 text-center">
          <RefreshCw className="w-8 h-8 animate-spin text-emerald-400" />
          <p className="text-sm font-medium">Initializing camera stream...</p>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="flex flex-col items-center justify-center gap-3 text-rose-400 p-8 text-center max-w-md">
          <AlertCircle className="w-10 h-10 text-rose-500" />
          <p className="text-sm font-semibold text-rose-200">{error}</p>
          <button
            onClick={startCamera}
            className="mt-2 inline-flex items-center gap-2 px-4 py-2 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 rounded-lg text-xs font-semibold border border-rose-500/30 transition-colors"
          >
            <Camera className="w-4 h-4" /> Try Again
          </button>
        </div>
      )}
    </div>
  );
};
