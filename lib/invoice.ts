import {
  DEFAULT_CLIENT_PASSWORD,
  DEFAULT_JAWAD_PASSWORD,
  DEFAULT_RATE,
} from "./constants";
import type {
  AppData,
  InvoiceSummary,
  NoteAttachment,
  Task,
  TaskNote,
  UserRole,
} from "./types";

export function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function formatMoney(n: number): string {
  return `$${n.toFixed(2)}`;
}

export function formatDateLabel(iso: string): string {
  if (!iso || iso === "—") return "—";
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatNoteTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function createDefaultData(): AppData {
  return {
    tasks: [],
    settings: {
      invoiceNo: `INV-${new Date().getFullYear()}-001`,
      consultantName: "Jawad Parvez",
      clientName: "Client",
      hourlyRate: DEFAULT_RATE,
    },
    auth: {
      jawadPassword: DEFAULT_JAWAD_PASSWORD,
      clientPassword: DEFAULT_CLIENT_PASSWORD,
    },
  };
}

function migrateNote(raw: Partial<TaskNote>): TaskNote {
  return {
    id: raw.id ?? crypto.randomUUID(),
    author: raw.author ?? "jawad",
    authorName: raw.authorName ?? "",
    text: raw.text ?? "",
    attachments: Array.isArray(raw.attachments) ? raw.attachments : [],
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

function migrateTask(raw: Partial<Task>): Task {
  const now = new Date().toISOString();
  return {
    id: raw.id ?? crypto.randomUUID(),
    date: raw.date ?? todayStr(),
    description: raw.description ?? "",
    details: raw.details ?? "",
    completed: raw.completed ?? false,
    hours: raw.hours ?? null,
    notes: Array.isArray(raw.notes)
      ? raw.notes.map((n) => migrateNote(n as Partial<TaskNote>))
      : [],
    createdAt: raw.createdAt ?? now,
    updatedAt: raw.updatedAt ?? now,
  };
}

export function migrateAppData(raw: unknown): AppData {
  const defaults = createDefaultData();
  if (!raw || typeof raw !== "object") return defaults;

  const d = raw as Partial<AppData>;
  return {
    tasks: (d.tasks ?? []).map((t) => migrateTask(t as Partial<Task>)),
    settings: { ...defaults.settings, ...d.settings },
    auth: { ...defaults.auth, ...d.auth },
  };
}

export function newTask(description: string, date: string): Task {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    date,
    description,
    details: "",
    completed: false,
    hours: null,
    notes: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function newNote(
  text: string,
  author: UserRole,
  authorName: string,
  attachments: NoteAttachment[] = []
): TaskNote {
  return {
    id: crypto.randomUUID(),
    author,
    authorName,
    text,
    attachments,
    createdAt: new Date().toISOString(),
  };
}

export function buildInvoice(
  tasks: AppData["tasks"],
  rate: number
): InvoiceSummary {
  const completed = tasks
    .filter((t) => t.completed && t.hours != null && t.hours > 0)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        a.description.localeCompare(b.description)
    );

  const lines = completed.map((t) => ({
    date: t.date,
    description: t.description,
    hours: t.hours!,
    rate,
    amount: t.hours! * rate,
  }));

  const dailyMap = new Map<string, { hours: number; amount: number }>();
  for (const line of lines) {
    const cur = dailyMap.get(line.date) ?? { hours: 0, amount: 0 };
    dailyMap.set(line.date, {
      hours: cur.hours + line.hours,
      amount: cur.amount + line.amount,
    });
  }

  const dailyTotals = [...dailyMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, t]) => ({ date, ...t }));

  const dates = completed.map((t) => t.date);

  return {
    lines,
    dailyTotals,
    totalHours: lines.reduce((s, l) => s + l.hours, 0),
    totalAmount: lines.reduce((s, l) => s + l.amount, 0),
    periodStart: dates[0] ?? "—",
    periodEnd: dates[dates.length - 1] ?? "—",
  };
}
