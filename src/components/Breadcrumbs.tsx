"use client";
import Link from "next/link";

export default function Breadcrumbs({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav className="text-sm mb-2">
      {items.map((it, i) => (
        <span key={i} className="text-[var(--color-text-muted)]">
          {it.href ? (
            <Link className="hover:underline" href={it.href}>
              {it.label}
            </Link>
          ) : (
            <span className="text-[var(--color-text)]">{it.label}</span>
          )}
          {i < items.length - 1 && <span className="mx-1">›</span>}
        </span>
      ))}
    </nav>
  );
}
