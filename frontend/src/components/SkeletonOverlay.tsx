"use client";

import React, { useRef, useEffect } from "react";
import { SKELETON_CONNECTIONS } from "@/lib/exercises";

interface Keypoint {
  id: number;
  name: string;
  x: number;
  y: number;
  conf: number;
  visible: boolean;
}

interface SkeletonOverlayProps {
  keypoints: Keypoint[];
  imageShape: [number, number]; // [height, width]
  score: number;
  primaryAngle: number | null;
  exerciseType: string;
}

export const SkeletonOverlay: React.FC<SkeletonOverlayProps> = ({
  keypoints,
  imageShape,
  score,
  primaryAngle,
  exerciseType,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const [srcH, srcW] = imageShape;
    if (srcW === 0 || srcH === 0) return;

    // Match internal canvas coordinate resolution to video source resolution
    canvas.width = srcW;
    canvas.height = srcH;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (keypoints.length === 0) return;

    // Determine line color by clinical score
    let strokeColor = "#10B981"; // Emerald green (good)
    if (score < 50) {
      strokeColor = "#EF4444"; // Red (critical)
    } else if (score < 80) {
      strokeColor = "#F59E0B"; // Amber (warning)
    }

    const kptMap = new Map<number, Keypoint>();
    keypoints.forEach((kp) => kptMap.set(kp.id, kp));

    // 1. Draw 12 COCO bone connections
    ctx.lineWidth = 4;
    ctx.lineCap = "round";

    SKELETON_CONNECTIONS.forEach(([startId, endId]) => {
      const p1 = kptMap.get(startId);
      const p2 = kptMap.get(endId);

      if (p1 && p2 && p1.visible && p2.visible) {
        ctx.strokeStyle = strokeColor;
        ctx.beginPath();
        // Mirror X coordinate since webcam feed is mirrored with -scale-x-100
        ctx.moveTo(srcW - p1.x, p1.y);
        ctx.lineTo(srcW - p2.x, p2.y);
        ctx.stroke();
      }
    });

    // 2. Draw joint landmarks
    keypoints.forEach((kp) => {
      if (!kp.visible) return;
      const mirroredX = srcW - kp.x;

      ctx.beginPath();
      ctx.arc(mirroredX, kp.y, 5, 0, 2 * Math.PI);
      ctx.fillStyle = kp.conf >= 0.7 ? "#FFFFFF" : "#CBD5E1";
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // 3. Render primary angle readout near primary joint
    if (primaryAngle !== null) {
      // Find representative joint position based on exercise
      let targetJointId = 13; // Left knee default for squat/lunge
      if (exerciseType === "bicep_curl") targetJointId = 7;
      if (exerciseType === "shoulder_press" || exerciseType === "lateral_raise") targetJointId = 5;

      const targetKp = kptMap.get(targetJointId) || keypoints[0];
      if (targetKp && targetKp.visible) {
        const textX = srcW - targetKp.x + 15;
        const textY = targetKp.y - 10;

        ctx.font = "bold 16px Inter, sans-serif";
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        const text = `${Math.round(primaryAngle)}°`;
        const textWidth = ctx.measureText(text).width;

        // Draw badge background
        ctx.beginPath();
        ctx.roundRect(textX - 6, textY - 18, textWidth + 12, 24, 6);
        ctx.fill();
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Draw angle text
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(text, textX, textY);
      }
    }
  }, [keypoints, imageShape, score, primaryAngle, exerciseType]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
};
