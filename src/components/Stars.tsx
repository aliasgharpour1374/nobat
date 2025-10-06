import React from "react";

export default function Stars({ value = 0 }: { value?: number }) {
  const v = Math.round(value);
  return (
    <div className="inline-flex gap-0.5 text-yellow-500">
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i}>{i < v ? "★" : "☆"}</span>
      ))}
    </div>
  );
}
