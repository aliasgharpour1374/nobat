// src/app/init-auth.tsx
"use client";
import { useEffect } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/store/auth";

export default function InitAuth() {
  const setAuth = useAuth((s) => s.setAuth);
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    api
      .get("/auth/me")
      .then((r) => setAuth(token, r.data))
      .catch(() => setAuth(null, null));
  }, [setAuth]);
  return null;
}
