import axios from "axios";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

export const apiClient = axios.create({
  baseURL: BACKEND_URL,
  timeout: 4000,
  headers: {
    "Content-Type": "application/json",
  },
});

export interface AnalyzePayload {
  image: string; // base64 string
  exercise_type: string;
  session_id?: string;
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
  primary_angle: number | null;
  secondary_angle: number | null;
  score: number;
  feedback: string;
  feedback_severity: "good" | "warning" | "critical";
  rep_count: number;
  rep_completed: boolean;
  rep_score: number | null;
  rep_counter_state: any;
  image_shape: [number, number];
}

export async function analyzeFrame(payload: AnalyzePayload): Promise<AnalyzeResult> {
  const response = await apiClient.post<AnalyzeResult>("/api/v1/analyze", payload);
  return response.data;
}

export async function createSession(exerciseName: string, userId?: string): Promise<string> {
  const response = await apiClient.post<{ session_id: string }>("/api/v1/sessions", {
    exercise_name: exerciseName,
    user_id: userId,
  });
  return response.data.session_id;
}
