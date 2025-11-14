// src/components/ProvinceCityFilter.tsx
"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useMemo } from "react";

export default function ProvinceCityFilter({
  compact = false,
  redirectTo = "/providers",
}: {
  compact?: boolean;
  redirectTo?: string;
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const pathname = usePathname();

  const province = sp.get("province") ?? "";
  const city = sp.get("city") ?? "";

  // Provinces
  const { data: provinces, isLoading: loadingProv } = useQuery<string[]>({
    queryKey: ["geo:provinces"],
    queryFn: async () => (await api.get("/providers/provinces")).data,
    staleTime: 5 * 60 * 1000,
  });

  // Cities depends on province
  const { data: cities, isLoading: loadingCity } = useQuery<string[]>({
    queryKey: ["geo:cities", province],
    queryFn: async () =>
      (await api.get("/providers/cities", { params: { province } })).data,
    enabled: !!province,
    staleTime: 5 * 60 * 1000,
  });

  const containerCls = compact ? "flex gap-2" : "flex gap-2 items-center";
  const selectCls = "select";

  function replaceUrl(next: Record<string, string | undefined>) {
    // از پارامترهای فعلی استفاده می‌کنیم ولی به /providers می‌بریم
    const params = new URLSearchParams(sp.toString());
    Object.entries(next).forEach(([k, v]) => {
      if (!v) params.delete(k);
      else params.set(k, String(v));
    });
    // تغییر فیلتر => page=1
    params.set("page", "1");
    router.replace(`${redirectTo}?${params.toString()}`);
  }

  return (
    <div className={containerCls}>
      {/* Province */}
      <select
        className={selectCls}
        value={province}
        onChange={(e) => {
          const p = e.target.value;
          replaceUrl({
            province: p || undefined,
            city: undefined, // با تغییر استان، شهر را پاک می‌کنیم
          });
        }}
        aria-label="انتخاب استان"
      >
        <option value="">همه استان‌ها</option>
        {(provinces ?? []).map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>

      {/* City */}
      <select
        className={selectCls}
        value={city}
        onChange={(e) =>
          replaceUrl({
            city: e.target.value || undefined,
          })
        }
        disabled={!province || loadingCity}
        aria-label="انتخاب شهر"
      >
        <option value="">همه شهرها</option>
        {(cities ?? []).map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
    </div>
  );
}
