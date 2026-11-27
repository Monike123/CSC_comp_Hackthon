-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Exercises Table
create table if not exists exercises (
    id text primary key,
    name text not null,
    target_body_part text not null,
    target_rom_min numeric not null,
    target_rom_max numeric not null,
    description text
);

-- Seed 5 Core Exercises
insert into exercises (id, name, target_body_part, target_rom_min, target_rom_max, description)
values
    ('squat', 'Bodyweight Squat', 'Lower Body', 90, 100, 'Knee flexion to 90 degrees with upright torso'),
    ('bicep_curl', 'Bicep Curl', 'Upper Body', 40, 60, 'Elbow flexion through complete range'),
    ('shoulder_press', 'Overhead Shoulder Press', 'Shoulders', 160, 180, 'Full vertical arm extension'),
    ('lateral_raise', 'Lateral Arm Raise', 'Shoulders', 80, 95, 'Abduction to shoulder height plane'),
    ('lunge', 'Forward Lunge', 'Lower Body', 85, 95, 'Front knee at 90 degrees, core vertical')
on conflict (id) do update set
    name = excluded.name,
    target_body_part = excluded.target_body_part,
    target_rom_min = excluded.target_rom_min,
    target_rom_max = excluded.target_rom_max,
    description = excluded.description;

-- 2. Sessions Table
create table if not exists sessions (
    id uuid primary key default gen_random_uuid(),
    user_id text not null default 'anonymous-user',
    exercise_name text not null,
    started_at timestamptz not null default now(),
    total_reps integer not null default 0,
    average_score numeric not null default 0.0
);

-- 3. Exercise Records Table (Individual Repetitions)
create table if not exists exercise_records (
    id uuid primary key default gen_random_uuid(),
    session_id uuid references sessions(id) on delete cascade,
    rep_number integer not null,
    score numeric not null,
    min_angle numeric,
    max_angle numeric,
    feedback_summary text,
    created_at timestamptz not null default now()
);

-- Indexes for performance
create index if not exists idx_sessions_user_started on sessions(user_id, started_at desc);
create index if not exists idx_records_session_id on exercise_records(session_id);

-- Enable Row Level Security (RLS)
alter table exercises enable row level security;
alter table sessions enable row level security;
alter table exercise_records enable row level security;

-- Public Read & Insert Policies for Hackathon Client Access
drop policy if exists "Allow public select exercises" on exercises;
create policy "Allow public select exercises" on exercises for select using (true);

drop policy if exists "Allow public select sessions" on sessions;
create policy "Allow public select sessions" on sessions for select using (true);

drop policy if exists "Allow public insert sessions" on sessions;
create policy "Allow public insert sessions" on sessions for insert with check (true);

drop policy if exists "Allow public update sessions" on sessions;
create policy "Allow public update sessions" on sessions for update using (true);

drop policy if exists "Allow public select records" on exercise_records;
create policy "Allow public select records" on exercise_records for select using (true);

drop policy if exists "Allow public insert records" on exercise_records;
create policy "Allow public insert records" on exercise_records for insert with check (true);
