"use client";

import { useCallback, useEffect, useState } from "react";
import { getSession, login as doLogin, logout as doLogout } from "./auth";
import type { AppData, Session, UserRole } from "./types";

export function useAuth(data: AppData | null) {
  const [session, setSession] = useState<Session | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setSession(getSession());
    setChecked(true);
  }, []);

  const login = useCallback(
    (role: UserRole, password: string) => {
      if (!data) return false;
      const s = doLogin(role, password, data);
      if (s) setSession(s);
      return !!s;
    },
    [data]
  );

  const logout = useCallback(() => {
    doLogout();
    setSession(null);
  }, []);

  return { session, checked, login, logout };
}
