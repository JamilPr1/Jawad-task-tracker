"use client";

import { useState } from "react";
import { APP_NAME } from "@/lib/constants";
import type { UserRole } from "@/lib/types";
import { btnPrimary, fieldCls } from "@/lib/ui";

export function LoginScreen({
  onLogin,
}: {
  onLogin: (role: UserRole, password: string) => boolean;
}) {
  const [role, setRole] = useState<UserRole>("jawad");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!password.trim()) {
      setError("Enter your password.");
      return;
    }
    if (!onLogin(role, password)) {
      setError("Incorrect password. Try again.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50 to-slate-200 p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-slate-900">{APP_NAME}</h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in to manage or review consulting tasks
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg">
          <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            {(
              [
                { id: "jawad" as const, label: "Jawad", sub: "Consultant" },
                { id: "client" as const, label: "Client", sub: "Reviewer" },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setRole(r.id);
                  setError("");
                }}
                className={`rounded-lg px-3 py-3 text-center transition ${
                  role === r.id
                    ? "bg-white shadow-sm ring-1 ring-slate-200"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <p className="text-sm font-semibold text-slate-900">{r.label}</p>
                <p className="text-[11px] text-slate-500">{r.sub}</p>
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">
                Password
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  role === "jawad" ? "Consultant password" : "Client password"
                }
                className={fieldCls}
                autoFocus
              />
            </label>

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}

            <button type="submit" className={`${btnPrimary} w-full py-3`}>
              Sign in as {role === "jawad" ? "Jawad" : "Client"}
            </button>
          </form>

          <div className="mt-5 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
            <p className="font-medium text-slate-700">Default passwords</p>
            <p className="mt-1">Jawad: <code className="text-slate-800">jawad123</code></p>
            <p>Client: <code className="text-slate-800">client123</code></p>
            <p className="mt-2 text-[11px]">
              Jawad can change passwords from Settings after login.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
