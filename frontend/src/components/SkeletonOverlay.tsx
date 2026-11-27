"use client";

import React, { useRef, useEffect, useState } from "react";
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
  mirrored?: boolean;
}

function getContainRect(containerW: number, containerH: number, srcW: number, srcH: number) {
  const scale = Math.min(containerW / srcW, containerH / srcH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const offsetX = (containerW - drawW) / 2;
  const offsetY = (containerH - drawH) / 2;
  return { scale, drawW, drawH, offsetX, offsetY };
}

export const SkeletonOverlay: React.FC<SkeletonOverlayProps> = ({
  keypoints,
  imageShape,
  score,
  primaryAngle,
  exerciseType,
  mirrored = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const update = () => {
      const rect = parent.getBoundingClientRect();
      setSize({ w: Math.max(1, Math.floor(rect.width)), h: Math.max(1, Math.floor(rect.height)) });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(parent);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const [srcH, srcW] = imageShape;
    if (srcW === 0 || srcH === 0 || size.w === 0 || size.h === 0) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(size.w * dpr);
    canvas.height = Math.floor(size.h * dpr);
    canvas.style.width = `${size.w}px`;
    canvas.style.height = `${size.h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);

    if (keypoints.length === 0) return;

    const { scale, offsetX, offsetY } = getContainRect(size.w, size.h, srcW, srcH);
    const mapX = (x: number) => (mirrored ? offsetX + (srcW - x) * scale : offsetX + x * scale);
    const mapY = (y: number) => offsetY + y * scale;

    let strokeColor = "#10B981";
    if (score < 50) strokeColor = "#EF4444";
    else if (score < 80) strokeColor = "#F59E0B";

    const kptMap = new Map<number, Keypoint>();
    keypoints.forEach((kp) => kptMap.set(kp.id, kp));

    ctx.lineWidth = Math.max(2, 3 * scale);
    ctx.lineCap = "round";
    SKELETON_CONNECTIONS.forEach(([startId, endId]) => {
      const p1 = kptMap.get(startId);
      const p2 = kptMap.get(endId);
      if (p1 && p2 && p1.visible && p2.visible) {
        ctx.strokeStyle = strokeColor;
        ctx.beginPath();
        ctx.moveTo(mapX(p1.x), mapY(p1.y));
        ctx.lineTo(mapX(p2.x), mapY(p2.y));
        ctx.stroke();
      }
    });

    keypoints.forEach((kp) => {
      if (!kp.visible) return;
      ctx.beginPath();
      ctx.arc(mapX(kp.x), mapY(kp.y), Math.max(3, 4 * scale), 0, 2 * Math.PI);
      ctx.fillStyle = kp.conf >= 0.7 ? "#FFFFFF" : "#CBD5E1";
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = Math.max(1.5, 2 * scale);
      ctx.stroke();
    });

    if (primaryAngle !== null) {
      let targetJointId = 13;
      if (exerciseType === "bicep_curl") targetJointId = 7;
      if (exerciseType === "shoulder_press" || exerciseType === "lateral_raise") targetJointId = 5;
      const targetKp = kptMap.get(targetJointId) || keypoints[0];
      if (targetKp && targetKp.visible) {
        const text = `${Math.round(primaryAngle)}°`;
        ctx.font = "bold 14px Inter, sans-serif";
        const textWidth = ctx.measureText(text).width;
        const tx = mapX(targetKp.x) + 10;
        const ty = mapY(targetKp.y) - 10;
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.beginPath();
        ctx.roundRect(tx - 6, ty - 16, textWidth + 12, 22, 6);
        ctx.fill();
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(text, tx, ty);
      }
    }
  }, [keypoints, imageShape, score, primaryAngle, exerciseType, mirrored, size]);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />;
};