"use client";
import React from "react";

type Kind =
  | "pending"
  | "confirmed"
  | "canceled"
  | "success"
  | "warning"
  | "info";

export default function StatusPill({
  kind,
  children,
  title,
}: {
  kind: Kind;
  children?: React.ReactNode;
  title?: string;
}) {
  const s: Record<Kind, string> = {
    pending:
      "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/30",
    confirmed:
      "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-400/10 dark:text-emerald-300 dark:border-emerald-400/30",
    canceled:
      "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-400/10 dark:text-rose-300 dark:border-rose-400/30",
    success:
      "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-400/10 dark:text-emerald-300 dark:border-emerald-400/30",
    warning:
      "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/30",
    info: "bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-400/10 dark:text-blue-300 dark:border-blue-400/30",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs ${s[kind]}`}
      title={title}
    >
      {children}
    </span>
  );
}
