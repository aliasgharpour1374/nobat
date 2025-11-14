// src/components/ui/Shimmer.tsx
"use client";
export default function Shimmer({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded bg-[var(--color-surface-soft)] ${className}`}
      aria-hidden="true"
    />
  );
}
