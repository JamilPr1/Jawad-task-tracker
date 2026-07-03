"use client";

import { useRef, useState } from "react";
import {
  formatDateLabel,
  formatMoney,
  formatNoteTime,
  newNote,
} from "@/lib/invoice";
import { isJawad } from "@/lib/auth";
import { formatBytes, isImage, readFileAsAttachment } from "@/lib/notify";
import { MAX_ATTACHMENTS_PER_NOTE } from "@/lib/constants";
import { btnDanger, btnPrimary, btnSecondary, fieldCls } from "@/lib/ui";
import type { NoteAttachment, Session, Task } from "@/lib/types";

export function TaskCard({
  task,
  session,
  rate,
  selected,
  showHours,
  cardRef,
  onUpdate,
  onRemove,
}: {
  task: Task;
  session: Session;
  rate: number;
  selected?: boolean;
  showHours?: boolean;
  cardRef?: (el: HTMLDivElement | null) => void;
  onUpdate: (id: string, patch: Partial<Task>) => void;
  onRemove: (id: string) => void;
}) {
  const jawad = isJawad(session.role);
  const [editing, setEditing] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [noteText, setNoteText] = useState("");
  const [pending, setPending] = useState<NoteAttachment[]>([]);
  const [attachError, setAttachError] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [editForm, setEditForm] = useState({
    date: task.date,
    description: task.description,
    details: task.details,
  });

  const onPickFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setAttachError("");
    const room = MAX_ATTACHMENTS_PER_NOTE - pending.length;
    if (room <= 0) {
      setAttachError(`Up to ${MAX_ATTACHMENTS_PER_NOTE} files per note.`);
      return;
    }
    const picked = Array.from(files).slice(0, room);
    const added: NoteAttachment[] = [];
    for (const file of picked) {
      try {
        added.push(await readFileAsAttachment(file));
      } catch (err) {
        setAttachError(err instanceof Error ? err.message : "Could not attach file.");
      }
    }
    if (added.length) setPending((cur) => [...cur, ...added]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removePending = (id: string) =>
    setPending((cur) => cur.filter((a) => a.id !== id));

  const saveEdit = () => {
    if (!editForm.description.trim()) return;
    onUpdate(task.id, {
      date: editForm.date,
      description: editForm.description.trim(),
      details: editForm.details.trim(),
      updatedAt: new Date().toISOString(),
    });
    setEditing(false);
  };

  const addNote = () => {
    const text = noteText.trim();
    if (!text && pending.length === 0) return;
    onUpdate(task.id, {
      notes: [
        ...task.notes,
        newNote(text, session.role, session.displayName, pending),
      ],
      updatedAt: new Date().toISOString(),
    });
    setNoteText("");
    setPending([]);
    setAttachError("");
  };

  return (
    <div
      ref={cardRef}
      className={`rounded-2xl border bg-white shadow-sm transition ${
        selected
          ? "border-blue-400 ring-2 ring-blue-500/20"
          : showHours
            ? "border-emerald-200/80"
            : "border-slate-200"
      }`}
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          {jawad && !showHours && (
            <button
              type="button"
              onClick={() =>
                onUpdate(task.id, {
                  completed: true,
                  updatedAt: new Date().toISOString(),
                })
              }
              className="shrink-0 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              Done
            </button>
          )}
          {showHours && (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              ✓
            </span>
          )}
          {!jawad && !task.completed && (
            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
          )}

          <div className="min-w-0 flex-1">
            {editing ? (
              <div className="space-y-3">
                <input
                  type="date"
                  value={editForm.date}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, date: e.target.value }))
                  }
                  className={fieldCls}
                />
                <input
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="Task title"
                  className={fieldCls}
                />
                <textarea
                  value={editForm.details}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, details: e.target.value }))
                  }
                  placeholder="Task details / description"
                  rows={3}
                  className={`${fieldCls} resize-none`}
                />
                <div className="flex gap-2">
                  <button type="button" onClick={saveEdit} className={btnPrimary}>
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className={btnSecondary}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold leading-snug text-slate-900">
                      {task.description}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatDateLabel(task.date)}
                      {!task.completed && (
                        <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">
                          Pending
                        </span>
                      )}
                      {task.completed && (
                        <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800">
                          Completed
                        </span>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpanded((e) => !e)}
                    className="shrink-0 text-xs text-slate-400 hover:text-slate-600"
                  >
                    {expanded ? "Collapse" : "Expand"}
                  </button>
                </div>

                {task.details && (
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {task.details}
                  </p>
                )}

                {jawad && showHours && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3">
                    <label className="text-sm font-medium text-slate-700">
                      Hours worked
                    </label>
                    <input
                      type="number"
                      min="0.25"
                      step="0.25"
                      value={task.hours ?? ""}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        onUpdate(task.id, {
                          hours: Number.isFinite(v) ? v : null,
                          updatedAt: new Date().toISOString(),
                        });
                      }}
                      placeholder="0.0"
                      className={`${fieldCls} w-24 text-center font-semibold`}
                    />
                    {task.hours != null && task.hours > 0 && (
                      <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                        {formatMoney(task.hours * rate)} on invoice
                      </span>
                    )}
                  </div>
                )}

                {!jawad && task.completed && task.hours != null && task.hours > 0 && (
                  <p className="mt-2 text-xs text-slate-500">
                    {task.hours}h logged · {formatMoney(task.hours * rate)}
                  </p>
                )}
              </>
            )}
          </div>

          {jawad && !editing && (
            <div className="flex shrink-0 flex-col gap-1">
              <button
                type="button"
                onClick={() => {
                  setEditForm({
                    date: task.date,
                    description: task.description,
                    details: task.details,
                  });
                  setEditing(true);
                  setExpanded(true);
                }}
                className="rounded-lg px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => onRemove(task.id)}
                className={btnDanger}
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {expanded && !editing && (
        <div className="border-t border-slate-100 bg-slate-50/80 px-4 py-4">
          <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Notes & updates
            {task.notes.length > 0 && (
              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                {task.notes.length}
              </span>
            )}
          </h4>

          {task.notes.length === 0 ? (
            <p className="mb-3 text-xs text-slate-400">
              No notes yet. {jawad ? "You or the client" : "You"} can add updates below.
            </p>
          ) : (
            <ul className="mb-4 max-h-48 space-y-2 overflow-y-auto">
              {task.notes.map((note) => (
                <li
                  key={note.id}
                  className={`rounded-xl border px-3 py-2.5 text-sm ${
                    note.author === "jawad"
                      ? "border-blue-100 bg-blue-50/80"
                      : "border-violet-100 bg-violet-50/80"
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold ${
                        note.author === "jawad"
                          ? "text-blue-800"
                          : "text-violet-800"
                      }`}
                    >
                      {note.authorName}
                      <span className="ml-1 font-normal text-slate-500">
                        ({note.author === "jawad" ? "Consultant" : "Client"})
                      </span>
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {formatNoteTime(note.createdAt)}
                    </span>
                  </div>
                  {note.text && (
                    <p className="whitespace-pre-wrap text-slate-800">{note.text}</p>
                  )}
                  {note.attachments.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {note.attachments.map((att) =>
                        isImage(att.type) ? (
                          <a
                            key={att.id}
                            href={att.dataUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block overflow-hidden rounded-lg border border-slate-200 bg-white"
                            title={`${att.name} · ${formatBytes(att.size)}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={att.dataUrl}
                              alt={att.name}
                              className="h-24 w-24 object-cover"
                            />
                          </a>
                        ) : (
                          <a
                            key={att.id}
                            href={att.dataUrl}
                            download={att.name}
                            className="flex max-w-[220px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
                            title={`Download ${att.name}`}
                          >
                            <span className="text-base">📄</span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-medium text-slate-800">
                                {att.name}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                {formatBytes(att.size)}
                              </span>
                            </span>
                          </a>
                        )
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {pending.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {pending.map((att) => (
                <div
                  key={att.id}
                  className="relative flex items-center gap-2 rounded-lg border border-slate-200 bg-white py-1.5 pl-1.5 pr-6 text-xs"
                >
                  {isImage(att.type) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={att.dataUrl}
                      alt={att.name}
                      className="h-8 w-8 rounded object-cover"
                    />
                  ) : (
                    <span className="text-base">📄</span>
                  )}
                  <span className="max-w-[140px] truncate text-slate-700">
                    {att.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => removePending(att.id)}
                    className="absolute right-1 top-1 text-slate-400 hover:text-red-500"
                    aria-label={`Remove ${att.name}`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {attachError && (
            <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
              {attachError}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  addNote();
                }
              }}
              placeholder={
                jawad
                  ? "Add a note or update for the client…"
                  : "Add feedback or notes for Jawad…"
              }
              rows={2}
              className={`${fieldCls} flex-1 resize-none`}
            />
            <div className="flex shrink-0 gap-2 self-end sm:flex-col sm:self-auto">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.zip"
                className="hidden"
                onChange={(e) => onPickFiles(e.target.files)}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`${btnSecondary} whitespace-nowrap`}
                title="Attach images or files"
              >
                Attach
              </button>
              <button
                type="button"
                onClick={addNote}
                disabled={!noteText.trim() && pending.length === 0}
                className={btnPrimary}
              >
                Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
