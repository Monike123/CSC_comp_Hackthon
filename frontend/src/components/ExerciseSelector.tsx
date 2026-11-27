"use client";

import React from "react";
import { EXERCISE_LIST, EXERCISES } from "@/lib/exercises";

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
  const activeEx = EXERCISES[selectedExercise] || EXERCISES.squat;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="exercise-select-dropdown" className="block text-xs font-semibold text-[var(--text-secondary)]">
          Active physiotherapy module (10 clinical exercises)
        </label>
        <select
          id="exercise-select-dropdown"
          disabled={disabled}
          value={selectedExercise}
          onChange={(e) => onSelect(e.target.value)}
          className="w-full min-h-[44px] rounded-lg elevated-card px-3.5 text-sm font-semibold text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] disabled:opacity-50"
        >
          <optgroup label="Core verified modules">
            {EXERCISE_LIST.filter((e) => e.tier === "core").map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name} ({ex.kineticChain})
              </option>
            ))}
          </optgroup>
          <optgroup label="Clinical beta modules">
            {EXERCISE_LIST.filter((e) => e.tier === "beta").map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name} ({ex.kineticChain})
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      <div className="elevated-card rounded-lg p-3.5 space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-[var(--text-primary)]">{activeEx.targetAngleName}</span>
          <span className="font-telemetry font-bold text-[var(--accent-primary)]">
            {activeEx.targetRom[0]}–{activeEx.targetRom[1]}°
          </span>
        </div>
        <p className="text-[var(--text-muted)]">{activeEx.aaosNorm}</p>
        <p className="text-[var(--accent-amber)]">{activeEx.precautions}</p>
      </div>
    </div>
  );
};
