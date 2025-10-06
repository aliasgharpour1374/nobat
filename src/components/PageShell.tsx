"use client";
import React from "react";

export default function PageShell({
  title,
  toolbar,
  children,
}: {
  title: string;
  toolbar?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div className="card p-4 flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <h1 className="text-lg font-bold">{title}</h1>
        {toolbar ? (
          <div className="flex flex-col sm:flex-row gap-3">{toolbar}</div>
        ) : null}
      </div>
      {children}
    </div>
  );
}
