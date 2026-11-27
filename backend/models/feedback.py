"""Knowledge of Performance (KP) feedback generator with clinical prioritization."""
import json
from pathlib import Path
from typing import Dict, Any, Optional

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
    detected: bool
) -> Dict[str, Any]:
    """
    Generate deterministic, clinically anchored Knowledge of Performance (KP) feedback.
    Rules:
      - If no person detected -> 'Step into full camera view.'
      - If score >= 85 -> Positive reinforcement ('Great form! Keep smooth tempo.')
      - If score < 50 -> Critical alert ('FORM ALERT: [actionable cue]')
      - Worst-angle-first prioritization between primary and secondary joint kinematics.
    """
    if not detected:
        return {
            "text": "Step into camera frame so your full body is visible.",
            "severity": "warning",
            "score_band": "not_detected"
        }

    if primary_angle is None:
        return {
            "text": "Adjust camera angle — required joints are partially hidden.",
            "severity": "warning",
            "score_band": "low_confidence"
        }

    ex_def = EXERCISE_DEFS.get(exercise_type, {})
    cues = ex_def.get("feedback_cues", {})
    targets = ex_def.get("target_joints", {})
    primary_joint_name = ex_def.get("primary_angle")
    joint_target = targets.get(primary_joint_name, {})
    target_rom = joint_target.get("target_rom", [80, 100])

    t_min, t_max = target_rom[0], target_rom[1]

    # Good form check
    if score >= 85:
        return {
            "text": "Excellent alignment! Maintain control and breathe steadily.",
            "severity": "good",
            "score_band": "optimal"
        }

    # Exercise-specific deviations
    cue_text = "Maintain smooth, controlled motion throughout the range."
    severity = "warning"

    if exercise_type == "squat":
        if primary_angle > t_max:
            cue_text = cues.get("shallow", "Bend knees deeper — aim for thigh parallel to floor.")
        elif primary_angle < t_min:
            cue_text = cues.get("too_deep", "Do not collapse at the bottom — control depth to 90 degrees.")
        elif secondary_angle and secondary_angle < 70:
            cue_text = cues.get("torso_lean", "Chest up — keep your spine neutral and avoid excessive forward lean.")

    elif exercise_type == "bicep_curl":
        if rep_state == "INFLECTION" and primary_angle > t_max:
            cue_text = cues.get("incomplete_curl", "Curl up further — squeeze your bicep at the top.")
        elif rep_state == "RETURNING" and primary_angle < 135:
            cue_text = cues.get("incomplete_extension", "Lower your arm all the way down before starting the next rep.")

    elif exercise_type == "shoulder_press":
        if rep_state == "INFLECTION" and primary_angle < t_min:
            cue_text = cues.get("incomplete_overhead", "Press overhead fully until your elbows are nearly straight.")
        elif secondary_angle and secondary_angle < 140:
            cue_text = cues.get("asymmetry", "Press both arms upward with equal symmetry and power.")

    elif exercise_type == "lateral_raise":
        if primary_angle < t_min:
            cue_text = cues.get("too_low", "Raise arms higher — bring dumbbells level with shoulders.")
        elif primary_angle > t_max:
            cue_text = cues.get("too_high", "Avoid lifting higher than shoulder plane to protect the rotator cuff.")

    elif exercise_type == "lunge":
        if primary_angle > t_max:
            cue_text = cues.get("shallow_lunge", "Step forward and lower hips until front thigh is parallel.")
        elif secondary_angle and secondary_angle < 60:
            cue_text = cues.get("knee_past_toes", "Keep front knee stacked vertically over ankle.")

    # High severity tag for dangerous form breakdowns
    if score < 50:
        cue_text = f"FORM ALERT: {cue_text}"
        severity = "critical"

    return {
        "text": cue_text,
        "severity": severity,
        "score_band": "suboptimal" if score >= 50 else "critical"
    }
