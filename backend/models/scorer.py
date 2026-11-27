"""Deterministic phase-aware clinical scoring and hysteresis RepCounter state machine."""
import json
from pathlib import Path
from typing import Dict, Any, Tuple, Optional

DEFINITIONS_PATH = Path(__file__).resolve().parent.parent / "exercises" / "definitions.json"
try:
    with open(DEFINITIONS_PATH, "r", encoding="utf-8") as f:
        EXERCISE_DEFS = json.load(f)
except Exception:
    EXERCISE_DEFS = {}


def _score_peak_deviation(exercise_type: str, angle: Optional[float]) -> Tuple[float, Dict[str, Any]]:
    """Compute 0-100 ROM score for peak/inflection angle against target_rom."""
    if angle is None or exercise_type not in EXERCISE_DEFS:
        return 0.0, {"deviation": 0.0, "target_rom": [0, 0], "penalty": 0.0}

    ex_def = EXERCISE_DEFS[exercise_type]
    targets = ex_def.get("target_joints", {})
    primary_joint_name = ex_def.get("primary_angle")
    target_rom = targets.get(primary_joint_name, {}).get("target_rom", [80, 100])
    t_min, t_max = target_rom[0], target_rom[1]

    if angle < t_min:
        deviation = t_min - angle
    elif angle > t_max:
        deviation = angle - t_max
    else:
        deviation = 0.0

    penalty = deviation * 2.0
    score = max(0.0, min(100.0, 100.0 - penalty))
    return round(score, 1), {
        "primary_deviation": round(deviation, 1),
        "target_rom": target_rom,
        "penalty": round(penalty, 1),
    }


def _score_posture(exercise_type: str, secondary_angle: Optional[float]) -> float:
    """Evaluate posture/alignment from secondary angle without penalizing vertical transition."""
    if secondary_angle is None or exercise_type not in EXERCISE_DEFS:
        return 100.0

    ex_def = EXERCISE_DEFS[exercise_type]
    sec_name = ex_def.get("secondary_angle")
    if not sec_name:
        return 100.0

    sec_min = ex_def.get("target_joints", {}).get(sec_name, {}).get("min_rom", 60)
    if secondary_angle < sec_min:
        return round(max(0.0, 100.0 - (sec_min - secondary_angle) * 2.0), 1)
    return 100.0


def score_frame_angle(
    exercise_type: str,
    primary_angle: Optional[float],
    secondary_angle: Optional[float] = None,
    rep_state: str = "READY",
    peak_angle_seen: Optional[float] = None,
) -> Tuple[float, Dict[str, Any]]:
    """
    Phase-aware biomechanical frame scoring:
      - READY: Score posture/alignment (80-100) so standing neutral never flashes 0% FORM ALERT.
      - INFLECTION / RETURNING: Blend dynamic progress toward target ROM with peak ROM + posture.
    """
    if primary_angle is None or exercise_type not in EXERCISE_DEFS:
        return 0.0, {"penalty": 0.0, "reason": "no_angle"}

    posture = _score_posture(exercise_type, secondary_angle)
    eval_angle = peak_angle_seen if (rep_state == "RETURNING" and peak_angle_seen is not None) else primary_angle
    rom_score, meta = _score_peak_deviation(exercise_type, eval_angle)

    if rep_state == "READY":
        # User is in neutral starting stance; do not penalize upright stance against bottom ROM
        return round(posture, 1), {**meta, "phase": "READY", "posture_score": posture}

    if rep_state == "INFLECTION":
        # Smooth progress feedback while descending/lifting toward target peak
        thresholds = EXERCISE_DEFS[exercise_type].get("rep_thresholds", {})
        start_a = thresholds.get("start_angle", 160.0)
        peak_a = thresholds.get("peak_inflection", 100.0)
        denom = abs(start_a - peak_a) or 1.0
        progress = min(1.0, max(0.0, abs(primary_angle - start_a) / denom))
        live_score = max(rom_score, round(70.0 + 30.0 * progress, 1)) if progress < 1.0 else rom_score
        blended = round(0.7 * live_score + 0.3 * posture, 1)
        return blended, {**meta, "phase": "INFLECTION", "posture_score": posture}

    # RETURNING phase: reflect actual peak depth/extension reached so far
    blended = round(0.7 * rom_score + 0.3 * posture, 1)
    return blended, {**meta, "phase": "RETURNING", "posture_score": posture}


class RepCounter:
    """
    Deterministic peak/valley hysteresis state machine for repetition counting.
    Tracks actual min/max ROM across the rep and scores completed reps via peak inflection + posture.
    """

    def __init__(self, exercise_type: str, state_dict: Optional[Dict[str, Any]] = None):
        self.exercise_type = exercise_type
        ex_def = EXERCISE_DEFS.get(exercise_type, {})
        thresholds = ex_def.get(
            "rep_thresholds",
            {"start_angle": 160.0, "peak_inflection": 100.0, "end_angle": 150.0},
        )

        self.start_thresh = thresholds["start_angle"]
        self.peak_thresh = thresholds["peak_inflection"]
        self.end_thresh = thresholds["end_angle"]
        self.inflection_is_lower = self.peak_thresh < self.start_thresh

        if state_dict:
            self.state = state_dict.get("state", "READY")
            self.rep_count = state_dict.get("rep_count", 0)
            self.rep_in_progress = state_dict.get("rep_in_progress", False)
            self.posture_scores = state_dict.get("posture_scores", [])
            self.peak_angle_seen = state_dict.get("peak_angle_seen", None)
            self.min_angle_seen = state_dict.get("min_angle_seen", None)
            self.max_angle_seen = state_dict.get("max_angle_seen", None)
            self.last_rep_min_angle = state_dict.get("last_rep_min_angle", None)
            self.last_rep_max_angle = state_dict.get("last_rep_max_angle", None)
        else:
            self.state = "READY"
            self.rep_count = 0
            self.rep_in_progress = False
            self.posture_scores = []
            self.peak_angle_seen = None
            self.min_angle_seen = None
            self.max_angle_seen = None
            self.last_rep_min_angle = None
            self.last_rep_max_angle = None

    def _track_extrema(self, angle: float, posture_score: float) -> None:
        self.posture_scores.append(posture_score)
        self.min_angle_seen = angle if self.min_angle_seen is None else min(self.min_angle_seen, angle)
        self.max_angle_seen = angle if self.max_angle_seen is None else max(self.max_angle_seen, angle)

    def update(self, angle: Optional[float], secondary_angle: Optional[float] = None) -> Tuple[bool, Optional[float]]:
        """Update hysteresis state machine with latest frame angle. Returns (rep_completed, rep_score)."""
        if angle is None:
            return False, None

        posture = _score_posture(self.exercise_type, secondary_angle)
        rep_completed = False
        rep_score = None

        if self.inflection_is_lower:
            if self.state == "READY" and angle <= (self.start_thresh - 15.0):
                self.state = "INFLECTION"
                self.rep_in_progress = True
                self.posture_scores = []
                self.peak_angle_seen = angle
                self.min_angle_seen = angle
                self.max_angle_seen = angle

            if self.state == "INFLECTION":
                self._track_extrema(angle, posture)
                if self.peak_angle_seen is None or angle < self.peak_angle_seen:
                    self.peak_angle_seen = angle
                if angle <= self.peak_thresh:
                    self.state = "RETURNING"
            elif self.state == "RETURNING":
                self._track_extrema(angle, posture)
                if self.peak_angle_seen is None or angle < self.peak_angle_seen:
                    self.peak_angle_seen = angle
                if angle >= self.end_thresh:
                    self.rep_count += 1
                    rep_completed = True
                    peak_score, _ = _score_peak_deviation(self.exercise_type, self.peak_angle_seen)
                    avg_posture = sum(self.posture_scores) / max(1, len(self.posture_scores))
                    rep_score = round(0.7 * peak_score + 0.3 * avg_posture, 1)
                    self.last_rep_min_angle = round(self.min_angle_seen, 1) if self.min_angle_seen is not None else None
                    self.last_rep_max_angle = round(self.max_angle_seen, 1) if self.max_angle_seen is not None else None
                    self._reset_active_rep()
        else:
            if self.state == "READY" and angle >= (self.start_thresh + 15.0):
                self.state = "INFLECTION"
                self.rep_in_progress = True
                self.posture_scores = []
                self.peak_angle_seen = angle
                self.min_angle_seen = angle
                self.max_angle_seen = angle

            if self.state == "INFLECTION":
                self._track_extrema(angle, posture)
                if self.peak_angle_seen is None or angle > self.peak_angle_seen:
                    self.peak_angle_seen = angle
                if angle >= self.peak_thresh:
                    self.state = "RETURNING"
            elif self.state == "RETURNING":
                self._track_extrema(angle, posture)
                if self.peak_angle_seen is None or angle > self.peak_angle_seen:
                    self.peak_angle_seen = angle
                if angle <= self.end_thresh:
                    self.rep_count += 1
                    rep_completed = True
                    peak_score, _ = _score_peak_deviation(self.exercise_type, self.peak_angle_seen)
                    avg_posture = sum(self.posture_scores) / max(1, len(self.posture_scores))
                    rep_score = round(0.7 * peak_score + 0.3 * avg_posture, 1)
                    self.last_rep_min_angle = round(self.min_angle_seen, 1) if self.min_angle_seen is not None else None
                    self.last_rep_max_angle = round(self.max_angle_seen, 1) if self.max_angle_seen is not None else None
                    self._reset_active_rep()

        return rep_completed, rep_score

    def _reset_active_rep(self) -> None:
        self.state = "READY"
        self.rep_in_progress = False
        self.posture_scores = []
        self.peak_angle_seen = None
        self.min_angle_seen = None
        self.max_angle_seen = None

    def to_dict(self) -> Dict[str, Any]:
        return {
            "state": self.state,
            "rep_count": self.rep_count,
            "rep_in_progress": self.rep_in_progress,
            "posture_scores": self.posture_scores,
            "peak_angle_seen": self.peak_angle_seen,
            "min_angle_seen": self.min_angle_seen,
            "max_angle_seen": self.max_angle_seen,
            "last_rep_min_angle": self.last_rep_min_angle,
            "last_rep_max_angle": self.last_rep_max_angle,
        }
