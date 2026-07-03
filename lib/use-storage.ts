"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { STORAGE_KEY } from "./constants";
import { createDefaultData, migrateAppData } from "./invoice";
import { isSupabaseConfigured } from "./supabase";
import {
  fetchRemoteState,
  saveRemoteState,
  subscribeRemoteState,
} from "./remote";
import type { AppData } from "./types";

export type SyncStatus =
  | "local"
  | "connecting"
  | "synced"
  | "saving"
  | "offline";

export function useAppData() {
  const [data, setData] = useState<AppData | null>(null);
  const [ready, setReady] = useState(false);
  const [quotaError, setQuotaError] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    isSupabaseConfigured ? "connecting" : "local"
  );

  // Last JSON we loaded or persisted — used to ignore our own echoes and
  // avoid redundant writes across localStorage, remote pushes, and realtime.
  const lastSerialized = useRef<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const readLocal = (): AppData | null => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? migrateAppData(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  };

  const cacheLocal = (serialized: string) => {
    try {
      localStorage.setItem(STORAGE_KEY, serialized);
      setQuotaError(false);
    } catch {
      setQuotaError(true);
    }
  };

  // Pull the authoritative row from the backend and apply if it changed.
  const refetch = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    try {
      const remote = await fetchRemoteState();
      if (!remote) return;
      const serialized = JSON.stringify(remote);
      if (serialized === lastSerialized.current) return;
      lastSerialized.current = serialized;
      cacheLocal(serialized);
      setData(remote);
      setSyncStatus("synced");
    } catch {
      setSyncStatus("offline");
    }
  }, []);

  // Initial load: prefer remote, fall back to local cache when offline.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const local = readLocal();

      if (!isSupabaseConfigured) {
        const seed = local ?? createDefaultData();
        lastSerialized.current = JSON.stringify(seed);
        setData(seed);
        setSyncStatus("local");
        setReady(true);
        return;
      }

      try {
        const remote = await fetchRemoteState();
        if (cancelled) return;
        if (remote) {
          const serialized = JSON.stringify(remote);
          lastSerialized.current = serialized;
          cacheLocal(serialized);
          setData(remote);
        } else {
          const seed = local ?? createDefaultData();
          const serialized = JSON.stringify(seed);
          lastSerialized.current = serialized;
          cacheLocal(serialized);
          setData(seed);
          await saveRemoteState(seed);
        }
        setSyncStatus("synced");
      } catch {
        if (cancelled) return;
        const seed = local ?? createDefaultData();
        lastSerialized.current = JSON.stringify(seed);
        setData(seed);
        setSyncStatus("offline");
      }
      setReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Persist changes: cache locally always, debounce-push to backend.
  useEffect(() => {
    if (!ready || !data) return;
    const serialized = JSON.stringify(data);
    cacheLocal(serialized);

    if (serialized === lastSerialized.current) return;
    lastSerialized.current = serialized;

    if (!isSupabaseConfigured) return;

    setSyncStatus("saving");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await saveRemoteState(JSON.parse(serialized) as AppData);
        setSyncStatus("synced");
      } catch {
        setSyncStatus("offline");
      }
    }, 500);
  }, [data, ready]);

  // Realtime: another device/tab changed the row → re-fetch authoritative state.
  useEffect(() => {
    if (!isSupabaseConfigured) {
      // Same-browser cross-tab sync via storage events (local-only mode).
      const onStorage = (e: StorageEvent) => {
        if (e.key !== STORAGE_KEY || e.newValue == null) return;
        if (e.newValue === lastSerialized.current) return;
        try {
          lastSerialized.current = e.newValue;
          setData(migrateAppData(JSON.parse(e.newValue)));
        } catch {
          // ignore
        }
      };
      window.addEventListener("storage", onStorage);
      return () => window.removeEventListener("storage", onStorage);
    }

    const unsub = subscribeRemoteState(() => {
      void refetch();
    });
    return unsub;
  }, [refetch]);

  const setDataSafe = useCallback((updater: (prev: AppData) => AppData) => {
    setData((prev) => (prev ? updater(prev) : prev));
  }, []);

  return { data, ready, setData: setDataSafe, quotaError, syncStatus };
}
