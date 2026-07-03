"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { playChime, showBrowserNotification } from "./notify";
import type { AppData, Session } from "./types";

export interface ToastItem {
  id: string;
  title: string;
  body: string;
  taskId: string;
}

function noteSummary(text: string, fileCount: number): string {
  const filePart = fileCount
    ? `${text ? " " : ""}📎 ${fileCount} file${fileCount > 1 ? "s" : ""}`
    : "";
  return (text + filePart).trim() || "Sent an attachment";
}

export function useNoteNotifications(
  data: AppData | null,
  session: Session | null
) {
  const lastSeenRef = useRef<number>(0);
  const initedRef = useRef(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    initedRef.current = false;
    lastSeenRef.current = Date.now();
  }, [session?.role]);

  useEffect(() => {
    if (!data || !session) return;

    if (!initedRef.current) {
      let max = lastSeenRef.current;
      for (const task of data.tasks) {
        for (const note of task.notes) {
          max = Math.max(max, new Date(note.createdAt).getTime());
        }
      }
      lastSeenRef.current = max;
      initedRef.current = true;
      return;
    }

    const fresh: {
      taskId: string;
      title: string;
      body: string;
      time: number;
    }[] = [];

    for (const task of data.tasks) {
      for (const note of task.notes) {
        const t = new Date(note.createdAt).getTime();
        if (t > lastSeenRef.current && note.author !== session.role) {
          fresh.push({
            taskId: task.id,
            title: `${note.authorName} · ${task.description}`,
            body: noteSummary(note.text, note.attachments.length),
            time: t,
          });
        }
      }
    }

    if (fresh.length === 0) return;

    lastSeenRef.current = Math.max(
      lastSeenRef.current,
      ...fresh.map((f) => f.time)
    );
    playChime();
    const first = fresh[0];
    showBrowserNotification(
      fresh.length === 1 ? first.title : `${fresh.length} new updates`,
      first.body
    );
    setToasts((cur) => [
      ...cur,
      ...fresh.map((f) => ({
        id: crypto.randomUUID(),
        title: f.title,
        body: f.body,
        taskId: f.taskId,
      })),
    ]);
  }, [data, session]);

  const dismissToast = useCallback((id: string) => {
    setToasts((cur) => cur.filter((t) => t.id !== id));
  }, []);

  return { toasts, dismissToast };
}
