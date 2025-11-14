// src/lib/confetti.ts
"use client";
import confetti from "canvas-confetti";
export function popConfetti() {
  confetti({
    particleCount: 90,
    spread: 55,
    origin: { y: 0.7 },
  });
}
