"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import PageShell from "@/components/PageShell";

// ===== Types =====
type Specialty = { id: number; name: string };
type ProviderUser = { name?: string | null };
type Provider = {
  id: number;
  user?: ProviderUser | null;
  specialty?: Specialty | null;
  price?: number | null;
  rating?: number | null;
};
type ProvidersResponse = {
  items: Provider[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};
const LS_KEY = "providers.filters.v1";

// ===== Skeleton =====
function SkeletonCard() {
  return (
    <div className="card p-4 space-y-3">
      <div className="h-4 w-2/3 rounded bg-[var(--color-surface-soft)]" />
      <div className="h-3 w-1/3 rounded bg-[var(--color-surface-soft)]" />
      <div className="h-3 w-1/2 rounded bg-[var(--color-surface-soft)]" />
      <div className="h-8 w-full rounded bg-[var(--color-surface-soft)]" />
    </div>
  );
}

export default function ProvidersPage() {
  const router = useRouter();
  const params = useSearchParams();

  // ===== Initial state from URL =====
  const [page, setPage] = useState<number>(() =>
    Number(params.get("page") ?? 1)
  );
  const [q, setQ] = useState<string>(() => params.get("q") ?? "");
  const [filterSpec, setFilterSpec] = useState<number | undefined>(() => {
    const s = params.get("specialtyId");
    return s ? Number(s) : undefined;
  });
  const [sort, setSort] = useState<string | undefined>(
    () => params.get("sort") ?? undefined
  );

  // ===== Sync state -> URL =====
  useEffect(() => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (filterSpec) sp.set("specialtyId", String(filterSpec));
    if (sort) sp.set("sort", sort);
    sp.set("page", String(page));
    router.replace(`/providers?${sp.toString()}`);
  }, [q, filterSpec, sort, page, router]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const payload = { q, filterSpec, sort, page };
    try {
      window.localStorage.setItem(LS_KEY, JSON.stringify(payload));
    } catch {}
  }, [q, filterSpec, sort, page]);

  // خواندن از URL:
  const initialPage = Number(params.get("page") ?? 1);
  const initialQ = params.get("q") ?? "";
  const initialSpec = (() => {
    const s = params.get("specialtyId");
    return s ? Number(s) : undefined;
  })();
  const initialSort = params.get("sort") ?? undefined;

  // اگر URL خالی بود، از localStorage بخوان:
  let storageQ = initialQ;
  let storageSpec = initialSpec;
  let storageSort = initialSort;
  let storagePage = initialPage;

  if (!params.get("q") && !params.get("specialtyId") && !params.get("sort")) {
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(LS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          storageQ = parsed.q ?? storageQ;
          storageSpec = parsed.filterSpec ?? storageSpec;
          storageSort = parsed.sort ?? storageSort;
          storagePage = parsed.page ?? storagePage;
        }
      } catch {}
    }
  }

  // ===== Fetch specialties =====
  const {
    data: specialties,
    isLoading: loadingSpecs,
    isError: specsError,
  } = useQuery<Specialty[]>({
    queryKey: ["specialties"],
    queryFn: async () => (await api.get("/specialties")).data,
  });

  // ===== Fetch providers =====
  const {
    data,
    isLoading,
    isFetching,
    isError: providersError,
  } = useQuery<ProvidersResponse>({
    queryKey: ["providers", page, q, filterSpec, sort],
    queryFn: async () => {
      const res = await api.get("/providers", {
        params: {
          page,
          pageSize: 12,
          q: q.trim() || undefined,
          specialtyId: filterSpec,
          sort,
        },
      });
      return res.data;
    },
    placeholderData: keepPreviousData,
  });

  const items: Provider[] = Array.isArray(data?.items) ? data!.items : [];
  const totalPages = data?.totalPages ?? 1;

  // ===== Toolbar =====
  const toolbar = (
    <>
      <input
        className="input sm:w-64"
        placeholder="جستجو (نام، توضیح، ...)"
        value={q}
        onChange={(e) => {
          setPage(1);
          setQ(e.target.value);
        }}
      />

      <select
        className="select sm:w-56"
        disabled={loadingSpecs || specsError}
        value={filterSpec ?? ""}
        onChange={(e) => {
          const val = e.target.value;
          setPage(1);
          setFilterSpec(val ? Number(val) : undefined);
        }}
      >
        <option value="">همه تخصص‌ها</option>
        {(specialties ?? []).map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>

      <select
        className="select sm:w-48"
        value={sort ?? ""}
        onChange={(e) => {
          setPage(1);
          setSort(e.target.value || undefined);
        }}
      >
        <option value="">مرتب‌سازی</option>
        <option value="price_asc">ارزان‌ترین</option>
        <option value="price_desc">گران‌ترین</option>
        <option value="rating_desc">بیشترین امتیاز</option>
        <option value="rating_asc">کمترین امتیاز</option>
      </select>
    </>
  );

  // ===== Render =====
  return (
    <PageShell title="ارائه‌دهندگان" toolbar={toolbar}>
      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : providersError ? (
        <div className="card p-6 text-center">خطا در دریافت لیست.</div>
      ) : items.length === 0 ? (
        <div className="card p-6 text-center muted">نتیجه‌ای یافت نشد.</div>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((p) => (
              <div key={p.id} className="card p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">
                    {p.user?.name ?? "بدون‌نام"}
                  </h3>
                  {typeof p.rating === "number" && (
                    <span className="badge">⭐ {p.rating.toFixed(1)}</span>
                  )}
                </div>
                <div className="muted text-sm">
                  {p.specialty?.name ?? "بدون تخصص"}
                </div>
                <div className="text-sm">
                  هزینه: {p.price?.toLocaleString?.() ?? 0} تومان
                </div>

                <Link
                  href={`/providers/${p.id}`}
                  className="btn btn-primary w-full mt-2"
                >
                  مشاهده و رزرو
                </Link>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-center gap-2 mt-4">
            <button
              className="btn"
              onClick={() => setPage((n) => Math.max(1, n - 1))}
              disabled={page === 1 || isFetching}
            >
              قبلی
            </button>
            <span className="badge">
              صفحه {page} از {totalPages}
            </span>
            <button
              className="btn"
              onClick={() => setPage((n) => Math.min(totalPages, n + 1))}
              disabled={page === totalPages || isFetching}
            >
              بعدی
            </button>
          </div>
        </>
      )}
    </PageShell>
  );
}
