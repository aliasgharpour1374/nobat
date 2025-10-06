"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { api } from "@/lib/api";
import React from "react";

export default function SpecialtyGrid() {
  const { data, isLoading } = useQuery({
    queryKey: ["specialties"],
    queryFn: async () => (await api.get("/specialties")).data,
  });

  if (isLoading) {
    return (
      <section className="max-w-6xl mx-auto px-4 py-10">
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-gray-200 animate-pulse"
            />
          ))}
        </div>
      </section>
    );
  }

  const items = data ?? [];

  return (
    <section className="max-w-6xl mx-auto px-4 py-10">
      <h2 className="text-xl font-bold mb-4">دسته‌بندی خدمات</h2>
      <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
        {items.map((s: any) => (
          <Link
            key={s.id}
            href={`/providers?specialtyId=${s.id}`}
            className="p-5 rounded-2xl bg-white border shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="text-lg font-semibold">{s.name}</div>
            <div className="text-gray-500 text-sm mt-1">{s.icon ?? "—"}</div>
          </Link>
        ))}
        {items.length === 0 && (
          <div className="p-6 rounded-2xl bg-white border text-gray-500">
            هنوز دسته‌بندی ثبت نشده است.
          </div>
        )}
      </div>
    </section>
  );
}
