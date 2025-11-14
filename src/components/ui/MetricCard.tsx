// src/components/ui/MetricCard.tsx
"use client";
import React from "react";

export default function MetricCard({
  title,
  value,
  hint,
  tone = "primary",
  icon,
}: {
  title: string;
  value: React.ReactNode;
  hint?: string;
  tone?: "primary" | "green" | "orange" | "blue";
  icon?: React.ReactNode;
}) {
  const color =
    tone === "green"
      ? "text-emerald-600"
      : tone === "orange"
      ? "text-orange-600"
      : tone === "blue"
      ? "text-blue-600"
      : "text-[var(--color-primary)]";

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <div className="text-sm muted">{title}</div>
        {icon ? <div className="text-xl opacity-70">{icon}</div> : null}
      </div>
      <div className={`text-2xl font-extrabold mt-1 ${color}`}>{value}</div>
      {hint ? <div className="text-xs muted mt-1">{hint}</div> : null}
    </div>
  );
}
