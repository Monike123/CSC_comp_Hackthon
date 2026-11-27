"""3-point joint angle calculation with clamped arccos and 10 clinical exercise extractors."""
import numpy as np
from typing import Dict, Any, Tuple, Optional, List


def calculate_3point_angle(
    a: Tuple[float, float],
    b: Tuple[float, float],
    c: Tuple[float, float]
) -> float:
    """Calculate 2D joint angle at vertex b formed by a-b-c in degrees [0, 180]."""
    va = np.array([a[0] - b[0], a[1] - b[1]], dtype=np.float64)
    vc = np.array([c[0] - b[0], c[1] - b[1]], dtype=np.float64)
    norm_va = np.linalg.norm(va)
    norm_vc = np.linalg.norm(vc)
    if norm_va < 1e-6 or norm_vc < 1e-6:
        return 0.0
    cosine = np.dot(va, vc) / (norm_va * norm_vc)
    return float(np.degrees(np.arccos(np.clip(cosine, -1.0, 1.0))))


def extract_exercise_angles(
    exercise_type: str,
    keypoints_by_id: Dict[int, Dict[str, Any]],
    min_conf: float = 0.4
) -> Dict[str, Any]:
    """Extract primary angle, secondary angle, and compensation flags across all 10 modules."""
    def get_pt(idx: int) -> Optional[Tuple[float, float, float]]:
        k = keypoints_by_id.get(idx)
        if k is None or k["conf"] < min_conf:
            return None
        return (k["x"], k["y"], k["conf"])

    def joint_angle(i1: int, i2: int, i3: int) -> Optional[float]:
        p1, p2, p3 = get_pt(i1), get_pt(i2), get_pt(i3)
        if not (p1 and p2 and p3):
            return None
        return calculate_3point_angle((p1[0], p1[1]), (p2[0], p2[1]), (p3[0], p3[1]))

    angles: Dict[str, Any] = {
        "primary_angle": None,
        "secondary_angle": None,
        "angles_detail": {},
        "compensations": [],
        "valid": False,
    }
    compensations: List[str] = []

    if exercise_type in ("squat", "knee_extension", "calf_raise", "sit_to_stand"):
        lk, rk = joint_angle(11, 13, 15), joint_angle(12, 14, 16)
        lh, rh = joint_angle(5, 11, 13), joint_angle(6, 12, 14)
        valid_knees = [k for k in (lk, rk) if k is not None]
        valid_hips = [h for h in (lh, rh) if h is not None]

        if valid_knees:
            if exercise_type == "knee_extension":
                # Choose more extended leg
                primary = float(max(valid_knees))
            else:
                primary = float(np.mean(valid_knees))
            secondary = float(np.mean(valid_hips)) if valid_hips else None
            if lk is not None and rk is not None and abs(lk - rk) > 15.0:
                compensations.append("bilateral_asymmetry")
            if secondary is not None and secondary < 65.0 and exercise_type in ("squat", "sit_to_stand"):
                compensations.append("excessive_trunk_lean")
            angles.update({
                "primary_angle": round(primary, 1),
                "secondary_angle": round(secondary, 1) if secondary is not None else None,
                "angles_detail": {"knee": round(primary, 1), "hip": round(secondary, 1) if secondary else None},
                "compensations": compensations,
                "valid": True,
            })

    elif exercise_type == "bicep_curl":
        le, re = joint_angle(5, 7, 9), joint_angle(6, 8, 10)
        candidates = []
        if le is not None:
            p7 = get_pt(7)
            candidates.append((le, p7[2] if p7 else 0.5, "left"))
        if re is not None:
            p8 = get_pt(8)
            candidates.append((re, p8[2] if p8 else 0.5, "right"))
        if candidates:
            candidates.sort(key=lambda x: x[1], reverse=True)
            primary, _, side = candidates[0]
            angles.update({
                "primary_angle": round(primary, 1),
                "angles_detail": {"elbow": round(primary, 1), "active_side": side},
                "compensations": compensations,
                "valid": True,
            })

    elif exercise_type == "shoulder_press":
        l_sh, r_sh = joint_angle(11, 5, 7), joint_angle(12, 6, 8)
        l_el, r_el = joint_angle(5, 7, 9), joint_angle(6, 8, 10)
        v_sh = [s for s in (l_sh, r_sh) if s is not None]
        v_el = [e for e in (l_el, r_el) if e is not None]
        if v_sh:
            if l_sh is not None and r_sh is not None and abs(l_sh - r_sh) > 15.0:
                compensations.append("shoulder_asymmetry")
            primary = float(np.mean(v_sh))
            secondary = float(np.mean(v_el)) if v_el else None
            angles.update({
                "primary_angle": round(primary, 1),
                "secondary_angle": round(secondary, 1) if secondary is not None else None,
                "angles_detail": {"shoulder_elevation": round(primary, 1), "elbow": round(secondary, 1) if secondary else None},
                "compensations": compensations,
                "valid": True,
            })

    elif exercise_type == "lateral_raise":
        l_abd, r_abd = joint_angle(11, 5, 7), joint_angle(12, 6, 8)
        v_abd = [a for a in (l_abd, r_abd) if a is not None]
        if v_abd:
            if l_abd is not None and r_abd is not None and abs(l_abd - r_abd) > 15.0:
                compensations.append("shoulder_shrug_asymmetry")
            primary = float(np.mean(v_abd))
            angles.update({
                "primary_angle": round(primary, 1),
                "angles_detail": {"arm_abduction": round(primary, 1)},
                "compensations": compensations,
                "valid": True,
            })

    elif exercise_type == "lunge":
        lk, rk = joint_angle(11, 13, 15), joint_angle(12, 14, 16)
        if lk is not None and rk is not None:
            front_k, back_k = min(lk, rk), max(lk, rk)
            angles.update({
                "primary_angle": round(front_k, 1),
                "secondary_angle": round(back_k, 1),
                "angles_detail": {"front_knee": round(front_k, 1), "back_knee": round(back_k, 1)},
                "compensations": compensations,
                "valid": True,
            })
        elif lk is not None or rk is not None:
            k = lk if lk is not None else rk
            angles.update({"primary_angle": round(k, 1), "angles_detail": {"knee": round(k, 1)}, "valid": True})

    elif exercise_type == "hip_abduction":
        # Angle between contralateral hip -> stance hip -> lifted ankle relative to vertical midline
        lh_pt, rh_pt = get_pt(11), get_pt(12)
        la_pt, ra_pt = get_pt(15), get_pt(16)
        abductions: List[float] = []
        if lh_pt and rh_pt and la_pt:
            ang_l = calculate_3point_angle((lh_pt[0], lh_pt[1] + 100.0), (lh_pt[0], lh_pt[1]), (la_pt[0], la_pt[1]))
            abductions.append(ang_l)
        if lh_pt and rh_pt and ra_pt:
            ang_r = calculate_3point_angle((rh_pt[0], rh_pt[1] + 100.0), (rh_pt[0], rh_pt[1]), (ra_pt[0], ra_pt[1]))
            abductions.append(ang_r)
        lh_trunk, rh_trunk = joint_angle(5, 11, 13), joint_angle(6, 12, 14)
        v_tr = [t for t in (lh_trunk, rh_trunk) if t is not None]
        if abductions:
            primary = float(max(abductions))
            secondary = float(np.mean(v_tr)) if v_tr else None
            if secondary is not None and secondary < 160.0:
                compensations.append("trendelenburg_trunk_lean")
            angles.update({
                "primary_angle": round(primary, 1),
                "secondary_angle": round(secondary, 1) if secondary is not None else None,
                "angles_detail": {"hip_abduction": round(primary, 1), "trunk_tilt": round(secondary, 1) if secondary else None},
                "compensations": compensations,
                "valid": True,
            })

    elif exercise_type == "trunk_flexion":
        lh, rh = joint_angle(5, 11, 13), joint_angle(6, 12, 14)
        lk, rk = joint_angle(11, 13, 15), joint_angle(12, 14, 16)
        v_h = [h for h in (lh, rh) if h is not None]
        v_k = [k for k in (lk, rk) if k is not None]
        if v_h:
            primary = float(np.mean(v_h))
            secondary = float(np.mean(v_k)) if v_k else None
            if primary < 85.0:
                compensations.append("excessive_lumbar_flexion")
            angles.update({
                "primary_angle": round(primary, 1),
                "secondary_angle": round(secondary, 1) if secondary is not None else None,
                "angles_detail": {"hip_hinge": round(primary, 1), "knee": round(secondary, 1) if secondary else None},
                "compensations": compensations,
                "valid": True,
            })

    return angles
