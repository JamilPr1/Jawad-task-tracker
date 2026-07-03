-- ============================================================
-- Jawad Time Tracker — Supabase schema
-- Run this once in your Supabase project: SQL Editor -> New query -> paste -> Run
-- ============================================================

-- Single-row document store. All app data (tasks, notes, attachments,
-- invoice settings, and login passwords) lives in one JSON row so the app's
-- existing data model keeps working unchanged.
create table if not exists public.app_state (
  id          text primary key,
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

-- Row Level Security. This is a private, two-person tool where access is gated
-- by the in-app Jawad/Client passwords, so we allow the public anon key to
-- read/write the shared row. Tighten this later if you add real auth.
alter table public.app_state enable row level security;

drop policy if exists "anon full access to app_state" on public.app_state;
create policy "anon full access to app_state"
  on public.app_state
  for all
  to anon
  using (true)
  with check (true);

-- Emit full rows on realtime updates (helps clients detect changes reliably).
alter table public.app_state replica identity full;

-- Enable realtime for this table. If it is already in the publication,
-- this line will error harmlessly — you can ignore "already member" errors.
alter publication supabase_realtime add table public.app_state;
