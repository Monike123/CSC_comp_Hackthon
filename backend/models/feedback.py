"""Knowledge of Performance (KP) feedback generator across 10 clinical modules."""
import json
from pathlib import Path
from typing import Dict, Any, Optional, List

DEFINITIONS_PATH = Path(__file__).resolve().parent.parent / "exercises" / "definitions.json"
try:
    with open(DEFINITIONS_PATH, "r", encoding="utf-8") as f:
        EXERCISE_DEFS = json.load(f)
except Exception:
    EXERCISE_DEFS = {}


def generate_feedback(
    exercise_type: str,
    primary_angle: Optional[float],
    secondary_angle: Optional[float],
    score: float,
    rep_state: str,
    detected: bool,
    rep_completed: bool = False,
    compensations: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """Generate clinically anchored Knowledge of Performance (KP) feedback."""
    if not detected:
        return {
            "text": "Step into camera frame so your full body is visible.",
            "severity": "warning",
            "score_band": "not_detected",
        }

    if primary_angle is None:
        return {
            "text": "Adjust camera angle — required joints are partially hidden.",
            "severity": "warning",
            "score_band": "low_confidence",
        }

    if rep_completed and score >= 75:
        return {
            "text": "Rep counted cleanly. Reset stance before your next repetition.",
            "severity": "good",
            "score_band": "optimal",
        }

    if rep_state == "READY" and score >= 75:
        ex_name = EXERCISE_DEFS.get(exercise_type, {}).get("name", exercise_type)
        return {
            "text": f"Starting alignment verified — begin your {ex_name} with control.",
            "severity": "good",
            "score_band": "ready",
        }

    ex_def = EXERCISE_DEFS.get(exercise_type, {})
    cues = ex_def.get("feedback_cues", {})
    targets = ex_def.get("target_joints", {})
    primary_joint_name = ex_def.get("primary_angle")
    target_rom = targets.get(primary_joint_name, {}).get("target_rom", [80, 100])
    t_min, t_max = target_rom[0], target_rom[1]

    if compensations and "trendelenburg_trunk_lean" in compensations:
        return {
            "text": cues.get("trendelenburg_lean", "Keep pelvis level; avoid leaning trunk sideways."),
            "severity": "warning",
            "score_band": "suboptimal",
        }

    if score >= 85:
        return {
            "text": "Controlled joint alignment within clinical ROM target.",
            "severity": "good",
            "score_band": "optimal",
        }

    cue_text = "Maintain smooth, controlled motion throughout the range."
    severity = "warning"

    if exercise_type == "squat":
        if secondary_angle and secondary_angle < 65:
            cue_text = cues.get("torso_lean", "Chest up — keep spine neutral.")
        elif primary_angle > t_max:
            cue_text = cues.get("shallow", "Bend knees deeper toward 90 degrees.")
        elif primary_angle < t_min:
            cue_text = cues.get("too_deep", "Avoid dropping below parallel.")
    elif exercise_type == "bicep_curl":
        if rep_state == "INFLECTION" and primary_angle > t_max:
            cue_text = cues.get("incomplete_curl", "Curl forearm higher to full contraction.")
        elif rep_state == "RETURNING" and primary_angle < 135:
            cue_text = cues.get("incomplete_extension", "Extend arm smoothly to bottom.")
    elif exercise_type == "shoulder_press":
        if rep_state == "INFLECTION" and primary_angle < t_min:
            cue_text = cues.get("incomplete_overhead", "Press smoothly overhead.")
        elif secondary_angle and secondary_angle < 140:
            cue_text = cues.get("asymmetry", "Press both arms evenly.")
    elif exercise_type == "lateral_raise":
        cue_text = cues.get("too_low" if primary_angle < t_min else "too_high", "Hold at shoulder plane (~90 deg).")
    elif exercise_type == "lunge":
        if primary_angle > t_max:
            cue_text = cues.get("shallow_lunge", "Lower hips until front thigh approaches parallel.")
        elif secondary_angle and secondary_angle < 60:
            cue_text = cues.get("knee_past_toes", "Keep front knee stacked above ankle.")
    elif exercise_type == "knee_extension":
        if primary_angle < t_min:
            cue_text = cues.get("incomplete_extension", "Straighten knee completely to avoid extensor lag.")
        elif secondary_angle and secondary_angle > 125:
            cue_text = cues.get("torso_lean_back", "Stay upright without leaning back.")
    elif exercise_type == "hip_abduction":
        cue_text = cues.get("shallow_abduction", "Lift leg smoothly outward to 30-45 degrees.")
    elif exercise_type == "calf_raise":
        cue_text = cues.get("knee_bend", "Keep knees straight while lifting onto forefoot.")
    elif exercise_type == "trunk_flexion":
        cue_text = cues.get("excessive_bend" if primary_angle < t_min else "shallow_hinge", "Hinge at hips keeping neutral spine.")
    elif exercise_type == "sit_to_stand":
        cue_text = cues.get("incomplete_stand", "Stand fully upright through hips and knees.")

    if score < 50:
        cue_text = f"FORM ALERT: {cue_text}"
        severity = "critical"

    return {
        "text": cue_text,
        "severity": severity,
        "score_band": "suboptimal" if score >= 50 else "critical",
    }
