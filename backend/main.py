"""FastAPI production entrypoint for RehabCoach.AI with YOLOv8n-pose inference."""
import os
import time
from typing import Dict, Any, Optional
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv

load_dotenv()

from models.yolo_pose import get_pose_estimator
from models.angle_calculator import extract_exercise_angles
from models.scorer import score_frame_angle, RepCounter
from models.feedback import generate_feedback
from database import supabase_client

app = FastAPI(
    title="RehabCoach.AI Vision API",
    version="1.0.0",
    description="Real-time biomechanics feedback engine powered by YOLOv8n-pose"
)

# CORS configuration
allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
origins = [o.strip() for o in allowed_origins_env.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=r"https://.*\.vercel\.app",  # Support all Vercel preview & production URLs
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pre-initialize pose estimator singleton
try:
    estimator = get_pose_estimator()
except Exception as e:
    print(f"Warning: Model pre-load deferred: {e}")
    estimator = None

# Request / Response Schemas
class AnalyzeRequest(BaseModel):
    image: str = Field(..., description="Base64 encoded JPEG or PNG frame")
    exercise_type: str = Field("squat", description="squat, bicep_curl, shoulder_press, lateral_raise, lunge")
    session_id: Optional[str] = Field(None, description="Optional active session UUID")
    rep_counter_state: Optional[Dict[str, Any]] = Field(None, description="Client-persisted rep counter state")

class CreateSessionRequest(BaseModel):
    exercise_name: str = Field("squat", description="Exercise identifier")
    user_id: Optional[str] = Field(None, description="User identifier")

# Simple in-memory rate limiting (15 requests per second per IP)
_RATE_LIMITS: Dict[str, list] = {}

@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    # Enforce 2 MB max body payload limit to protect against oversized base64 frames
    content_length = request.headers.get("content-length")
    if content_length and int(content_length) > 2 * 1024 * 1024:
        return Response(content="Payload exceeds 2MB limit", status_code=413)

    client_ip = request.client.host if request.client else "unknown"
    now = time.time()
    history = _RATE_LIMITS.setdefault(client_ip, [])
    # Keep timestamps within the last 1.0s
    history = [t for t in history if now - t < 1.0]
    _RATE_LIMITS[client_ip] = history

    if len(history) >= 20:  # Allow up to 20 fps burst per client
        return Response(content="Rate limit exceeded (max 20 req/s)", status_code=429)

    history.append(now)
    response = await call_next(request)
    return response


@app.get("/health")
def health_check():
    """Healthcheck endpoint for Render and uptime monitors."""
    return {
        "status": "healthy",
        "service": "RehabCoach.AI Vision Engine",
        "model_loaded": estimator is not None and estimator.is_loaded,
        "database_connected": supabase_client.is_connected(),
        "timestamp": time.time()
    }


@app.post("/api/v1/sessions")
def create_new_session(req: CreateSessionRequest):
    """Start a new coaching session."""
    session_id = supabase_client.create_session(
        exercise_name=req.exercise_name,
        user_id=req.user_id
    )
    return {"session_id": session_id, "status": "active"}


@app.get("/api/v1/sessions")
def list_recent_sessions(limit: int = 10):
    """List recent sessions for progress history."""
    sessions = supabase_client.get_recent_sessions(limit=limit)
    return {"sessions": sessions}


@app.post("/api/v1/analyze")
def analyze_frame(req: AnalyzeRequest):
    """
    Core analysis endpoint:
    Processes single base64 frame, detects 17 COCO keypoints, computes joint angles,
    evaluates clinical form score, updates hysteresis repetition counter, and generates KP feedback.
    """
    global estimator
    if estimator is None:
        estimator = get_pose_estimator()

    # 1. Pose Estimation
    try:
        pose_result = estimator.estimate(req.image, min_conf=0.4)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Image decoding or pose inference failed: {str(e)}")

    detected = pose_result["detected"]
    keypoints = pose_result["keypoints"]
    keypoints_by_id = pose_result["keypoints_by_id"]
    image_shape = pose_result["image_shape"]

    if not detected:
        return {
            "detected": False,
            "keypoints": [],
            "angles": {},
            "score": 0.0,
            "feedback": "Step into camera frame so your full body is visible.",
            "feedback_severity": "warning",
            "rep_count": req.rep_counter_state.get("rep_count", 0) if req.rep_counter_state else 0,
            "rep_completed": False,
            "rep_score": None,
            "rep_counter_state": req.rep_counter_state or {},
            "image_shape": image_shape
        }

    # 2. Angle Calculation
    angles = extract_exercise_angles(req.exercise_type, keypoints_by_id, min_conf=0.4)
    primary_angle = angles.get("primary_angle")
    secondary_angle = angles.get("secondary_angle")

    # 3. Form Scoring
    score, score_meta = score_frame_angle(req.exercise_type, primary_angle, secondary_angle)

    # 4. Repetition Counter (Hysteresis state machine)
    counter = RepCounter(req.exercise_type, req.rep_counter_state)
    rep_completed, rep_score = counter.update(primary_angle, score)
    updated_rep_state = counter.to_dict()

    # 5. KP Feedback Generation
    feedback_meta = generate_feedback(
        exercise_type=req.exercise_type,
        primary_angle=primary_angle,
        secondary_angle=secondary_angle,
        score=score,
        rep_state=updated_rep_state["state"],
        detected=True
    )

    # 6. If repetition just completed and session_id is active, persist to database
    if rep_completed and req.session_id:
        try:
            supabase_client.save_rep_record(
                session_id=req.session_id,
                rep_number=counter.rep_count,
                score=rep_score or score,
                min_angle=primary_angle,
                max_angle=secondary_angle,
                feedback_summary=feedback_meta["text"]
            )
        except Exception as e:
            print(f"Rep record persistence warning: {e}")

    return {
        "detected": True,
        "keypoints": keypoints,
        "angles": angles.get("angles_detail", {}),
        "primary_angle": primary_angle,
        "secondary_angle": secondary_angle,
        "score": score,
        "score_meta": score_meta,
        "feedback": feedback_meta["text"],
        "feedback_severity": feedback_meta["severity"],
        "rep_count": counter.rep_count,
        "rep_completed": rep_completed,
        "rep_score": rep_score,
        "rep_counter_state": updated_rep_state,
        "image_shape": image_shape
    }
