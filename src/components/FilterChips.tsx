// src/components/FilterChips.tsx
"use client";
export default function FilterChips({
  chips,
  onClear,
}: {
  chips: { label: string; onRemove?: () => void }[];
  onClear?: () => void;
}) {
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 mt-2">
      {chips.map((c, i) => (
        <span
          key={i}
          className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-full bg-[var(--color-surface-soft)]"
        >
          {c.label}
          {c.onRemove && (
            <button
              onClick={c.onRemove}
              className="ms-1 text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
            >
              ×
            </button>
          )}
        </span>
      ))}
      {onClear && (
        <button
          onClick={onClear}
          className="text-xs underline text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
        >
          حذف همه فیلترها
        </button>
      )}
    </div>
  );
}
