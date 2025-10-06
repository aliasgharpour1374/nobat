import React from "react";

export default function ProviderSkeleton() {
  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-gray-900 dark:border-gray-800">
      <div className="h-5 w-32 bg-gray-200 dark:bg-gray-800 rounded mb-2 animate-pulse" />
      <div className="h-4 w-24 bg-gray-200 dark:bg-gray-800 rounded mb-4 animate-pulse" />
      <div className="h-4 w-full bg-gray-200 dark:bg-gray-800 rounded mb-2 animate-pulse" />
      <div className="h-4 w-3/4 bg-gray-200 dark:bg-gray-800 rounded mb-4 animate-pulse" />
      <div className="h-9 w-28 bg-gray-200 dark:bg-gray-800 rounded animate-pulse" />
    </div>
  );
}
