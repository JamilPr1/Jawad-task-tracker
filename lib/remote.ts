"use client";

import { STATE_ID, STATE_TABLE, supabase } from "./supabase";
import { migrateAppData } from "./invoice";
import type { AppData } from "./types";

/**
 * Fetch the shared app state from Supabase.
 * Returns `null` if the row does not exist yet.
 */
export async function fetchRemoteState(): Promise<AppData | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from(STATE_TABLE)
    .select("data")
    .eq("id", STATE_ID)
    .maybeSingle();

  if (error) throw error;
  if (!data || !data.data) return null;
  return migrateAppData(data.data);
}

/** Upsert the shared app state (last-write-wins). */
export async function saveRemoteState(state: AppData): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from(STATE_TABLE).upsert(
    {
      id: STATE_ID,
      data: state,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );
  if (error) throw error;
}

/**
 * Subscribe to realtime changes on the shared row. The callback fires on any
 * insert/update; callers should re-fetch to get the authoritative state
 * (payloads can be truncated for large rows with attachments).
 */
export function subscribeRemoteState(onChange: () => void): () => void {
  const client = supabase;
  if (!client) return () => {};
  const channel = client
    .channel("app_state_changes")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: STATE_TABLE },
      () => onChange()
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}
