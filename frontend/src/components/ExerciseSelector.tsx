"use client";

import React from "react";
import { EXERCISES, ExerciseConfig } from "@/lib/exercises";
import { Dumbbell, Activity, Check } from "lucide-react";

interface ExerciseSelectorProps {
  selectedExercise: string;
  onSelect: (exerciseId: string) => void;
  disabled?: boolean;
}

export const ExerciseSelector: React.FC<ExerciseSelectorProps> = ({
  selectedExercise,
  onSelect,
  disabled = false,
}) => {
  const exercisesList = Object.values(EXERCISES);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 w-full">
      {exercisesList.map((ex: ExerciseConfig) => {
        const isSelected = selectedExercise === ex.id;
        return (
          <button
            key={ex.id}
            onClick={() => !disabled && onSelect(ex.id)}
            disabled={disabled}
            className={`flex flex-col text-left p-4 rounded-xl border transition-all duration-200 relative ${
              isSelected
                ? "bg-indigo-600/15 border-indigo-500 shadow-lg shadow-indigo-500/10"
                : "bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40"
            } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
          >
            {isSelected && (
              <span className="absolute top-3 right-3 w-5 h-5 bg-indigo-500 rounded-full flex items-center justify-center text-white">
                <Check className="w-3.5 h-3.5" />
              </span>
            )}
            <div className="flex items-center gap-2 mb-2">
              <div
                className={`p-2 rounded-lg ${
                  isSelected ? "bg-indigo-500 text-white" : "bg-slate-800 text-slate-400"
                }`}
              >
                <Dumbbell className="w-4 h-4" />
              </div>
              <h3 className="font-semibold text-sm text-white leading-tight">{ex.name}</h3>
            </div>
            <p className="text-xs text-slate-400 line-clamp-1 mb-2">{ex.targetBodyPart}</p>
            <div className="mt-auto flex items-center gap-1.5 text-[11px] text-indigo-300 font-medium bg-indigo-950/40 px-2 py-1 rounded-md border border-indigo-900/40">
              <Activity className="w-3 h-3 text-indigo-400" />
              <span>Target: {ex.targetRom[0]}°–{ex.targetRom[1]}°</span>
            </div>
          </button>
        );
      })}
    </div>
  );
};
