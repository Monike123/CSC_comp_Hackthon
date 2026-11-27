import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://lavmyxgvjxiohidmzcrl.supabase.co";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxhdm15eGd2anhpb2hpZG16Y3JsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE5OTMzNDYsImV4cCI6MjA4NzU2OTM0Nn0.YiDISAowwH3GE8wm7_x_T7FoqDm3nlh-4EUYxRPx3fQ";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface DbExercise {
  id: string;
  name: string;
  target_body_part: string;
  target_rom_min: number;
  target_rom_max: number;
  description: string;
}

export interface DbSession {
  id: string;
  user_id: string;
  exercise_name: string;
  started_at: string;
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
  created_at: string;
}
