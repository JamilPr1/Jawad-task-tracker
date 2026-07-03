export function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function todayStr(): string {
  return formatDate(new Date());
}

export function parseHours(value: string | number | null | undefined): number {
  if (value == null || value === "") return 0;
  const n = typeof value === "number" ? value : parseFloat(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function formatMoney(n: number): string {
  return `$${n.toFixed(2)}`;
}

export function formatDisplayDate(iso: string): string {
  if (!iso || iso === "—") return "—";
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
