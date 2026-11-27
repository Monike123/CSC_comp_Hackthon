"""Supabase database client with auth/consent/analytics and in-memory fallback."""
import os
import uuid
import hmac
import hashlib
import secrets
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
from pathlib import Path
from dotenv import load_dotenv

env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

logger = logging.getLogger("rehabcoach.db")

SUPABASE_URL = os.getenv("SUPABASE_URL", "https://lavmyxgvjxiohidmzcrl.supabase.co")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_KEY") or os.getenv("SUPABASE_ANON_KEY")
AUTH_SECRET = os.getenv("AUTH_SECRET", "rehabcoach-local-dev-secret-change-in-prod")
DB_SCHEMA = os.getenv("SUPABASE_DB_SCHEMA", "rehabcoach")

_supabase_client = None

if SUPABASE_URL and SUPABASE_KEY and SUPABASE_KEY != "placeholder":
    try:
        from supabase import create_client, Client
        _supabase_client: Optional[Client] = create_client(SUPABASE_URL, SUPABASE_KEY)
        logger.info("Connected to Supabase at %s (schema=%s)", SUPABASE_URL, DB_SCHEMA)
    except Exception as e:
        logger.warning("Failed to initialize Supabase client: %s. Using in-memory store.", e)
        _supabase_client = None


def _tbl(table_name: str):
    """Target dedicated Postgres schema (`rehabcoach`) isolated from shared public.* tables."""
    if _supabase_client is None:
        return None
    return _supabase_client.schema(DB_SCHEMA).table(table_name)

_MEM_PATIENTS: Dict[str, Dict[str, Any]] = {}
_MEM_SESSIONS: Dict[str, Dict[str, Any]] = {}
_MEM_RECORDS: List[Dict[str, Any]] = []
_MEM_PLANS: Dict[str, Dict[str, Any]] = {}
_MEM_TASKS: Dict[str, Dict[str, Any]] = {}


def is_connected() -> bool:
    return _supabase_client is not None


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _hash_password(password: str, salt: Optional[str] = None) -> str:
    salt_val = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt_val.encode("utf-8"), 120_000)
    return f"{salt_val}${dk.hex()}"


def _verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt_val, hex_digest = stored_hash.split("$", 1)
        candidate = _hash_password(password, salt_val).split("$", 1)[1]
        return hmac.compare_digest(candidate, hex_digest)
    except Exception:
        return False


def _sign_token(user_id: str, email: str) -> str:
    msg = f"{user_id}:{email}".encode("utf-8")
    sig = hmac.new(AUTH_SECRET.encode("utf-8"), msg, hashlib.sha256).hexdigest()
    return f"{user_id}.{sig}"


def _sanitize_patient(row: Dict[str, Any]) -> Dict[str, Any]:
    return {k: v for k, v in row.items() if k != "password_hash"}


def signup_patient(
    email: str,
    password: str,
    full_name: str,
    is_18_plus: bool,
    consent_accepted: bool,
) -> Dict[str, Any]:
    """Register patient directly in Supabase rehab_patients (bypasses broken SMTP confirmation)."""
    if not is_18_plus:
        raise ValueError("You must confirm you are 18 years of age or older.")
    if not consent_accepted:
        raise ValueError("Privacy Policy, Terms & Conditions, and Tele-Rehab Consent are required.")

    clean_email = email.strip().lower()
    now = _utc_now()
    row = {
        "id": str(uuid.uuid4()),
        "email": clean_email,
        "full_name": full_name.strip() or "Patient",
        "password_hash": _hash_password(password),
        "is_18_plus": True,
        "privacy_accepted_at": now,
        "terms_accepted_at": now,
        "consent_accepted_at": now,
        "consent_version": "v1.0",
        "condition_focus": "General Mobility",
        "affected_side": "Bilateral",
        "post_op_precaution": "None",
        "baseline_pain": 2,
        "onboarding_completed": False,
        "created_at": now,
    }

    if _supabase_client:
        try:
            existing = _tbl("rehab_patients").select("id").eq("email", clean_email).limit(1).execute().data or []
            if existing:
                raise ValueError("An account with this email already exists. Please sign in.")
            res = _tbl("rehab_patients").insert(row).execute()
            created = res.data[0] if res.data else row
            return {"patient": _sanitize_patient(created), "token": _sign_token(created["id"], clean_email)}
        except ValueError:
            raise
        except Exception as e:
            logger.warning("Supabase signup failed (%s); falling back to memory.", e)

    if any(p["email"] == clean_email for p in _MEM_PATIENTS.values()):
        raise ValueError("An account with this email already exists. Please sign in.")
    _MEM_PATIENTS[row["id"]] = row
    return {"patient": _sanitize_patient(row), "token": _sign_token(row["id"], clean_email)}


def login_patient(email: str, password: str) -> Dict[str, Any]:
    """Authenticate patient credentials via PBKDF2-SHA256 verification."""
    clean_email = email.strip().lower()
    if _supabase_client:
        try:
            rows = _tbl("rehab_patients").select("*").eq("email", clean_email).limit(1).execute().data or []
            if rows and _verify_password(password, rows[0]["password_hash"]):
                p = rows[0]
                return {"patient": _sanitize_patient(p), "token": _sign_token(p["id"], clean_email)}
            if rows:
                raise ValueError("Invalid email or password.")
        except ValueError:
            raise
        except Exception as e:
            logger.warning("Supabase login lookup failed (%s); checking memory.", e)

    for p in _MEM_PATIENTS.values():
        if p["email"] == clean_email:
            if _verify_password(password, p["password_hash"]):
                return {"patient": _sanitize_patient(p), "token": _sign_token(p["id"], clean_email)}
            raise ValueError("Invalid email or password.")
    raise ValueError("Invalid email or password.")


def get_patient_profile(user_id: str) -> Optional[Dict[str, Any]]:
    if _supabase_client:
        try:
            rows = _tbl("rehab_patients").select("*").eq("id", user_id).limit(1).execute().data or []
            if rows:
                return _sanitize_patient(rows[0])
        except Exception:
            pass
    p = _MEM_PATIENTS.get(user_id)
    return _sanitize_patient(p) if p else None


def update_patient_onboarding(
    user_id: str,
    condition_focus: str,
    affected_side: str,
    post_op_precaution: str,
    baseline_pain: int,
) -> Dict[str, Any]:
    """Persist clinical onboarding baseline and auto-tailor initial session plan."""
    updates = {
        "condition_focus": condition_focus,
        "affected_side": affected_side,
        "post_op_precaution": post_op_precaution,
        "baseline_pain": max(0, min(10, int(baseline_pain))),
        "onboarding_completed": True,
    }
    updated = {"id": user_id, **updates}

    if _supabase_client:
        try:
            res = _tbl("rehab_patients").update(updates).eq("id", user_id).execute()
            if res.data:
                updated = _sanitize_patient(res.data[0])
        except Exception as e:
            logger.warning("Supabase onboarding update failed (%s)", e)

    if user_id in _MEM_PATIENTS:
        _MEM_PATIENTS[user_id].update(updates)
        updated = _sanitize_patient(_MEM_PATIENTS[user_id])

    # Ensure user gets tailored plan matching focus
    focus_lower = condition_focus.lower()
    if "knee" in focus_lower or "acl" in focus_lower or "lower" in focus_lower:
        starter_tasks = [
            {"exercise_id": "squat", "target_sets": 3, "target_reps": 10, "scheduled_day": "Today"},
            {"exercise_id": "knee_extension", "target_sets": 3, "target_reps": 10, "scheduled_day": "Today"},
            {"exercise_id": "hip_abduction", "target_sets": 2, "target_reps": 10, "scheduled_day": "Today"},
        ]
    elif "shoulder" in focus_lower or "upper" in focus_lower:
        starter_tasks = [
            {"exercise_id": "shoulder_press", "target_sets": 3, "target_reps": 10, "scheduled_day": "Today"},
            {"exercise_id": "lateral_raise", "target_sets": 3, "target_reps": 10, "scheduled_day": "Today"},
            {"exercise_id": "bicep_curl", "target_sets": 2, "target_reps": 12, "scheduled_day": "Today"},
        ]
    else:
        starter_tasks = [
            {"exercise_id": "sit_to_stand", "target_sets": 2, "target_reps": 10, "scheduled_day": "Today"},
            {"exercise_id": "trunk_flexion", "target_sets": 2, "target_reps": 8, "scheduled_day": "Today"},
            {"exercise_id": "calf_raise", "target_sets": 2, "target_reps": 12, "scheduled_day": "Today"},
        ]

    create_rehab_plan(
        user_id=user_id,
        title=f"{condition_focus} Protocol",
        condition_focus=f"{condition_focus} ({affected_side})",
        tasks=starter_tasks,
    )
    return updated


def update_patient_settings(
    user_id: str,
    full_name: Optional[str] = None,
    condition_focus: Optional[str] = None,
    affected_side: Optional[str] = None,
    post_op_precaution: Optional[str] = None,
    baseline_pain: Optional[int] = None,
) -> Dict[str, Any]:
    """Update patient clinical/profile preferences without duplicating rehab plans."""
    updates: Dict[str, Any] = {}
    if full_name is not None and full_name.strip():
        updates["full_name"] = full_name.strip()
    if condition_focus is not None:
        updates["condition_focus"] = condition_focus
    if affected_side is not None:
        updates["affected_side"] = affected_side
    if post_op_precaution is not None:
        updates["post_op_precaution"] = post_op_precaution
    if baseline_pain is not None:
        updates["baseline_pain"] = max(0, min(10, int(baseline_pain)))

    updated: Dict[str, Any] = {"id": user_id, **updates}
    if _supabase_client and updates:
        try:
            res = _tbl("rehab_patients").update(updates).eq("id", user_id).execute()
            if res.data:
                updated = _sanitize_patient(res.data[0])
        except Exception as e:
            logger.warning("Supabase settings update failed (%s)", e)

    if user_id in _MEM_PATIENTS and updates:
        _MEM_PATIENTS[user_id].update(updates)
        updated = _sanitize_patient(_MEM_PATIENTS[user_id])

    return updated


def create_session(
    exercise_name: str,
    user_id: Optional[str] = None,
    plan_task_id: Optional[str] = None,
) -> str:
    session_id = str(uuid.uuid4())
    data: Dict[str, Any] = {
        "id": session_id,
        "user_id": user_id or "anonymous-user",
        "exercise_name": exercise_name,
        "started_at": _utc_now(),
        "status": "active",
        "total_reps": 0,
        "average_score": 0.0,
    }
    if plan_task_id:
        data["plan_task_id"] = plan_task_id

    if _supabase_client:
        try:
            _tbl("sessions").insert(data).execute()
            return session_id
        except Exception as e:
            logger.warning("Supabase insert session failed (%s); fallback to memory.", e)

    _MEM_SESSIONS[session_id] = data
    return session_id


def save_rep_record(
    session_id: str,
    rep_number: int,
    score: float,
    min_angle: Optional[float] = None,
    max_angle: Optional[float] = None,
    feedback_summary: str = "",
    compensations: Optional[List[str]] = None,
) -> bool:
    record_data = {
        "id": str(uuid.uuid4()),
        "session_id": session_id,
        "rep_number": rep_number,
        "score": score,
        "min_angle": min_angle,
        "max_angle": max_angle,
        "feedback_summary": feedback_summary,
        "compensation_flags": compensations or [],
        "created_at": _utc_now(),
    }

    if _supabase_client:
        try:
            _tbl("exercise_records").insert(record_data).execute()
            recs = _tbl("exercise_records").select("score").eq("session_id", session_id).execute().data or []
            scores = [float(r["score"]) for r in recs if r.get("score") is not None]
            avg_score = round(sum(scores) / len(scores), 1) if scores else float(score)
            _tbl("sessions").update(
                {"total_reps": rep_number, "average_score": avg_score}
            ).eq("id", session_id).execute()
            return True
        except Exception as e:
            logger.warning("Supabase rep record insert failed (%s); fallback to memory.", e)

    _MEM_RECORDS.append(record_data)
    if session_id in _MEM_SESSIONS:
        sess_scores = [float(r["score"]) for r in _MEM_RECORDS if r.get("session_id") == session_id]
        _MEM_SESSIONS[session_id]["total_reps"] = rep_number
        _MEM_SESSIONS[session_id]["average_score"] = round(sum(sess_scores) / max(1, len(sess_scores)), 1)
    return True


def get_recent_sessions(limit: int = 20, user_id: Optional[str] = None) -> List[Dict[str, Any]]:
    if _supabase_client:
        try:
            q = _tbl("sessions").select("*").order("started_at", desc=True).limit(limit)
            if user_id:
                q = q.eq("user_id", user_id)
            return q.execute().data or []
        except Exception as e:
            logger.warning("Supabase get sessions failed (%s); returning memory sessions.", e)

    sessions_list = list(_MEM_SESSIONS.values())
    if user_id:
        sessions_list = [s for s in sessions_list if s.get("user_id") == user_id]
    sessions_list.sort(key=lambda s: s.get("started_at", ""), reverse=True)
    return sessions_list[:limit]


def get_session(session_id: str) -> Optional[Dict[str, Any]]:
    if _supabase_client:
        try:
            session_rows = _tbl("sessions").select("*").eq("id", session_id).limit(1).execute().data or []
            if not session_rows:
                return None
            session = session_rows[0]
            records_res = (
                _tbl("exercise_records")
                .select("*")
                .eq("session_id", session_id)
                .order("rep_number", desc=False)
                .execute()
            )
            session["records"] = records_res.data or []
            return session
        except Exception as e:
            logger.warning("Supabase get_session failed (%s); falling back to memory.", e)

    session = _MEM_SESSIONS.get(session_id)
    if not session:
        return None
    records = [r for r in _MEM_RECORDS if r.get("session_id") == session_id]
    records.sort(key=lambda r: r.get("rep_number", 0))
    return {**session, "records": records}


def end_session(session_id: str) -> bool:
    ended_at = _utc_now()
    if _supabase_client:
        try:
            _tbl("sessions").update(
                {"ended_at": ended_at, "status": "completed"}
            ).eq("id", session_id).execute()
            return True
        except Exception as e:
            logger.warning("Supabase end_session failed (%s); falling back to memory.", e)

    session = _MEM_SESSIONS.get(session_id)
    if not session:
        return False
    session["ended_at"] = ended_at
    session["status"] = "completed"
    return True


def get_exercises() -> List[Dict[str, Any]]:
    if _supabase_client:
        try:
            res = _tbl("exercises").select("*").execute()
            if res.data:
                return res.data
        except Exception as e:
            logger.warning("Supabase get_exercises failed (%s); falling back to local file.", e)

    try:
        import json
        defs_path = Path(__file__).resolve().parent.parent / "exercises" / "definitions.json"
        with open(defs_path, "r", encoding="utf-8") as f:
            defs = json.load(f)
        return [
            {
                "id": ex_id,
                "name": cfg.get("name", ex_id),
                "tier": cfg.get("tier", "core"),
                "kinetic_chain": cfg.get("kinetic_chain", "CKC"),
                "cardinal_plane": cfg.get("cardinal_plane", "Sagittal"),
                "description": cfg.get("precautions", ""),
                "target_joints": cfg.get("target_joints", {}),
            }
            for ex_id, cfg in defs.items()
        ]
    except Exception:
        return []


def create_rehab_plan(
    user_id: str,
    title: str,
    condition_focus: str,
    tasks: List[Dict[str, Any]],
) -> Dict[str, Any]:
    plan_id = str(uuid.uuid4())
    plan_row = {
        "id": plan_id,
        "user_id": user_id or "anonymous-user",
        "title": title,
        "condition_focus": condition_focus or "General Mobility",
        "created_at": _utc_now(),
    }
    task_rows = [
        {
            "id": str(uuid.uuid4()),
            "plan_id": plan_id,
            "exercise_id": t["exercise_id"],
            "target_sets": int(t.get("target_sets", 3)),
            "target_reps": int(t.get("target_reps", 10)),
            "completed_reps": 0,
            "is_completed": False,
            "scheduled_day": t.get("scheduled_day", "Today"),
        }
        for t in tasks
    ]

    if _supabase_client:
        try:
            _tbl("rehab_plans").insert(plan_row).execute()
            if task_rows:
                _tbl("plan_tasks").insert(task_rows).execute()
            return {**plan_row, "tasks": task_rows}
        except Exception as e:
            logger.warning("Supabase create_rehab_plan failed (%s); fallback to memory.", e)

    _MEM_PLANS[plan_id] = plan_row
    for t in task_rows:
        _MEM_TASKS[t["id"]] = t
    return {**plan_row, "tasks": task_rows}


def get_plans_for_user(user_id: Optional[str] = None) -> List[Dict[str, Any]]:
    uid = user_id or "anonymous-user"
    if _supabase_client:
        try:
            plans = (
                _tbl("rehab_plans")
                .select("*")
                .eq("user_id", uid)
                .order("created_at", desc=True)
                .execute()
                .data
                or []
            )
            if not plans:
                starter = create_rehab_plan(
                    user_id=uid,
                    title="Core Clinical Starter Plan",
                    condition_focus="Full-Body ROM & Symmetry",
                    tasks=[
                        {"exercise_id": "squat", "target_sets": 2, "target_reps": 8, "scheduled_day": "Today"},
                        {"exercise_id": "bicep_curl", "target_sets": 2, "target_reps": 10, "scheduled_day": "Today"},
                        {"exercise_id": "shoulder_press", "target_sets": 2, "target_reps": 8, "scheduled_day": "Today"},
                    ],
                )
                return [starter]

            plan_ids = [p["id"] for p in plans]
            tasks = (
                _tbl("plan_tasks")
                .select("*")
                .in_("plan_id", plan_ids)
                .order("created_at", desc=False)
                .execute()
                .data
                or []
            )
            by_plan: Dict[str, List[Dict[str, Any]]] = {}
            for t in tasks:
                by_plan.setdefault(t["plan_id"], []).append(t)
            return [{**p, "tasks": by_plan.get(p["id"], [])} for p in plans]
        except Exception as e:
            logger.warning("Supabase get_plans_for_user failed (%s); falling back to memory.", e)

    plans = [p for p in _MEM_PLANS.values() if p.get("user_id") == uid]
    if not plans:
        starter = create_rehab_plan(
            user_id=uid,
            title="Core Clinical Starter Plan",
            condition_focus="Full-Body ROM & Symmetry",
            tasks=[
                {"exercise_id": "squat", "target_sets": 2, "target_reps": 8, "scheduled_day": "Today"},
                {"exercise_id": "bicep_curl", "target_sets": 2, "target_reps": 10, "scheduled_day": "Today"},
                {"exercise_id": "shoulder_press", "target_sets": 2, "target_reps": 8, "scheduled_day": "Today"},
            ],
        )
        return [starter]
    plans.sort(key=lambda p: p.get("created_at", ""), reverse=True)
    return [{**p, "tasks": [t for t in _MEM_TASKS.values() if t["plan_id"] == p["id"]]} for p in plans]


def increment_task_progress(task_id: str, reps_delta: int = 1) -> Optional[Dict[str, Any]]:
    if _supabase_client:
        try:
            rows = _tbl("plan_tasks").select("*").eq("id", task_id).limit(1).execute().data or []
            if rows:
                task = rows[0]
                new_reps = int(task.get("completed_reps", 0)) + reps_delta
                completed = new_reps >= int(task.get("target_reps", 10))
                res = (
                    _tbl("plan_tasks")
                    .update({"completed_reps": new_reps, "is_completed": completed})
                    .eq("id", task_id)
                    .execute()
                )
                return res.data[0] if res.data else {**task, "completed_reps": new_reps, "is_completed": completed}
        except Exception as e:
            logger.warning("Supabase increment_task_progress failed (%s); falling back to memory.", e)

    task = _MEM_TASKS.get(task_id)
    if not task:
        return None
    task["completed_reps"] = int(task.get("completed_reps", 0)) + reps_delta
    task["is_completed"] = task["completed_reps"] >= int(task.get("target_reps", 10))
    return task


def get_analytics_summary(user_id: Optional[str] = None, exercise_name: Optional[str] = None) -> Dict[str, Any]:
    """Compute per-session and per-exercise clinical telemetry analytics."""
    sessions = get_recent_sessions(limit=50, user_id=user_id)
    if exercise_name and exercise_name != "all":
        filtered_sessions = [s for s in sessions if s.get("exercise_name") == exercise_name]
    else:
        filtered_sessions = sessions

    session_ids = [s["id"] for s in filtered_sessions]
    records: List[Dict[str, Any]] = []
    if _supabase_client and session_ids:
        try:
            records = (
                _tbl("exercise_records")
                .select("*")
                .in_("session_id", session_ids[:25])
                .order("created_at", desc=False)
                .execute()
                .data
                or []
            )
        except Exception:
            pass
    if not records and session_ids:
        records = [r for r in _MEM_RECORDS if r.get("session_id") in set(session_ids)]

    by_exercise: Dict[str, Dict[str, Any]] = {}
    for s in sessions:
        ex = s.get("exercise_name", "unknown")
        entry = by_exercise.setdefault(
            ex, {"exercise_name": ex, "sessions": 0, "total_reps": 0, "scores": [], "best_score": 0.0}
        )
        entry["sessions"] += 1
        entry["total_reps"] += int(s.get("total_reps") or 0)
        sc = float(s.get("average_score") or 0.0)
        if sc > 0:
            entry["scores"].append(sc)
            entry["best_score"] = max(entry["best_score"], sc)

    exercise_breakdown = []
    for ex, d in by_exercise.items():
        avg_sc = round(sum(d["scores"]) / len(d["scores"]), 1) if d["scores"] else 0.0
        exercise_breakdown.append({
            "exercise_name": ex,
            "sessions": d["sessions"],
            "total_reps": d["total_reps"],
            "average_score": avg_sc,
            "best_score": round(d["best_score"], 1),
        })

    comp_counts: Dict[str, int] = {}
    min_angles: List[float] = []
    max_angles: List[float] = []
    for r in records:
        if r.get("min_angle") is not None:
            min_angles.append(float(r["min_angle"]))
        if r.get("max_angle") is not None:
            max_angles.append(float(r["max_angle"]))
        for flag in (r.get("compensation_flags") or []):
            comp_counts[flag] = comp_counts.get(flag, 0) + 1

    return {
        "session_count": len(filtered_sessions),
        "total_reps": sum(int(s.get("total_reps") or 0) for s in filtered_sessions),
        "mean_score": round(
            sum(float(s.get("average_score") or 0.0) for s in filtered_sessions if float(s.get("average_score") or 0.0) > 0)
            / max(1, sum(1 for s in filtered_sessions if float(s.get("average_score") or 0.0) > 0)),
            1,
        ),
        "rom_min_avg": round(sum(min_angles) / len(min_angles), 1) if min_angles else None,
        "rom_max_avg": round(sum(max_angles) / len(max_angles), 1) if max_angles else None,
        "compensation_counts": comp_counts,
        "exercise_breakdown": exercise_breakdown,
        "sessions": filtered_sessions[:12],
    }
