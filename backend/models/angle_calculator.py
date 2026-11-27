"""3-point joint angle calculation with clamped arccos and clinical exercise extractors."""
import numpy as np
from typing import Dict, Any, Tuple, Optional

def calculate_3point_angle(
    a: Tuple[float, float],
    b: Tuple[float, float],
    c: Tuple[float, float]
) -> float:
    """
    Calculate 2D joint angle at vertex b formed by points a-b-c.
    Returns angle in degrees [0, 180]. Clamped to avoid floating-point NaN.
    """
    va = np.array([a[0] - b[0], a[1] - b[1]], dtype=np.float64)
    vc = np.array([c[0] - b[0], c[1] - b[1]], dtype=np.float64)

    norm_va = np.linalg.norm(va)
    norm_vc = np.linalg.norm(vc)

    if norm_va < 1e-6 or norm_vc < 1e-6:
        return 0.0

    cosine = np.dot(va, vc) / (norm_va * norm_vc)
    # Numerical clamp prevents arccos failure on exact 1.0000000002
    cosine_clamped = np.clip(cosine, -1.0, 1.0)
    angle_rad = np.arccos(cosine_clamped)
    return float(np.degrees(angle_rad))


def extract_exercise_angles(
    exercise_type: str,
    keypoints_by_id: Dict[int, Dict[str, Any]],
    min_conf: float = 0.4
) -> Dict[str, Any]:
    """
    Extract primary and secondary clinical angles for supported exercises.
    COCO Keypoint Map:
      5: left_shoulder,  6: right_shoulder
      7: left_elbow,     8: right_elbow
      9: left_wrist,    10: right_wrist
     11: left_hip,      12: right_hip
     13: left_knee,     14: right_knee
     15: left_ankle,    16: right_ankle
    """
    def get_pt(idx: int) -> Optional[Tuple[float, float, float]]:
        k = keypoints_by_id.get(idx)
        if k is None or k["conf"] < min_conf:
            return None
        return (k["x"], k["y"], k["conf"])

    angles: Dict[str, Any] = {
        "primary_angle": None,
        "secondary_angle": None,
        "angles_detail": {},
        "valid": False
    }

    # Exercise 1: Squat (Knee flexion + Hip flexion)
    if exercise_type == "squat":
        lh, lk, la = get_pt(11), get_pt(13), get_pt(15)
        rh, rk, ra = get_pt(12), get_pt(14), get_pt(16)
        ls, rs = get_pt(5), get_pt(6)

        left_knee = calculate_3point_angle((lh[0], lh[1]), (lk[0], lk[1]), (la[0], la[1])) if (lh and lk and la) else None
        right_knee = calculate_3point_angle((rh[0], rh[1]), (rk[0], rk[1]), (ra[0], ra[1])) if (rh and rk and ra) else None

        left_hip = calculate_3point_angle((ls[0], ls[1]), (lh[0], lh[1]), (lk[0], lk[1])) if (ls and lh and lk) else None
        right_hip = calculate_3point_angle((rs[0], rs[1]), (rh[0], rh[1]), (rk[0], rk[1])) if (rs and rh and rk) else None

        # Prefer side with higher confidence or average available
        valid_knees = [k for k in (left_knee, right_knee) if k is not None]
        valid_hips = [h for h in (left_hip, right_hip) if h is not None]

        if valid_knees:
            primary = float(np.mean(valid_knees))
            secondary = float(np.mean(valid_hips)) if valid_hips else None
            angles["primary_angle"] = round(primary, 1)
            angles["secondary_angle"] = round(secondary, 1) if secondary else None
            angles["angles_detail"] = {
                "knee": angles["primary_angle"],
                "hip": angles["secondary_angle"],
                "left_knee": round(left_knee, 1) if left_knee else None,
                "right_knee": round(right_knee, 1) if right_knee else None
            }
            angles["valid"] = True

    # Exercise 2: Bicep Curl (Elbow flexion)
    elif exercise_type == "bicep_curl":
        ls, le, lw = get_pt(5), get_pt(7), get_pt(9)
        rs, re, rw = get_pt(6), get_pt(8), get_pt(10)

        left_elbow = calculate_3point_angle((ls[0], ls[1]), (le[0], le[1]), (lw[0], lw[1])) if (ls and le and lw) else None
        right_elbow = calculate_3point_angle((rs[0], rs[1]), (re[0], re[1]), (rw[0], rw[1])) if (rs and re and rw) else None

        # Choose the active arm (the one with lower angle / curled arm or higher visibility)
        valid_elbows = []
        if left_elbow is not None:
            valid_elbows.append((left_elbow, le[2] if le else 0, "left"))
        if right_elbow is not None:
            valid_elbows.append((right_elbow, re[2] if re else 0, "right"))

        if valid_elbows:
            # Pick arm with highest joint confidence
            valid_elbows.sort(key=lambda x: x[1], reverse=True)
            active_angle, _, side = valid_elbows[0]
            angles["primary_angle"] = round(active_angle, 1)
            angles["angles_detail"] = {
                "elbow": angles["primary_angle"],
                "active_side": side,
                "left_elbow": round(left_elbow, 1) if left_elbow else None,
                "right_elbow": round(right_elbow, 1) if right_elbow else None
            }
            angles["valid"] = True

    # Exercise 3: Shoulder Press (Shoulder elevation + Elbow extension)
    elif exercise_type == "shoulder_press":
        lh, ls, le, lw = get_pt(11), get_pt(5), get_pt(7), get_pt(9)
        rh, rs, re, rw = get_pt(12), get_pt(6), get_pt(8), get_pt(10)

        l_sh = calculate_3point_angle((lh[0], lh[1]), (ls[0], ls[1]), (le[0], le[1])) if (lh and ls and le) else None
        r_sh = calculate_3point_angle((rh[0], rh[1]), (rs[0], rs[1]), (re[0], re[1])) if (rh and rs and re) else None
        l_el = calculate_3point_angle((ls[0], ls[1]), (le[0], le[1]), (lw[0], lw[1])) if (ls and le and lw) else None
        r_el = calculate_3point_angle((rs[0], rs[1]), (re[0], re[1]), (rw[0], rw[1])) if (rs and re and rw) else None

        valid_sh = [s for s in (l_sh, r_sh) if s is not None]
        valid_el = [e for e in (l_el, r_el) if e is not None]

        if valid_sh:
            angles["primary_angle"] = round(float(np.mean(valid_sh)), 1)
            angles["secondary_angle"] = round(float(np.mean(valid_el)), 1) if valid_el else None
            angles["angles_detail"] = {
                "shoulder_elevation": angles["primary_angle"],
                "elbow": angles["secondary_angle"]
            }
            angles["valid"] = True

    # Exercise 4: Lateral Raise (Arm abduction from hip)
    elif exercise_type == "lateral_raise":
        lh, ls, le = get_pt(11), get_pt(5), get_pt(7)
        rh, rs, re = get_pt(12), get_pt(6), get_pt(8)

        l_abd = calculate_3point_angle((lh[0], lh[1]), (ls[0], ls[1]), (le[0], le[1])) if (lh and ls and le) else None
        r_abd = calculate_3point_angle((rh[0], rh[1]), (rs[0], rs[1]), (re[0], re[1])) if (rh and rs and re) else None

        valid_abd = [a for a in (l_abd, r_abd) if a is not None]
        if valid_abd:
            angles["primary_angle"] = round(float(np.mean(valid_abd)), 1)
            angles["angles_detail"] = {
                "arm_abduction": angles["primary_angle"],
                "left_arm": round(l_abd, 1) if l_abd else None,
                "right_arm": round(r_abd, 1) if r_abd else None
            }
            angles["valid"] = True

    # Exercise 5: Forward Lunge (Front knee & back knee)
    elif exercise_type == "lunge":
        lh, lk, la = get_pt(11), get_pt(13), get_pt(15)
        rh, rk, ra = get_pt(12), get_pt(14), get_pt(16)

        left_knee = calculate_3point_angle((lh[0], lh[1]), (lk[0], lk[1]), (la[0], la[1])) if (lh and lk and la) else None
        right_knee = calculate_3point_angle((rh[0], rh[1]), (rk[0], rk[1]), (ra[0], ra[1])) if (rh and rk and ra) else None

        if left_knee is not None and right_knee is not None:
            # In a lunge, deeper knee is front knee
            front_k = min(left_knee, right_knee)
            back_k = max(left_knee, right_knee)
            angles["primary_angle"] = round(front_k, 1)
            angles["secondary_angle"] = round(back_k, 1)
            angles["angles_detail"] = {"front_knee": angles["primary_angle"], "back_knee": angles["secondary_angle"]}
            angles["valid"] = True
        elif left_knee is not None or right_knee is not None:
            k = left_knee if left_knee is not None else right_knee
            angles["primary_angle"] = round(k, 1)
            angles["angles_detail"] = {"knee": angles["primary_angle"]}
            angles["valid"] = True

    return angles
