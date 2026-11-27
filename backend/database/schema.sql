-- Dedicated PostgreSQL Schema for RehabCoach.AI (Isolated from ResQ Route public.* tables)
create schema if not exists rehabcoach;

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Exercises Table (10 Clinical Modules: 5 Core + 5 Clinical Beta)
create table if not exists rehabcoach.exercises (
    id text primary key,
    name text not null,
    target_body_part text not null,
    target_rom_min numeric not null,
    target_rom_max numeric not null,
    description text,
    tier text not null default 'core',
    kinetic_chain text not null default 'CKC',
    cardinal_plane text not null default 'Sagittal'
);

insert into rehabcoach.exercises (id, name, target_body_part, target_rom_min, target_rom_max, description, tier, kinetic_chain, cardinal_plane)
values
    ('squat', 'Bodyweight Squat', 'Lower Body', 90, 100, 'Knee flexion to 90 degrees with upright torso', 'core', 'CKC', 'Sagittal'),
    ('bicep_curl', 'Bicep Curl', 'Upper Body', 40, 60, 'Elbow flexion through complete range', 'core', 'OKC', 'Sagittal'),
    ('shoulder_press', 'Overhead Shoulder Press', 'Shoulders', 160, 180, 'Full vertical arm extension', 'core', 'OKC', 'Frontal/Scaption'),
    ('lateral_raise', 'Lateral Arm Raise', 'Shoulders', 80, 95, 'Abduction to shoulder height plane', 'core', 'OKC', 'Frontal'),
    ('lunge', 'Forward Lunge', 'Lower Body', 85, 95, 'Front knee at 90 degrees, core vertical', 'core', 'CKC', 'Sagittal'),
    ('knee_extension', 'Seated Knee Extension', 'Quadriceps / ACL / TKA', 165, 180, 'Open-chain quadriceps terminal extension without lag', 'beta', 'OKC', 'Sagittal'),
    ('hip_abduction', 'Standing Hip Abduction', 'Gluteus Medius / Hip', 30, 45, 'Controlled lateral leg lift keeping pelvis level (Trendelenburg screen)', 'beta', 'OKC', 'Frontal'),
    ('calf_raise', 'Standing Calf Raise', 'Ankle / Achilles', 165, 180, 'Slow heel elevation maintaining knee alignment over toes', 'beta', 'CKC', 'Sagittal'),
    ('trunk_flexion', 'Controlled Hip Hinge', 'Lumbar / Core Stability', 100, 130, 'Controlled forward hinge keeping neutral spine alignment', 'beta', 'CKC', 'Sagittal'),
    ('sit_to_stand', 'Sit-to-Stand Transfer', 'Functional Mobility / Geriatric', 165, 180, 'Controlled rise from chair to full upright stance without knee collapse', 'beta', 'CKC', 'Sagittal')
on conflict (id) do update set
    name = excluded.name,
    target_body_part = excluded.target_body_part,
    target_rom_min = excluded.target_rom_min,
    target_rom_max = excluded.target_rom_max,
    description = excluded.description,
    tier = excluded.tier,
    kinetic_chain = excluded.kinetic_chain,
    cardinal_plane = excluded.cardinal_plane;

-- 2. Rehab Patients Auth & Legal Consent Profile Table (Zero SMTP Confirmation Failure)
create table if not exists rehabcoach.rehab_patients (
    id uuid primary key default gen_random_uuid(),
    email text unique not null,
    full_name text not null,
    password_hash text not null,
    is_18_plus boolean not null default false,
    privacy_accepted_at timestamptz,
    terms_accepted_at timestamptz,
    consent_accepted_at timestamptz,
    consent_version text not null default 'v1.0',
    condition_focus text not null default 'General Mobility',
    affected_side text not null default 'Bilateral',
    post_op_precaution text not null default 'None',
    baseline_pain integer not null default 2,
    onboarding_completed boolean not null default false,
    created_at timestamptz not null default now()
);

-- 3. Rehab Plans & Tasks Tables
create table if not exists rehabcoach.rehab_plans (
    id uuid primary key default gen_random_uuid(),
    user_id text not null default 'anonymous-user',
    title text not null,
    condition_focus text not null default 'General Mobility',
    created_at timestamptz not null default now()
);

create table if not exists rehabcoach.plan_tasks (
    id uuid primary key default gen_random_uuid(),
    plan_id uuid references rehabcoach.rehab_plans(id) on delete cascade,
    exercise_id text references rehabcoach.exercises(id),
    target_sets integer not null default 3,
    target_reps integer not null default 10,
    completed_reps integer not null default 0,
    is_completed boolean not null default false,
    scheduled_day text not null default 'Today',
    created_at timestamptz not null default now()
);

-- 4. Sessions Table
create table if not exists rehabcoach.sessions (
    id uuid primary key default gen_random_uuid(),
    user_id text not null default 'anonymous-user',
    exercise_name text not null,
    plan_task_id uuid references rehabcoach.plan_tasks(id) on delete set null,
    started_at timestamptz not null default now(),
    ended_at timestamptz,
    status text not null default 'active',
    total_reps integer not null default 0,
    average_score numeric not null default 0.0
);

-- 5. Exercise Records Table (Individual Repetitions)
create table if not exists rehabcoach.exercise_records (
    id uuid primary key default gen_random_uuid(),
    session_id uuid references rehabcoach.sessions(id) on delete cascade,
    rep_number integer not null,
    score numeric not null,
    min_angle numeric,
    max_angle numeric,
    feedback_summary text,
    compensation_flags jsonb not null default '[]'::jsonb,
    created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_rc_patients_email on rehabcoach.rehab_patients(email);
create index if not exists idx_rc_plans_user on rehabcoach.rehab_plans(user_id, created_at desc);
create index if not exists idx_rc_plan_tasks_plan on rehabcoach.plan_tasks(plan_id);
create index if not exists idx_rc_sessions_user_started on rehabcoach.sessions(user_id, started_at desc);
create index if not exists idx_rc_records_session_id on rehabcoach.exercise_records(session_id);

-- Row Level Security (RLS)
alter table rehabcoach.exercises enable row level security;
alter table rehabcoach.rehab_patients enable row level security;
alter table rehabcoach.rehab_plans enable row level security;
alter table rehabcoach.plan_tasks enable row level security;
alter table rehabcoach.sessions enable row level security;
alter table rehabcoach.exercise_records enable row level security;

drop policy if exists "Allow public select exercises" on rehabcoach.exercises;
create policy "Allow public select exercises" on rehabcoach.exercises for select using (true);

drop policy if exists "Allow public all rehab_patients" on rehabcoach.rehab_patients;
create policy "Allow public all rehab_patients" on rehabcoach.rehab_patients for all using (true) with check (true);

drop policy if exists "Allow public all rehab_plans" on rehabcoach.rehab_plans;
create policy "Allow public all rehab_plans" on rehabcoach.rehab_plans for all using (true) with check (true);

drop policy if exists "Allow public all plan_tasks" on rehabcoach.plan_tasks;
create policy "Allow public all plan_tasks" on rehabcoach.plan_tasks for all using (true) with check (true);

drop policy if exists "Allow public select sessions" on rehabcoach.sessions;
create policy "Allow public select sessions" on rehabcoach.sessions for select using (true);

drop policy if exists "Allow public insert sessions" on rehabcoach.sessions;
create policy "Allow public insert sessions" on rehabcoach.sessions for insert with check (true);

drop policy if exists "Allow public update sessions" on rehabcoach.sessions;
create policy "Allow public update sessions" on rehabcoach.sessions for update using (true);

drop policy if exists "Allow public select records" on rehabcoach.exercise_records;
create policy "Allow public select records" on rehabcoach.exercise_records for select using (true);

drop policy if exists "Allow public insert records" on rehabcoach.exercise_records;
create policy "Allow public insert records" on rehabcoach.exercise_records for insert with check (true);

-- Expose custom schema `rehabcoach` via PostgREST / Supabase API roles
grant usage on schema rehabcoach to anon, authenticated, service_role;
grant all on all tables in schema rehabcoach to anon, authenticated, service_role;
grant all on all sequences in schema rehabcoach to anon, authenticated, service_role;
alter default privileges in schema rehabcoach grant all on tables to anon, authenticated, service_role;
alter default privileges in schema rehabcoach grant all on sequences to anon, authenticated, service_role;
-- Note: Also add `rehabcoach` to Supabase Dashboard -> Settings -> Data API -> Exposed schemas if PostgREST restricts custom schemas.
notify pgrst, 'reload config';
