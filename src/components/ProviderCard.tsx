import Link from "next/link";
import React from "react";

type Provider = {
  id: number;
  price: number;
  bio?: string | null;
  user?: { name?: string | null };
  specialty?: { name?: string | null };
};

export default function ProviderCard({ p }: { p: Provider }) {
  return (
    <div className="p-5 rounded-2xl bg-gray-800 dark:bg-gray-900 border dark:border-gray-800 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-semibold text-lg">
            {p.user?.name ?? "بدون‌نام"}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            {p.specialty?.name ?? "—"}
          </div>
        </div>
        <div className="text-sm px-3 py-1 rounded-full bg-gray-100 dark:bg-gray-800">
          {p.price} تومان
        </div>
      </div>
      {p.bio && (
        <p className="text-sm text-gray-600 dark:text-gray-300 mt-3 line-clamp-2">
          {p.bio}
        </p>
      )}
      <div className="mt-4">
        <Link
          href={`/providers/${p.id}`}
          className="px-4 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-gray-900 text-sm"
        >
          مشاهده و رزرو
        </Link>
      </div>
    </div>
  );
}
