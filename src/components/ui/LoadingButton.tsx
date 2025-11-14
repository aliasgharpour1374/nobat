// src/components/ui/LoadingButton.tsx
"use client";
import React from "react";

export default function LoadingButton({
  loading,
  children,
  className = "btn btn-primary",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  return (
    <button className={className} disabled={loading || rest.disabled} {...rest}>
      {loading && (
        <span className="inline-block w-4 h-4 border-2 border-white/60 border-t-transparent rounded-full animate-spin ms-1" />
      )}
      {children}
    </button>
  );
}
