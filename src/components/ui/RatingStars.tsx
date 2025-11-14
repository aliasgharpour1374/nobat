// src/components/ui/RatingStars.tsx
"use client";
import React from "react";

export default function RatingStars({
  value = 0,
  size = 14,
}: {
  value?: number;
  size?: number;
}) {
  const full = Math.floor(value);
  const half = value - full >= 0.5;
  const empty = 5 - full - (half ? 1 : 0);

  const Star = ({ fill = "currentColor" }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" className="inline">
      <path
        fill={fill}
        d="m12 17.27 5.18 3.05-1.64-5.81L20 9.24l-5.92-.51L12 3 9.92 8.73 4 9.24l4.46 5.27L6.82 20.3z"
      />
    </svg>
  );

  const HalfStar = () => (
    <svg width={size} height={size} viewBox="0 0 24 24" className="inline">
      <defs>
        <linearGradient id="half">
          <stop offset="50%" stopColor="currentColor" />
          <stop offset="50%" stopColor="transparent" />
        </linearGradient>
      </defs>
      <path
        fill="url(#half)"
        stroke="currentColor"
        d="m12 17.27 5.18 3.05-1.64-5.81L20 9.24l-5.92-.51L12 3 9.92 8.73 4 9.24l4.46 5.27L6.82 20.3z"
      />
    </svg>
  );

  return (
    <span className="text-yellow-500 align-middle">
      {Array.from({ length: full }).map((_, i) => (
        <Star key={`f${i}`} />
      ))}
      {half && <HalfStar />}
      {Array.from({ length: empty }).map((_, i) => (
        <Star key={`e${i}`} fill="none" />
      ))}
    </span>
  );
}
