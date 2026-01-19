-- Minimal schema for InterviewCoach AI persistence
-- Run this in Supabase: SQL Editor -> New query -> paste -> Run

create extension if not exists "pgcrypto";

-- Users table
create table if not exists public.users (
    id uuid primary key default gen_random_uuid (),
    email text not null unique,
    created_at timestamptz not null default now()
);

-- Interviews table
create table if not exists public.interviews (
    id uuid primary key default gen_random_uuid (),
    user_id uuid not null references public.users (id) on delete cascade,
    topic text not null default 'unknown',
    average_score int not null default 1,
    created_at timestamptz not null default now()
);

create index if not exists idx_interviews_user_id_created_at on public.interviews (user_id, created_at desc);

-- Feedback table
create table if not exists public.feedback (
    id uuid primary key default gen_random_uuid (),
    interview_id uuid not null references public.interviews (id) on delete cascade,
    question_text text not null,
    answer_text text not null default '',
    ai_feedback_json jsonb,
    eye_contact_percent int not null default 0,
    created_at timestamptz not null default now()
);

create index if not exists idx_feedback_interview_id_created_at on public.feedback (interview_id, created_at desc);

-- Force Supabase PostgREST to reload schema cache (helps avoid PGRST205 right after creating tables)
notify pgrst, 'reload schema';

-- Notes:
-- 1) If you are using the service_role key on the backend, RLS policies are not required for MVP.
-- 2) If you switch to anon key, you'll need RLS + policies for inserts/selects.