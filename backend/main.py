"""FastAPI production entrypoint for RehabCoach.AI with 10 modules, auth, and analytics."""
import os
import time
from typing import Dict, Any, Optional, List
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
    version="1.2.0",
    description="Real-time clinical biomechanics engine powered by YOLOv8n-pose"
)

allowed_origins_env = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:3000,http://127.0.0.1:3000,http://localhost:4200,http://127.0.0.1:4200"
)
origins = [o.strip() for o in allowed_origins_env.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

try:
    estimator = get_pose_estimator()
except Exception as e:
    print(f"Warning: Model pre-load deferred: {e}")
    estimator = None


class SignupRequest(BaseModel):
    email: str
    password: str = Field(..., min_length=6)
    full_name: str = Field(..., min_length=2)
    is_18_plus: bool
    consent_accepted: bool


class LoginRequest(BaseModel):
    email: str
    password: str


class OnboardingRequest(BaseModel):
    user_id: str
    condition_focus: str
    affected_side: str = "Bilateral"
    post_op_precaution: str = "None"
    baseline_pain: int = Field(2, ge=0, le=10)


class SettingsUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    condition_focus: Optional[str] = None
    affected_side: Optional[str] = None
    post_op_precaution: Optional[str] = None
    baseline_pain: Optional[int] = Field(None, ge=0, le=10)


class AnalyzeRequest(BaseModel):
    image: str
    exercise_type: str = "squat"
    session_id: Optional[str] = None
    plan_task_id: Optional[str] = None
    rep_counter_state: Optional[Dict[str, Any]] = None


class CreateSessionRequest(BaseModel):
    exercise_name: str = "squat"
    user_id: Optional[str] = None
    plan_task_id: Optional[str] = None


class PlanTaskInput(BaseModel):
    exercise_id: str
    target_sets: int = 3
    target_reps: int = 10
    scheduled_day: str = "Today"


class CreatePlanRequest(BaseModel):
    user_id: str = "anonymous-user"
    title: str
    condition_focus: str = "General Mobility"
    tasks: List[PlanTaskInput]


_RATE_LIMITS: Dict[str, list] = {}


@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    content_length = request.headers.get("content-length")
    if content_length and int(content_length) > 2 * 1024 * 1024:
        return Response(content="Payload exceeds 2MB limit", status_code=413)

    client_ip = request.client.host if request.client else "unknown"
    now = time.time()
    history = [t for t in _RATE_LIMITS.get(client_ip, []) if now - t < 1.0]
    _RATE_LIMITS[client_ip] = history

    if len(history) >= 25:
        return Response(content="Rate limit exceeded", status_code=429)

    history.append(now)
    return await call_next(request)


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "RehabCoach.AI Vision Engine",
        "version": "1.2.0",
        "model_loaded": estimator is not None and estimator.is_loaded,
        "database_connected": supabase_client.is_connected(),
        "timestamp": time.time(),
    }


@app.post("/api/v1/auth/signup")
def auth_signup_route(req: SignupRequest):
    try:
        return supabase_client.signup_patient(
            email=req.email,
            password=req.password,
            full_name=req.full_name,
            is_18_plus=req.is_18_plus,
            consent_accepted=req.consent_accepted,
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))


@app.post("/api/v1/auth/login")
def auth_login_route(req: LoginRequest):
    try:
        return supabase_client.login_patient(email=req.email, password=req.password)
    except ValueError as ve:
        raise HTTPException(status_code=401, detail=str(ve))


@app.patch("/api/v1/auth/onboarding")
def auth_onboarding_route(req: OnboardingRequest):
    patient = supabase_client.update_patient_onboarding(
        user_id=req.user_id,
        condition_focus=req.condition_focus,
        affected_side=req.affected_side,
        post_op_precaution=req.post_op_precaution,
        baseline_pain=req.baseline_pain,
    )
    return {"patient": patient}


@app.get("/api/v1/auth/profile/{user_id}")
def auth_profile_route(user_id: str):
    p = supabase_client.get_patient_profile(user_id)
    if not p:
        raise HTTPException(status_code=404, detail="Patient profile not found")
    return {"patient": p}


@app.patch("/api/v1/auth/profile/{user_id}")
def auth_update_profile_route(user_id: str, req: SettingsUpdateRequest):
    patient = supabase_client.update_patient_settings(
        user_id=user_id,
        full_name=req.full_name,
        condition_focus=req.condition_focus,
        affected_side=req.affected_side,
        post_op_precaution=req.post_op_precaution,
        baseline_pain=req.baseline_pain,
    )
    return {"patient": patient}


@app.post("/api/v1/sessions")
def create_new_session(req: CreateSessionRequest):
    session_id = supabase_client.create_session(
        exercise_name=req.exercise_name,
        user_id=req.user_id,
        plan_task_id=req.plan_task_id,
    )
    return {"session_id": session_id, "status": "active"}


@app.get("/api/v1/sessions")
def list_recent_sessions(limit: int = 20, user_id: Optional[str] = None):
    return {"sessions": supabase_client.get_recent_sessions(limit=limit, user_id=user_id)}


@app.get("/api/v1/sessions/{session_id}")
def get_session_route(session_id: str):
    session = supabase_client.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


@app.post("/api/v1/sessions/{session_id}/end")
def end_session_route(session_id: str):
    ended = supabase_client.end_session(session_id)
    if not ended and not supabase_client.get_session(session_id):
        raise HTTPException(status_code=404, detail="Session not found")
    return {"session_id": session_id, "status": "completed"}


@app.get("/api/v1/exercises")
def get_exercises_route():
    return {"exercises": supabase_client.get_exercises()}


@app.get("/api/v1/plans")
def get_plans_route(user_id: Optional[str] = None):
    return {"plans": supabase_client.get_plans_for_user(user_id=user_id)}


@app.post("/api/v1/plans")
def create_plan_route(req: CreatePlanRequest):
    plan = supabase_client.create_rehab_plan(
        user_id=req.user_id,
        title=req.title,
        condition_focus=req.condition_focus,
        tasks=[t.model_dump() for t in req.tasks],
    )
    return {"plan": plan}


@app.post("/api/v1/tasks/{task_id}/progress")
def update_task_progress_route(task_id: str, reps_delta: int = 1):
    updated = supabase_client.increment_task_progress(task_id, reps_delta=reps_delta)
    if not updated:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"task": updated}


@app.get("/api/v1/analytics")
def get_analytics_route(user_id: Optional[str] = None, exercise_name: Optional[str] = None):
    return supabase_client.get_analytics_summary(user_id=user_id, exercise_name=exercise_name)


@app.post("/api/v1/analyze")
def analyze_frame(req: AnalyzeRequest):
    global estimator
    if estimator is None:
        estimator = get_pose_estimator()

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
            "compensations": [],
            "primary_angle": None,
            "secondary_angle": None,
            "score": 0.0,
            "phase": "WAITING",
            "feedback": "Step into camera frame so your full body is visible.",
            "feedback_severity": "warning",
            "rep_count": req.rep_counter_state.get("rep_count", 0) if req.rep_counter_state else 0,
            "rep_completed": False,
            "rep_score": None,
            "rep_counter_state": req.rep_counter_state or {},
            "image_shape": image_shape,
        }

    angles = extract_exercise_angles(req.exercise_type, keypoints_by_id, min_conf=0.4)
    primary_angle = angles.get("primary_angle")
    secondary_angle = angles.get("secondary_angle")
    compensations = angles.get("compensations", [])

    counter = RepCounter(req.exercise_type, req.rep_counter_state)
    rep_completed, rep_score = counter.update(primary_angle, secondary_angle)
    updated_rep_state = counter.to_dict()

    score, score_meta = score_frame_angle(
        req.exercise_type,
        primary_angle,
        secondary_angle,
        rep_state=updated_rep_state["state"],
        peak_angle_seen=updated_rep_state.get("peak_angle_seen"),
    )

    effective_score = rep_score if (rep_completed and rep_score is not None) else score
    feedback_meta = generate_feedback(
        exercise_type=req.exercise_type,
        primary_angle=primary_angle,
        secondary_angle=secondary_angle,
        score=effective_score,
        rep_state=updated_rep_state["state"],
        detected=True,
        rep_completed=rep_completed,
        compensations=compensations,
    )

    if rep_completed and req.session_id:
        try:
            supabase_client.save_rep_record(
                session_id=req.session_id,
                rep_number=counter.rep_count,
                score=rep_score or score,
                min_angle=counter.last_rep_min_angle,
                max_angle=counter.last_rep_max_angle,
                feedback_summary=feedback_meta["text"],
                compensations=compensations,
            )
            if req.plan_task_id:
                supabase_client.increment_task_progress(req.plan_task_id, reps_delta=1)
        except Exception as e:
            print(f"Rep record persistence warning: {e}")

    return {
        "detected": True,
        "keypoints": keypoints,
        "angles": angles.get("angles_detail", {}),
        "compensations": compensations,
        "primary_angle": primary_angle,
        "secondary_angle": secondary_angle,
        "score": effective_score,
        "phase": updated_rep_state["state"],
        "score_meta": score_meta,
        "feedback": feedback_meta["text"],
        "feedback_severity": feedback_meta["severity"],
        "rep_count": counter.rep_count,
        "rep_completed": rep_completed,
        "rep_score": rep_score,
        "rep_counter_state": updated_rep_state,
        "image_shape": image_shape,
    }
