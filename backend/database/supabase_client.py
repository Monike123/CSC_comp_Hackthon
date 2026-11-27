"""Supabase database client with graceful in-memory fallback for high reliability."""
import os
import uuid
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime
from pathlib import Path
from dotenv import load_dotenv

env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

logger = logging.getLogger("rehabcoach.db")

# Read credentials from environment
SUPABASE_URL = os.getenv("SUPABASE_URL", "https://lavmyxgvjxiohidmzcrl.supabase.co")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_KEY") or os.getenv("SUPABASE_ANON_KEY")

_supabase_client = None

if SUPABASE_URL and SUPABASE_KEY and SUPABASE_KEY != "placeholder":
    try:
        from supabase import create_client, Client
        _supabase_client: Optional[Client] = create_client(SUPABASE_URL, SUPABASE_KEY)
        logger.info("Connected to Supabase at %s", SUPABASE_URL)
    except Exception as e:
        logger.warning("Failed to initialize Supabase client: %s. Using in-memory store.", e)
        _supabase_client = None
else:
    logger.info("Supabase credentials not configured yet. Operating in standalone in-memory mode.")

# In-memory fallback stores (survives process lifetime if DB is unreachable)
_MEM_SESSIONS: Dict[str, Dict[str, Any]] = {}
_MEM_RECORDS: List[Dict[str, Any]] = []


def is_connected() -> bool:
    return _supabase_client is not None


def create_session(exercise_name: str, user_id: Optional[str] = None) -> str:
    """Create a new training session record. Returns session UUID string."""
    session_id = str(uuid.uuid4())
    started_at = datetime.utcnow().isoformat()
    uid = user_id or "anonymous-user"

    data = {
        "id": session_id,
        "user_id": uid,
        "exercise_name": exercise_name,
        "started_at": started_at,
        "total_reps": 0,
        "average_score": 0.0
    }

    if _supabase_client:
        try:
            _supabase_client.table("sessions").insert(data).execute()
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
    feedback_summary: str = ""
) -> bool:
    """Record a completed repetition. Non-blocking; fails gracefully to memory."""
    completed_at = datetime.utcnow().isoformat()
    record_data = {
        "id": str(uuid.uuid4()),
        "session_id": session_id,
        "rep_number": rep_number,
        "score": score,
        "min_angle": min_angle,
        "max_angle": max_angle,
        "feedback_summary": feedback_summary,
        "created_at": completed_at
    }

    if _supabase_client:
        try:
            _supabase_client.table("exercise_records").insert(record_data).execute()
            # Also update session total_reps count
            _supabase_client.table("sessions").update({
                "total_reps": rep_number
            }).eq("id", session_id).execute()
            return True
        except Exception as e:
            logger.warning("Supabase rep record insert failed (%s); fallback to memory.", e)

    _MEM_RECORDS.append(record_data)
    if session_id in _MEM_SESSIONS:
        _MEM_SESSIONS[session_id]["total_reps"] = rep_number
    return True


def get_recent_sessions(limit: int = 10) -> List[Dict[str, Any]]:
    """Retrieve recent coaching sessions with rep counts."""
    if _supabase_client:
        try:
            res = _supabase_client.table("sessions").select("*").order("started_at", desc=True).limit(limit).execute()
            return res.data or []
        except Exception as e:
            logger.warning("Supabase get sessions failed (%s); returning memory sessions.", e)

    sessions_list = list(_MEM_SESSIONS.values())
    sessions_list.sort(key=lambda s: s.get("started_at", ""), reverse=True)
    return sessions_list[:limit]
