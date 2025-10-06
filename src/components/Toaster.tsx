"use client";
import React from "react";
import { Toaster } from "react-hot-toast";
export default function AppToaster() {
  return (
    <Toaster
      toastOptions={{
        style: {
          background: "var(--color-surface)",
          color: "var(--color-text)",
          border: "1px solid var(--color-border)",
          borderRadius: "12px",
        },
      }}
    />
  );
}
