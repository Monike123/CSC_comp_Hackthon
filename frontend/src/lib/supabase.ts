import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://lavmyxgvjxiohidmzcrl.supabase.co";
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxhdm15eGd2anhpb2hpZG16Y3JsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE5OTMzNDYsImV4cCI6MjA4NzU2OTM0Nn0.YiDISAowwH3GE8wm7_x_T7FoqDm3nlh-4EUYxRPx3fQ";

// Dedicated PostgreSQL schema `rehabcoach` isolated from ResQ Route public.* tables
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  db: { schema: "rehabcoach" },
});

export interface PatientProfile {
  id: string;
  email: string;
  full_name: string;
  is_18_plus: boolean;
  privacy_accepted_at?: string | null;
  terms_accepted_at?: string | null;
  consent_accepted_at?: string | null;
  consent_version?: string;
  condition_focus: string;
  affected_side: string;
  post_op_precaution: string;
  baseline_pain: number;
  onboarding_completed: boolean;
  created_at?: string;
}

export interface ActiveIdentity {
  userId: string;
  label: string;
  isDemo: boolean;
  profile: PatientProfile | null;
}

const STORAGE_PATIENT_KEY = "rehabcoach_patient_v1";
const STORAGE_TOKEN_KEY = "rehabcoach_token_v1";

export function saveStoredSession(patient: PatientProfile, token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_PATIENT_KEY, JSON.stringify(patient));
  localStorage.setItem(STORAGE_TOKEN_KEY, token);
}

export function getStoredPatient(): PatientProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_PATIENT_KEY);
    return raw ? (JSON.parse(raw) as PatientProfile) : null;
  } catch {
    return null;
  }
}

export function clearStoredSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_PATIENT_KEY);
  localStorage.removeItem(STORAGE_TOKEN_KEY);
  localStorage.removeItem("rehab_demo_name");
}

export interface CoachPreferences {
  voiceEnabled: boolean;
  cameraFacing: "user" | "environment";
}

const STORAGE_PREFS_KEY = "rehabcoach_prefs_v1";

export function getCoachPreferences(): CoachPreferences {
  if (typeof window === "undefined") {
    return { voiceEnabled: false, cameraFacing: "user" };
  }
  try {
    const raw = localStorage.getItem(STORAGE_PREFS_KEY);
    if (!raw) return { voiceEnabled: false, cameraFacing: "user" };
    const parsed = JSON.parse(raw);
    return {
      voiceEnabled: Boolean(parsed.voiceEnabled),
      cameraFacing: parsed.cameraFacing === "environment" ? "environment" : "user",
    };
  } catch {
    return { voiceEnabled: false, cameraFacing: "user" };
  }
}

export function saveCoachPreferences(prefs: CoachPreferences): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(prefs));
}

export async function getActiveIdentity(): Promise<ActiveIdentity> {
  const stored = getStoredPatient();
  if (stored?.id) {
    return { userId: stored.id, label: stored.full_name || stored.email, isDemo: false, profile: stored };
  }
  if (typeof window !== "undefined") {
    const demoName = localStorage.getItem("rehab_demo_name");
    if (demoName) {
      return { userId: "demo-patient-01", label: demoName, isDemo: true, profile: null };
    }
  }
  return { userId: "anonymous-user", label: "Guest Patient", isDemo: true, profile: null };
}

export interface DbExercise {
  id: string;
  name: string;
  target_body_part: string;
  target_rom_min: number;
  target_rom_max: number;
  description: string;
  tier?: string;
  kinetic_chain?: string;
  cardinal_plane?: string;
}

export interface DbSession {
  id: string;
  user_id: string;
  exercise_name: string;
  plan_task_id?: string | null;
  started_at: string;
  ended_at?: string | null;
  status?: string;
  total_reps: number;
  average_score: number;
}

export interface DbExerciseRecord {
  id: string;
  session_id: string;
  rep_number: number;
  score: number;
  min_angle: number | null;
  max_angle: number | null;
  feedback_summary: string | null;
  compensation_flags?: string[];
  created_at: string;
}

export interface PlanTask {
  id: string;
  plan_id: string;
  exercise_id: string;
  target_sets: number;
  target_reps: number;
  completed_reps: number;
  is_completed: boolean;
  scheduled_day: string;
}

export interface RehabPlan {
  id: string;
  user_id: string;
  title: string;
  condition_focus: string;
  created_at: string;
  tasks: PlanTask[];
}
