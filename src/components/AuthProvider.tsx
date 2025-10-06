"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { getToken, setToken, clearToken } from "@/lib/auth";

type Me = {
  id: number;
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  role?: string | null; // مهم
};

type AuthContextType = {
  user: Me | null;
  loading: boolean;
  login: (token: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const qc = useQueryClient();
  const [user, setUser] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchMe() {
    try {
      const token = getToken();
      // دیباگ: بررسی وجود توکن
      // console.log("[Auth] token:", token);
      if (!token) {
        setUser(null);
        return;
      }
      const me = (await api.get("/auth/me")).data?.user as Me | { user?: Me };
      // اگر سرور به شکل { user: {...} } برمی‌گرداند:
      const finalMe: Me | null = (me as any)?.user ?? (me as any) ?? null;
      // دیباگ
      // console.log("[Auth] /auth/me resp:", finalMe);
      setUser(finalMe ?? null);
    } catch (e) {
      // console.log("[Auth] /auth/me error:", e);
      setUser(null);
    }
  }

  useEffect(() => {
    (async () => {
      setLoading(true);
      await fetchMe();
      setLoading(false);
    })();
  }, []);

  // وقتی در تب دیگری login شد، این تب هم sync شود:
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "token") {
        // console.log("[Auth] storage token changed -> refresh me");
        refresh();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const login = async (token: string) => {
    setToken(token);
    setLoading(true);
    await fetchMe();
    setLoading(false);
  };

  const logout = async () => {
    clearToken();
    setUser(null);
    await qc.invalidateQueries(); // کش‌ها
  };

  const refresh = async () => {
    setLoading(true);
    await fetchMe();
    setLoading(false);
  };

  const value = useMemo(
    () => ({ user, loading, login, logout, refresh }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
