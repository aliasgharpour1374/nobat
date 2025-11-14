"use client";
import React from "react";

export default function StatusBadge({
  status,
  className = "",
}: {
  status: "PENDING" | "CONFIRMED" | "CANCELED";
  className?: string;
}) {
  const map = {
    PENDING:
      "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800",
    CONFIRMED:
      "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-800",
    CANCELED:
      "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-900/20 dark:text-rose-300 dark:border-rose-800",
  } as const;
  const text =
    status === "PENDING"
      ? "در انتظار پاسخ"
      : status === "CONFIRMED"
      ? "تأیید شده"
      : "لغو شده";

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${map[status]} ${className}`}
    >
      {text}
    </span>
  );
}
