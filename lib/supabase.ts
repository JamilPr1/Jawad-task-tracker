"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Supports both the newer publishable key and the classic anon key.
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && key);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, key as string, {
      realtime: { params: { eventsPerSecond: 5 } },
    })
  : null;

// Single-row document store. All app data lives in one row so the existing
// AppData model and migrations keep working unchanged.
export const STATE_TABLE = "app_state";
export const STATE_ID = "main";
