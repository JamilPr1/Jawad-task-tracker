"use client";

import { useCallback, useEffect, useState } from "react";
import { STORAGE_KEY } from "./constants";
import { createDefaultData, migrateAppData } from "./invoice";
import type { AppData } from "./types";

export function useAppData() {
  const [data, setData] = useState<AppData | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      setData(raw ? migrateAppData(JSON.parse(raw)) : createDefaultData());
    } catch {
      setData(createDefaultData());
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready && data) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  }, [data, ready]);

  const setDataSafe = useCallback((updater: (prev: AppData) => AppData) => {
    setData((prev) => (prev ? updater(prev) : prev));
  }, []);

  return { data, ready, setData: setDataSafe };
}
