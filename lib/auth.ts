import { SESSION_KEY } from "./constants";
import type { AppData, Session, UserRole } from "./types";

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function setSession(session: Session | null) {
  if (typeof window === "undefined") return;
  if (session) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    sessionStorage.removeItem(SESSION_KEY);
  }
}

export function login(
  role: UserRole,
  password: string,
  data: AppData
): Session | null {
  const expected =
    role === "jawad" ? data.auth.jawadPassword : data.auth.clientPassword;
  if (password !== expected) return null;

  const session: Session = {
    role,
    displayName: role === "jawad" ? data.settings.consultantName : data.settings.clientName || "Client",
  };
  setSession(session);
  return session;
}

export function logout() {
  setSession(null);
}

export function isJawad(role: UserRole) {
  return role === "jawad";
}
