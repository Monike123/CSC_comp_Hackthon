"""Deterministic rule-based clinical scoring and hysteresis RepCounter state machine."""
import json
from pathlib import Path
from typing import Dict, Any, Tuple, Optional

# Load exercise definitions
DEFINITIONS_PATH = Path(__file__).resolve().parent.parent / "exercises" / "definitions.json"
try:
    with open(DEFINITIONS_PATH, "r", encoding="utf-8") as f:
        EXERCISE_DEFS = json.load(f)
except Exception:
    EXERCISE_DEFS = {}


def score_frame_angle(
    exercise_type: str,
    primary_angle: Optional[float],
    secondary_angle: Optional[float] = None
) -> Tuple[float, Dict[str, Any]]:
    """
    Score a single frame based on deviation from clinical target ROM.
    Within target ROM -> 100.
    Outside target ROM -> 2 pts penalty per degree of deviation.
    Clamped strictly to [0.0, 100.0].
    """
    if primary_angle is None or exercise_type not in EXERCISE_DEFS:
        return 0.0, {"penalty": 0.0, "reason": "no_angle"}

    ex_def = EXERCISE_DEFS[exercise_type]
    targets = ex_def.get("target_joints", {})
    primary_joint_name = ex_def.get("primary_angle")
    joint_target = targets.get(primary_joint_name, {})
    target_rom = joint_target.get("target_rom", [80, 100])

    t_min, t_max = target_rom[0], target_rom[1]

    # Calculate deviation
    if primary_angle < t_min:
        deviation = t_min - primary_angle
        penalty = deviation * 2.0
    elif primary_angle > t_max:
        deviation = primary_angle - t_max
        penalty = deviation * 2.0
    else:
        deviation = 0.0
        penalty = 0.0

    score = max(0.0, min(100.0, 100.0 - penalty))
    return round(score, 1), {
        "primary_deviation": round(deviation, 1),
        "target_rom": target_rom,
        "penalty": round(penalty, 1)
    }


class RepCounter:
    """
    Deterministic peak/valley hysteresis state machine for repetition counting.
    Prevents false triggers from frame jitter.
    States:
      - 'READY': Starting position (e.g. standing straight)
      - 'DESCENDING' / 'INFLECTION': Peak of the movement (e.g. bottom of squat, top of curl)
      - 'RETURNING': Returning towards starting position
    """
    def __init__(self, exercise_type: str, state_dict: Optional[Dict[str, Any]] = None):
        self.exercise_type = exercise_type
        ex_def = EXERCISE_DEFS.get(exercise_type, {})
        thresholds = ex_def.get("rep_thresholds", {
            "start_angle": 160.0,
            "peak_inflection": 100.0,
            "end_angle": 150.0
        })

        self.start_thresh = thresholds["start_angle"]
        self.peak_thresh = thresholds["peak_inflection"]
        self.end_thresh = thresholds["end_angle"]
        # Determine movement direction (squat/curl is inflection < start; shoulder press is inflection > start)
        self.inflection_is_lower = self.peak_thresh < self.start_thresh

        if state_dict:
            self.state = state_dict.get("state", "READY")
            self.rep_count = state_dict.get("rep_count", 0)
            self.rep_in_progress = state_dict.get("rep_in_progress", False)
            self.current_rep_scores = state_dict.get("current_rep_scores", [])
            self.peak_angle_seen = state_dict.get("peak_angle_seen", None)
        else:
            self.state = "READY"
            self.rep_count = 0
            self.rep_in_progress = False
            self.current_rep_scores = []
            self.peak_angle_seen = None

    def update(self, angle: Optional[float], frame_score: float) -> Tuple[bool, Optional[float]]:
        """
        Update state machine with latest frame angle and score.
        Returns:
          (rep_completed: bool, rep_avg_score: Optional[float])
        """
        if angle is None:
            return False, None

        rep_completed = False
        rep_score = None

        if self.inflection_is_lower:
            # Case A: Lower angle = inflection peak (e.g. Squat 90 deg, Bicep Curl 50 deg)
            if self.state == "READY":
                if angle <= (self.start_thresh - 15.0):
                    self.state = "INFLECTION"
                    self.rep_in_progress = True
                    self.current_rep_scores = [frame_score]
                    self.peak_angle_seen = angle

            elif self.state == "INFLECTION":
                self.current_rep_scores.append(frame_score)
                if self.peak_angle_seen is None or angle < self.peak_angle_seen:
                    self.peak_angle_seen = angle

                if angle <= self.peak_thresh:
                    # Successfully reached clinical inflection zone
                    self.state = "RETURNING"

            elif self.state == "RETURNING":
                self.current_rep_scores.append(frame_score)
                if angle >= self.end_thresh:
                    # Completed a full repetition!
                    self.rep_count += 1
                    rep_completed = True
                    rep_score = round(float(sum(self.current_rep_scores) / max(1, len(self.current_rep_scores))), 1)
                    # Reset state
                    self.state = "READY"
                    self.rep_in_progress = False
                    self.current_rep_scores = []
                    self.peak_angle_seen = None

        else:
            # Case B: Higher angle = inflection peak (e.g. Shoulder Press 160 deg, Lateral Raise 85 deg)
            if self.state == "READY":
                if angle >= (self.start_thresh + 15.0):
                    self.state = "INFLECTION"
                    self.rep_in_progress = True
                    self.current_rep_scores = [frame_score]
                    self.peak_angle_seen = angle

            elif self.state == "INFLECTION":
                self.current_rep_scores.append(frame_score)
                if self.peak_angle_seen is None or angle > self.peak_angle_seen:
                    self.peak_angle_seen = angle

                if angle >= self.peak_thresh:
                    self.state = "RETURNING"

            elif self.state == "RETURNING":
                self.current_rep_scores.append(frame_score)
                if angle <= self.end_thresh:
                    self.rep_count += 1
                    rep_completed = True
                    rep_score = round(float(sum(self.current_rep_scores) / max(1, len(self.current_rep_scores))), 1)
                    self.state = "READY"
                    self.rep_in_progress = False
                    self.current_rep_scores = []
                    self.peak_angle_seen = None

        return rep_completed, rep_score

    def to_dict(self) -> Dict[str, Any]:
        return {
            "state": self.state,
            "rep_count": self.rep_count,
            "rep_in_progress": self.rep_in_progress,
            "current_rep_scores": self.current_rep_scores,
            "peak_angle_seen": self.peak_angle_seen
        }
