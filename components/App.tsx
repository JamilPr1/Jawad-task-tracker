"use client";

import { Fragment, useMemo, useRef, useState } from "react";
import { LoginScreen } from "@/components/LoginScreen";
import { TaskCard } from "@/components/TaskCard";
import { APP_NAME } from "@/lib/constants";
import { isJawad } from "@/lib/auth";
import {
  buildInvoice,
  formatDateLabel,
  formatMoney,
  newTask,
  todayStr,
} from "@/lib/invoice";
import { downloadInvoicePdf } from "@/lib/pdf";
import { btnPrimary, fieldCls } from "@/lib/ui";
import { useAuth } from "@/lib/use-auth";
import { useAppData } from "@/lib/use-storage";
import type { Task } from "@/lib/types";

type View = "tasks" | "invoice" | "settings";
type TaskFilter = "all" | "pending" | "completed";

export function App() {
  const { data, ready, setData } = useAppData();
  const { session, checked, login, logout } = useAuth(data);

  const [view, setView] = useState<View>("tasks");
  const [date, setDate] = useState(todayStr());
  const [description, setDescription] = useState("");
  const [details, setDetails] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [taskFilter, setTaskFilter] = useState<TaskFilter>("all");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const taskRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const summary = useMemo(
    () => (data ? buildInvoice(data.tasks, data.settings.hourlyRate) : null),
    [data]
  );

  const filteredTasks = useMemo(() => {
    if (!data) return [];
    let list = data.tasks;
    if (taskFilter === "pending") list = data.tasks.filter((t) => !t.completed);
    if (taskFilter === "completed") list = data.tasks.filter((t) => t.completed);
    return [...list].sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        Number(b.completed) - Number(a.completed)
    );
  }, [data, taskFilter]);

  if (!ready || !data || !summary || !checked) {
    return <LoadingScreen />;
  }

  if (!session) {
    return <LoginScreen onLogin={login} />;
  }

  const jawad = isJawad(session.role);
  const pending = data.tasks.filter((t) => !t.completed);
  const done = data.tasks.filter((t) => t.completed);

  const addTask = () => {
    const desc = description.trim();
    if (!desc || !date) return;
    const task = newTask(desc, date);
    if (details.trim()) task.details = details.trim();
    setData((d) => ({ ...d, tasks: [task, ...d.tasks] }));
    setDescription("");
    setDetails("");
  };

  const updateTask = (id: string, patch: Partial<Task>) => {
    setData((d) => ({
      ...d,
      tasks: d.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  const removeTask = (id: string) => {
    setData((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) }));
    if (selectedTaskId === id) setSelectedTaskId(null);
  };

  const scrollToTask = (id: string) => {
    setSelectedTaskId(id);
    taskRefs.current[id]?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const tabs: View[] = jawad ? ["tasks", "invoice", "settings"] : ["tasks"];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 to-slate-200">
      <header className="no-print border-b border-slate-200/80 bg-white shadow-sm">
        <div className="mx-auto max-w-5xl px-4 py-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-slate-900">{APP_NAME}</h1>
              <p className="text-sm text-slate-500">
                Signed in as{" "}
                <span className="font-medium text-slate-700">
                  {session.displayName}
                </span>
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                    jawad
                      ? "bg-blue-100 text-blue-800"
                      : "bg-violet-100 text-violet-800"
                  }`}
                >
                  {jawad ? "Consultant" : "Client"}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <nav className="flex rounded-xl bg-slate-100 p-1">
                {tabs.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setView(v)}
                    className={`rounded-lg px-3 py-1.5 text-sm font-medium capitalize transition ${
                      view === v
                        ? "bg-white text-blue-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </nav>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
              >
                Logout
              </button>
            </div>
          </div>

          {jawad && (
            <div className="mt-4 grid grid-cols-3 gap-3">
              <Stat label="Hours" value={summary.totalHours.toFixed(1)} />
              <Stat label="Total" value={formatMoney(summary.totalAmount)} />
              <Stat
                label="Rate"
                value={formatMoney(data.settings.hourlyRate) + "/hr"}
              />
            </div>
          )}

          {!jawad && (
            <div className="mt-4 rounded-xl bg-violet-50 px-4 py-3 text-sm text-violet-900">
              Review pending and completed tasks. Add notes on any task for Jawad.
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        {view === "tasks" && (
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
            <aside className="no-print w-full shrink-0 lg:sticky lg:top-6 lg:w-72">
              <TaskSidebar
                tasks={filteredTasks}
                filter={taskFilter}
                onFilterChange={setTaskFilter}
                counts={{
                  all: data.tasks.length,
                  pending: pending.length,
                  completed: done.length,
                }}
                selectedId={selectedTaskId}
                hourlyRate={data.settings.hourlyRate}
                onSelect={scrollToTask}
              />
            </aside>

            <div className="min-w-0 flex-1 space-y-5">
              {jawad && (
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="mb-4 text-base font-semibold text-slate-800">
                    Add task
                  </h2>
                  <div className="space-y-3">
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium text-slate-700">
                        Date
                      </span>
                      <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className={fieldCls}
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium text-slate-700">
                        Task title
                      </span>
                      <input
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="e.g. Code review, architecture assessment…"
                        className={fieldCls}
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium text-slate-700">
                        Description (optional)
                      </span>
                      <textarea
                        value={details}
                        onChange={(e) => setDetails(e.target.value)}
                        placeholder="More details about this task…"
                        rows={3}
                        className={`${fieldCls} resize-none`}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={addTask}
                      disabled={!description.trim()}
                      className={`${btnPrimary} w-full py-3`}
                    >
                      Add task
                    </button>
                  </div>
                </section>
              )}

              <TaskList
                title="In progress"
                count={pending.length}
                tasks={pending}
                session={session}
                rate={data.settings.hourlyRate}
                selectedId={selectedTaskId}
                taskRefs={taskRefs}
                onUpdate={updateTask}
                onRemove={removeTask}
              />

              <TaskList
                title="Completed"
                count={done.length}
                tasks={done}
                session={session}
                rate={data.settings.hourlyRate}
                selectedId={selectedTaskId}
                taskRefs={taskRefs}
                showHours
                onUpdate={updateTask}
                onRemove={removeTask}
              />

              {data.tasks.length === 0 && (
                <EmptyTasks jawad={jawad} />
              )}
            </div>
          </div>
        )}

        {view === "invoice" && jawad && (
          <InvoiceView
            data={data}
            summary={summary}
            downloading={downloading}
            setDownloading={setDownloading}
            setData={setData}
          />
        )}

        {view === "settings" && jawad && (
          <SettingsView data={data} setData={setData} />
        )}
      </main>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 text-slate-600">
      <div className="flex items-center gap-3">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
        Loading…
      </div>
    </div>
  );
}

function EmptyTasks({ jawad }: { jawad: boolean }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white/60 py-12 text-center">
      <p className="text-sm font-medium text-slate-500">No tasks yet</p>
      <p className="mt-1 text-xs text-slate-400">
        {jawad
          ? "Add your first task above"
          : "Jawad has not added any tasks yet"}
      </p>
    </div>
  );
}

function TaskList({
  title,
  count,
  tasks,
  session,
  rate,
  selectedId,
  taskRefs,
  showHours,
  onUpdate,
  onRemove,
}: {
  title: string;
  count: number;
  tasks: Task[];
  session: import("@/lib/types").Session;
  rate: number;
  selectedId: string | null;
  taskRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  showHours?: boolean;
  onUpdate: (id: string, patch: Partial<Task>) => void;
  onRemove: (id: string) => void;
}) {
  if (tasks.length === 0) return null;
  return (
    <section>
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
        {title}
        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600">
          {count}
        </span>
      </h2>
      <div className="space-y-3">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            session={session}
            rate={rate}
            selected={selectedId === task.id}
            showHours={showHours}
            cardRef={(el) => {
              taskRefs.current[task.id] = el;
            }}
            onUpdate={onUpdate}
            onRemove={onRemove}
          />
        ))}
      </div>
    </section>
  );
}

function TaskSidebar({
  tasks,
  filter,
  onFilterChange,
  counts,
  selectedId,
  hourlyRate,
  onSelect,
}: {
  tasks: Task[];
  filter: TaskFilter;
  onFilterChange: (f: TaskFilter) => void;
  counts: { all: number; pending: number; completed: number };
  selectedId: string | null;
  hourlyRate: number;
  onSelect: (id: string) => void;
}) {
  const labels: Record<TaskFilter, string> = {
    all: `All tasks (${counts.all})`,
    pending: `Pending (${counts.pending})`,
    completed: `Completed (${counts.completed})`,
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-4">
        <h2 className="text-sm font-semibold text-slate-800">Task list</h2>
        <select
          value={filter}
          onChange={(e) => onFilterChange(e.target.value as TaskFilter)}
          className={`${fieldCls} mt-3 cursor-pointer py-2.5 text-sm font-medium`}
        >
          <option value="all">{labels.all}</option>
          <option value="pending">{labels.pending}</option>
          <option value="completed">{labels.completed}</option>
        </select>
      </div>
      <div className="max-h-[calc(100vh-14rem)] overflow-y-auto p-2">
        {tasks.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-slate-400">
            No tasks in this filter
          </p>
        ) : (
          <ul className="space-y-1">
            {tasks.map((task) => (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => onSelect(task.id)}
                  className={`w-full rounded-xl px-3 py-2.5 text-left transition ${
                    selectedId === task.id
                      ? "bg-blue-50 ring-2 ring-blue-500/30"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        task.completed ? "bg-emerald-500" : "bg-amber-400"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-medium text-slate-900">
                        {task.description}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {formatDateLabel(task.date)}
                        {task.notes.length > 0 && (
                          <span className="ml-1 text-blue-600">
                            · {task.notes.length} note
                            {task.notes.length !== 1 ? "s" : ""}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
        <span className="mr-3">
          <span className="inline-block h-2 w-2 rounded-full bg-amber-400" />{" "}
          {counts.pending} pending
        </span>
        <span>
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />{" "}
          {counts.completed} done
        </span>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-center">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-bold text-slate-800">{value}</p>
    </div>
  );
}

function InvoiceView({
  data,
  summary,
  downloading,
  setDownloading,
  setData,
}: {
  data: import("@/lib/types").AppData;
  summary: import("@/lib/types").InvoiceSummary;
  downloading: boolean;
  setDownloading: (v: boolean) => void;
  setData: ReturnType<typeof useAppData>["setData"];
}) {
  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-slate-800">
          Invoice details
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Your name"
            value={data.settings.consultantName}
            onChange={(v) =>
              setData((d) => ({
                ...d,
                settings: { ...d.settings, consultantName: v },
              }))
            }
          />
          <Field
            label="Client name"
            value={data.settings.clientName}
            onChange={(v) =>
              setData((d) => ({
                ...d,
                settings: { ...d.settings, clientName: v },
              }))
            }
          />
          <Field
            label="Invoice number"
            value={data.settings.invoiceNo}
            onChange={(v) =>
              setData((d) => ({
                ...d,
                settings: { ...d.settings, invoiceNo: v },
              }))
            }
          />
          <Field
            label="Hourly rate (USD)"
            value={String(data.settings.hourlyRate)}
            type="number"
            onChange={(v) =>
              setData((d) => ({
                ...d,
                settings: {
                  ...d.settings,
                  hourlyRate: parseFloat(v) || 0,
                },
              }))
            }
          />
        </div>
      </section>

      <section
        id="invoice-print"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="border-b border-slate-100 bg-slate-50 px-5 py-4">
          <div className="flex justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Invoice</h2>
              <p className="text-sm text-slate-500">{data.settings.invoiceNo}</p>
            </div>
            <p className="text-sm font-medium text-slate-800">
              {formatMoney(data.settings.hourlyRate)} / hour
            </p>
          </div>
        </div>
        {summary.lines.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-slate-400">
            Complete tasks with hours to build invoice
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-800 text-left text-xs uppercase text-white">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3 text-right">Hours</th>
                  <th className="px-4 py-3 text-right">Rate</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {summary.lines.map((line, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    <td className="px-4 py-3 text-slate-600">
                      {formatDateLabel(line.date)}
                    </td>
                    <td className="px-4 py-3">{line.description}</td>
                    <td className="px-4 py-3 text-right">{line.hours.toFixed(1)}</td>
                    <td className="px-4 py-3 text-right text-slate-500">
                      {formatMoney(line.rate)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatMoney(line.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-300 bg-slate-50">
                  <td colSpan={2} className="px-4 py-4 font-bold">
                    Total
                  </td>
                  <td className="px-4 py-4 text-right font-bold">
                    {summary.totalHours.toFixed(1)}
                  </td>
                  <td className="px-4 py-4 text-right text-sm text-slate-500">
                    @ {formatMoney(data.settings.hourlyRate)}
                  </td>
                  <td className="px-4 py-4 text-right text-xl font-bold text-blue-600">
                    {formatMoney(summary.totalAmount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      <button
        type="button"
        disabled={summary.lines.length === 0 || downloading}
        onClick={async () => {
          setDownloading(true);
          try {
            await downloadInvoicePdf(data.settings, summary);
          } finally {
            setDownloading(false);
          }
        }}
        className={`${btnPrimary} w-full py-3.5`}
      >
        {downloading ? "Generating PDF…" : "Download PDF"}
      </button>
    </div>
  );
}

function SettingsView({
  data,
  setData,
}: {
  data: import("@/lib/types").AppData;
  setData: ReturnType<typeof useAppData>["setData"];
}) {
  return (
    <section className="max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-base font-semibold text-slate-800">
        Login passwords
      </h2>
      <p className="mb-4 text-sm text-slate-500">
        Change passwords for Jawad and Client accounts.
      </p>
      <div className="space-y-4">
        <Field
          label="Jawad password"
          type="password"
          value={data.auth.jawadPassword}
          onChange={(v) =>
            setData((d) => ({
              ...d,
              auth: { ...d.auth, jawadPassword: v },
            }))
          }
        />
        <Field
          label="Client password"
          type="password"
          value={data.auth.clientPassword}
          onChange={(v) =>
            setData((d) => ({
              ...d,
              auth: { ...d.auth, clientPassword: v },
            }))
          }
        />
      </div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={fieldCls}
      />
    </label>
  );
}
