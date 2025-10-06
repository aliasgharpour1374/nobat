"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

type User = {
  id: number;
  name?: string | null;
  role: "CLIENT" | "PROVIDER" | "ADMIN";
};

export function useUser() {
  const q = useQuery({
    queryKey: ["auth:me"],
    queryFn: async () => {
      // باید بک‌اند /auth/me را برگرداند { id, name, role } و از کوکی JWT بخواند.
      const res = await api.get("/auth/me");
      return res.data as User;
    },
    // اجازه می‌دهیم صفحه بدون بلاک شدن رندر کنه؛ بعد دیتا میاد
    retry: false,
  });

  return {
    user: q.data ?? null,
    loading: q.isLoading,
    error: q.error as any,
    refresh: q.refetch,
  };
}
