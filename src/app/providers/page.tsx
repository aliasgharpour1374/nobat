"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import PageShell from "@/components/PageShell";
import EmptyState from "@/components/EmptyState";
import { LOTTIES } from "@/lib/lotties";
import { motion } from "framer-motion";
import Breadcrumbs from "@/components/Breadcrumbs";
import FilterChips from "@/components/FilterChips";

/* ---------- Types ---------- */
type Specialty = { id: number; name: string };
type ProviderUser = { id?: number; name?: string | null };
type Provider = {
  id: number;
  user?: ProviderUser | null;
  specialty?: Specialty | null;
  price?: number | null;
  rating?: number | null;
  province?: string | null;
  city?: string | null;
  address?: string | null;
};
type ProvidersResponse = {
  items: Provider[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

/* ---------- UI ---------- */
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

function normalize(s?: string | null) {
  return (s ?? "").trim();
}

/* ---------- Page ---------- */
export default function ProvidersPage() {
  const router = useRouter();
  const sp = useSearchParams();

  // پارامترها از URL (این دو مقدار استان/شهر را ProvinceCityFilter در Navbar مدیریت می‌کند)
  const page = Math.max(1, Number(sp.get("page") ?? 1));
  const q = normalize(sp.get("q"));
  const sort = normalize(sp.get("sort")) || undefined;
  const province = normalize(sp.get("province")); // ← می‌آید از Navbar
  const city = normalize(sp.get("city")); // ← می‌آید از Navbar
  const specialtiesProviders = normalize(sp.get("specialties")); // ← می‌آید از Navbar
  const specialtyId = (() => {
    const s = sp.get("specialtyId");
    return s ? Number(s) : undefined;
  })();

  // به‌روزرسانی QueryString
  function updateQuery(
    next: Partial<Record<string, string | number | undefined>>
  ) {
    const params = new URLSearchParams(sp.toString());

    Object.entries(next).forEach(([k, v]) => {
      if (v === undefined || v === "" || v === null) params.delete(k);
      else params.set(k, String(v));
    });

    // تغییر فیلترها => صفحه 1
    if ("q" in next || "specialtyId" in next || "sort" in next) {
      params.set("page", "1");
    } else if (!params.get("page")) {
      params.set("page", "1");
    }

    router.replace(`/providers?${params.toString()}`);
  }

  // تخصص‌ها
  const { data: specialties, isLoading: loadingSpecs } = useQuery<Specialty[]>({
    queryKey: ["specialties"],
    queryFn: async () => (await api.get("/specialties")).data,
    staleTime: 60_000,
  });

  // لیست ارائه‌دهندگان
  const { data, isLoading, isFetching, isError } = useQuery<ProvidersResponse>({
    queryKey: ["providers", page, q, specialtyId, sort, province, city],
    queryFn: async () => {
      const paramsObj: any = {
        page,
        pageSize: 12,
        q: q || undefined,
        specialtyId,
        sort,
        province: province || undefined, // ← استان
        city: city || undefined, // ← شهر
      };
      // اگر خواستی در کنسول ببینی:
      // console.log("[FE] /providers params =", paramsObj);
      const res = await api.get("/providers", { params: paramsObj });
      return res.data;
    },
    placeholderData: keepPreviousData,
  });

  const items = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;

  // Toolbar (بدون سلکت شهر/استان؛ چون از Navbar می‌آیند)
  const toolbar = (
    <>
      <input
        className="input sm:w-64"
        placeholder="جستجو (نام، آدرس، ...)"
        value={q}
        onChange={(e) => updateQuery({ q: e.target.value })}
      />

      <select
        className="select sm:w-56"
        disabled={loadingSpecs}
        value={specialtyId ?? ""}
        onChange={(e) => {
          const val = e.target.value;
          updateQuery({ specialtyId: val ? Number(val) : undefined });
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
        onChange={(e) => updateQuery({ sort: e.target.value || undefined })}
      >
        <option value="">مرتب‌سازی</option>
        <option value="price_asc">ارزان‌ترین</option>
        <option value="price_desc">گران‌ترین</option>
        <option value="rating_desc">بیشترین امتیاز</option>
        <option value="rating_asc">کمترین امتیاز</option>
      </select>
    </>
  );

  const chips = [];
  if (q)
    chips.push({
      label: `جستجو: ${q}`,
      onRemove: () => updateQuery({ q: "" }),
    });
  if (specialtyId)
    chips.push({
      label: `تخصص: ${specialtiesProviders}`,
      onRemove: () => updateQuery({ specialtyId: undefined }),
    });
  if (province)
    chips.push({
      label: `استان: ${province}`,
      onRemove: () => updateQuery({ province: undefined }),
    });
  if (city)
    chips.push({
      label: `شهر: ${city}`,
      onRemove: () => updateQuery({ city: undefined }),
    });

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "خانه", href: "/" },
          { label: "ارائه‌دهندگان", href: "/providers" },
        ]}
      />

      <FilterChips
        chips={chips}
        onClear={() =>
          updateQuery({
            q: "",
            specialtiesProviders: undefined,
            specialtyId: undefined,
            province: undefined,
            city: undefined,
          })
        }
      />
      <PageShell title="ارائه‌دهندگان" toolbar={toolbar}>
        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : isError ? (
          <div className="card p-6 text-center">خطا در دریافت لیست.</div>
        ) : isError ? (
          <EmptyState
            title="خطا در دریافت لیست ارائه‌دهندگان"
            subtitle="لطفاً صفحه را رفرش کنید یا بعداً تلاش کنید."
            lottie={LOTTIES.error}
            size="md"
          />
        ) : items.length === 0 ? (
          <EmptyState
            title={
              province || city
                ? "برای این استان/شهر فعلاً ارائه‌دهنده‌ای ثبت نشده"
                : "نتیجه‌ای مطابق جستجو یافت نشد"
            }
            subtitle={
              <>
                {province || city
                  ? "می‌توانید فیلترها را تغییر دهید یا همهٔ شهرها را انتخاب کنید."
                  : "شاید فیلتر تخصص یا جستجو را تغییر دهید."}
              </>
            }
            lottie={LOTTIES.emptyProviders}
            size="lg"
            ctaHref="/providers"
            ctaLabel="حذف فیلترها"
          />
        ) : (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((p, idx) => (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: idx * 0.03,
                    duration: 0.25,
                    ease: "easeOut",
                  }}
                  className="card p-4 space-y-2 hover:shadow-lg transition-shadow"
                >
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

                  <div className="text-xs muted">
                    {p.province ? `استان: ${p.province}` : "استان: —"}
                  </div>
                  <div className="text-xs muted">
                    {p.city ? `شهر: ${p.city}` : "شهر: —"}
                  </div>

                  <div className="text-xs muted line-clamp-1">
                    {p.address ? `آدرس: ${p.address}` : "آدرس: —"}
                  </div>

                  <Link
                    href={`/providers/${p.id}`}
                    className="btn btn-primary w-full mt-2"
                  >
                    مشاهده و رزرو
                  </Link>
                </motion.div>
              ))}
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-center gap-2 mt-4">
              <button
                className="btn"
                onClick={() => updateQuery({ page: Math.max(1, page - 1) })}
                disabled={page === 1 || isFetching}
              >
                قبلی
              </button>
              <span className="badge">
                صفحه {page} از {totalPages}
              </span>
              <button
                className="btn"
                onClick={() =>
                  updateQuery({ page: Math.min(totalPages, page + 1) })
                }
                disabled={page === totalPages || isFetching}
              >
                بعدی
              </button>
            </div>
          </>
        )}
      </PageShell>
    </>
  );
}
