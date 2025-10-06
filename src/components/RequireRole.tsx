"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

type Props = {
  children: React.ReactNode;
  allow: Array<"ADMIN" | "PROVIDER">; // نقش‌های مجاز
  fallback?: string; // مسیر هدایت، پیش‌فرض: /auth/login
};

export default function RequireRole({
  children,
  allow,
  fallback = "/auth/login",
}: Props) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(fallback);
      return;
    }
    if (!allow.includes(user.role as any)) {
      router.replace("/"); // یا صفحه‌ی 403 اختصاصی
    }
  }, [user, loading, allow, router, fallback]);

  if (loading || !user) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="card p-6 space-y-3">
          <div className="h-5 w-40 rounded bg-[var(--color-surface-soft)]" />
          <div className="h-4 w-3/5 rounded bg-[var(--color-surface-soft)]" />
          <div className="h-10 w-full rounded bg-[var(--color-surface-soft)]" />
        </div>
      </div>
    );
  }

  if (!allow.includes(user.role as any)) return null;
  return <>{children}</>;
}
