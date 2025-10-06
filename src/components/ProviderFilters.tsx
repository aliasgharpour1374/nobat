"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import React from "react";

export default function ProviderFilters() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // state از URL پر شود
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [specialtyId, setSpecialtyId] = useState(sp.get("specialtyId") ?? "");
  const [sort, setSort] = useState(sp.get("sort") ?? "new");

  useEffect(() => {
    setQ(sp.get("q") ?? "");
    setSpecialtyId(sp.get("specialtyId") ?? "");
    setSort(sp.get("sort") ?? "new");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp.toString()]);

  const { data: specialties } = useQuery({
    queryKey: ["specialties"],
    queryFn: async () => (await api.get("/specialties")).data,
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (specialtyId) params.set("specialtyId", specialtyId);
    if (sort) params.set("sort", sort);
    router.push(`${pathname}?${params.toString()}`);
  };

  const clear = () => {
    setQ("");
    setSpecialtyId("");
    setSort("new");
    router.push(pathname);
  };

  return (
    <form onSubmit={submit} className="card p-4 rounded-2xl shadow-sm">
      <div className="grid md:grid-cols-4 gap-3">
        <input
          className="border dark:border-gray-800 bg-transparent rounded-xl px-3 py-2"
          placeholder="جستجو بر اساس نام..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          className="border dark:border-gray-800 bg-transparent rounded-xl px-3 py-2"
          value={specialtyId}
          onChange={(e) => setSpecialtyId(e.target.value)}
        >
          <option value="">همه تخصص‌ها</option>
          {(specialties ?? []).map((s: any) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          className="border dark:border-gray-800 bg-transparent rounded-xl px-3 py-2"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="new">جدیدترین</option>
          <option value="price_asc">ارزان‌ترین</option>
          <option value="price_desc">گران‌ترین</option>
        </select>
        <div className="flex gap-2">
          <button className="px-4 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-gray-900">
            اعمال
          </button>
          <button
            type="button"
            onClick={clear}
            className="px-4 py-2 rounded-xl border dark:border-gray-800"
          >
            حذف فیلتر
          </button>
        </div>
      </div>
    </form>
  );
}
