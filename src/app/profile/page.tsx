"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function ProfilePage() {
  const { data, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await api.get("/auth/me")).data,
  });

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <div className="card p-6 rounded-2xl dark:bg-gray-900 border dark:border-gray-800 shadow-sm">
        <h1 className="text-xl font-bold mb-4">پروفایل</h1>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-10 rounded-xl bg-gray-200 dark:bg-gray-800 animate-pulse"
              />
            ))}
          </div>
        ) : data ? (
          <div className="space-y-2 text-sm">
            <div>
              <b>نام:</b> {data.name}
            </div>
            <div>
              <b>موبایل:</b> {data.phone}
            </div>
            {data.email && (
              <div>
                <b>ایمیل:</b> {data.email}
              </div>
            )}
            <div>
              <b>نقش:</b> {data.role}
            </div>
            <div>
              <b>شناسه:</b> {data.id}
            </div>
          </div>
        ) : (
          <div className="card text-sm text-gray-600 dark:text-gray-300">
            اطلاعاتی یافت نشد.
          </div>
        )}
      </div>
    </div>
  );
}
