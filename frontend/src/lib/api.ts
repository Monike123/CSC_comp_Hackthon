import axios from "axios";
import type { RehabPlan, DbSession, DbExerciseRecord, PatientProfile } from "./supabase";

export const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

export const apiClient = axios.create({
  baseURL: BACKEND_URL,
  timeout: 45000,
  headers: {
    "Content-Type": "application/json",
  },
});

export interface AnalyzePayload {
  image: string;
  exercise_type: string;
  session_id?: string;
  plan_task_id?: string;
  rep_counter_state?: any;
}

export interface AnalyzeResult {
  detected: boolean;
  keypoints: Array<{
    id: number;
    name: string;
    x: number;
    y: number;
    conf: number;
    visible: boolean;
  }>;
  angles: Record<string, number | null>;
  compensations?: string[];
  primary_angle: number | null;
  secondary_angle: number | null;
  score: number;
  phase?: string;
  feedback: string;
  feedback_severity: "good" | "warning" | "critical";
  rep_count: number;
  rep_completed: boolean;
  rep_score: number | null;
  rep_counter_state: any;
  image_shape: [number, number];
}

export interface AnalyticsSummary {
  session_count: number;
  total_reps: number;
  mean_score: number;
  rom_min_avg: number | null;
  rom_max_avg: number | null;
  compensation_counts: Record<string, number>;
  exercise_breakdown: Array<{
    exercise_name: string;
    sessions: number;
    total_reps: number;
    average_score: number;
    best_score: number;
  }>;
  sessions: DbSession[];
}

export async function signupPatient(payload: {
  email: string;
  password: string;
  full_name: string;
  is_18_plus: boolean;
  consent_accepted: boolean;
}): Promise<{ patient: PatientProfile; token: string }> {
  const res = await apiClient.post("/api/v1/auth/signup", payload);
  return res.data;
}

export async function loginPatient(payload: {
  email: string;
  password: string;
}): Promise<{ patient: PatientProfile; token: string }> {
  const res = await apiClient.post("/api/v1/auth/login", payload);
  return res.data;
}

export async function saveOnboarding(payload: {
  user_id: string;
  condition_focus: string;
  affected_side: string;
  post_op_precaution: string;
  baseline_pain: number;
}): Promise<{ patient: PatientProfile }> {
  const res = await apiClient.patch("/api/v1/auth/onboarding", payload);
  return res.data;
}

export async function updateProfileSettings(
  userId: string,
  payload: {
    full_name?: string;
    condition_focus?: string;
    affected_side?: string;
    post_op_precaution?: string;
    baseline_pain?: number;
  }
): Promise<{ patient: PatientProfile }> {
  const res = await apiClient.patch(`/api/v1/auth/profile/${userId}`, payload);
  return res.data;
}

export async function analyzeFrame(payload: AnalyzePayload): Promise<AnalyzeResult> {
  const response = await apiClient.post<AnalyzeResult>("/api/v1/analyze", payload, { timeout: 10000 });
  return response.data;
}

export async function createSession(
  exerciseName: string,
  userId?: string,
  planTaskId?: string
): Promise<string> {
  const response = await apiClient.post<{ session_id: string }>("/api/v1/sessions", {
    exercise_name: exerciseName,
    user_id: userId,
    plan_task_id: planTaskId,
  });
  return response.data.session_id;
}

export async function endSession(sessionId: string): Promise<void> {
  await apiClient.post(`/api/v1/sessions/${sessionId}/end`);
}

export async function getSessionDetail(
  sessionId: string
): Promise<DbSession & { records: DbExerciseRecord[] }> {
  const response = await apiClient.get(`/api/v1/sessions/${sessionId}`);
  return response.data;
}

export async function getRecentSessions(limit = 15, userId?: string): Promise<DbSession[]> {
  const response = await apiClient.get<{ sessions: DbSession[] }>("/api/v1/sessions", {
    params: { limit, user_id: userId },
  });
  return response.data.sessions || [];
}

export async function getPlans(userId?: string): Promise<RehabPlan[]> {
  const response = await apiClient.get<{ plans: RehabPlan[] }>("/api/v1/plans", {
    params: { user_id: userId },
  });
  return response.data.plans || [];
}

export async function createPlan(payload: {
  user_id: string;
  title: string;
  condition_focus: string;
  tasks: Array<{ exercise_id: string; target_sets: number; target_reps: number; scheduled_day: string }>;
}): Promise<RehabPlan> {
  const response = await apiClient.post<{ plan: RehabPlan }>("/api/v1/plans", payload);
  return response.data.plan;
}

export async function getAnalytics(userId?: string, exerciseName?: string): Promise<AnalyticsSummary> {
  const response = await apiClient.get<AnalyticsSummary>("/api/v1/analytics", {
    params: { user_id: userId, exercise_name: exerciseName },
  });
  return response.data;
}
