"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import PageShell from "@/components/PageShell";
import { useAuth } from "@/components/AuthProvider";
import Hero from "@/components/Hero"; // ✅ Hero را وارد کردیم
import StatusPill from "@/components/StatusPill";
import HeroCarousel from "@/components/HeroCarousel";
import { i } from "node_modules/framer-motion/dist/types.d-BJcRxCew";

/* ---------------- Types ---------------- */
type Specialty = { id: number; name: string };

type ProviderMine = {
  id: number;
  price?: number | null;
  rating?: number | null;
  city?: string | null;
  address?: string | null;
  user?: { id: number; name?: string | null } | null;
  specialty?: { id: number; name: string } | null;
};

type Provider = {
  id: number;
  user?: { name?: string | null } | null;
  specialty?: Specialty | null;
  price?: number | null;
  rating?: number | null;
  address?: string | null;
  city?: string | null;
  province?: string | null;
};

type AppointmentStatus = "PENDING" | "CONFIRMED" | "CANCELED";
type Appointment = {
  id: number;
  providerId: number;
  clientId: number | null;
  scheduleId: number;
  date: string; // ISO
  status: AppointmentStatus;
  client?: { id: number; name: string; phone: string } | null;
  schedule?: { startTime?: string; endTime?: string } | null;
};
type Paged<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};
type WalletResp = { balance: number };

/* ---------------- Helpers ---------------- */
const fmtDT = (v?: string) => (v ? new Date(v).toLocaleString() : "—");
const rials = (n?: number | null) => (n ?? 0).toLocaleString() + " تومان";

/* ============= Shared small UI ============= */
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

function StatCard({
  title,
  value,
  hint,
  accent = "primary",
}: {
  title: string;
  value: React.ReactNode;
  hint?: string;
  accent?: "primary" | "green" | "orange" | "blue";
}) {
  const color =
    accent === "green"
      ? "text-green-600"
      : accent === "orange"
      ? "text-orange-600"
      : accent === "blue"
      ? "text-blue-600"
      : "text-[var(--color-primary)]";
  return (
    <div className="card p-4">
      <div className="text-sm muted">{title}</div>
      <div className={`text-2xl font-extrabold mt-1 ${color}`}>{value}</div>
      {hint ? <div className="text-xs muted mt-1">{hint}</div> : null}
    </div>
  );
}

const SLIDES = [
  { src: "/hero/poost.avif", caption: "نوبت‌گیری اینترنتی انواع پزشک" },
  { src: "/hero/barber.webp", caption: "وقت آرایشگاه را آنلاین رزرو کن" },
  { src: "/hero/teacher.webp", caption: "مربی و کلاس خصوصی، وقت رزرو کن" },
  { src: "/hero/hoghogh.webp", caption: "تعمیرکار و خدمات فنی نزدیک" },
  { src: "/hero/sport.jpeg", caption: "تعمیرکار و خدمات فنی نزدیک" },
];
/* ============= Provider Home ============= */
function ProviderHome() {
  /** provider/mine */
  const { data: provider, isLoading: loadingProvider } = useQuery<ProviderMine>(
    {
      queryKey: ["providers:mine"],
      queryFn: async () => (await api.get("/providers/mine")).data,
      staleTime: 5_000,
    }
  );

  const providerId = provider?.id;

  /** pending count (در انتظار پاسخ) → از total استفاده می‌کنیم */
  const { data: pending } = useQuery<Paged<Appointment>>({
    queryKey: ["home:provider:pending", providerId],
    enabled: !!providerId,
    queryFn: async () =>
      (
        await api.get("/appointments/provider", {
          params: { providerId, status: "PENDING", page: 1, pageSize: 1 },
        })
      ).data,
    staleTime: 5_000,
  });

  /** confirmed list (برای محاسبهٔ امروز) */
  const { data: confirmedPage } = useQuery<Paged<Appointment>>({
    queryKey: ["home:provider:confirmed", providerId],
    enabled: !!providerId,
    queryFn: async () =>
      (
        await api.get("/appointments/provider", {
          params: { providerId, status: "CONFIRMED", page: 1, pageSize: 100 },
        })
      ).data,
    staleTime: 5_000,
  });

  /** wallet */
  const { data: wallet } = useQuery<WalletResp>({
    queryKey: ["wallet"],
    queryFn: async () => (await api.get("/wallet")).data,
    staleTime: 5_000,
  });

  /** last 5 appointments */
  const { data: lastAppointments } = useQuery<Paged<Appointment>>({
    queryKey: ["home:provider:last", providerId],
    enabled: !!providerId,
    queryFn: async () =>
      (
        await api.get("/appointments/provider", {
          params: { providerId, page: 1, pageSize: 5 },
        })
      ).data,
    staleTime: 5_000,
  });

  /** today confirmed count (سمت UI) */
  const todayConfirmedCount = useMemo(() => {
    const items = confirmedPage?.items ?? [];
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const d = now.getDate();
    return items.filter((a) => {
      const st = a.schedule?.startTime ?? a.date;
      if (!st) return false;
      const t = new Date(st);
      return t.getFullYear() === y && t.getMonth() === m && t.getDate() === d;
    }).length;
  }, [confirmedPage]);

  const ratingDisplay =
    provider?.rating != null ? Number(provider.rating).toFixed(1) : "—";

  return (
    <PageShell
      title="خانهٔ ارائه‌دهنده"
      toolbar={
        <>
          <Link href="/dashboard" className="btn btn-primary">
            مدیریت نوبت‌ها
          </Link>
          <Link href="/dashboard/schedules" className="btn">
            زمان‌بندی
          </Link>
          <Link href="/wallet" className="btn">
            کیف پول
          </Link>
          {provider && (
            <Link href={`/providers/${provider.id}`} className="btn">
              ویرایش پروفایل
            </Link>
          )}
        </>
      }
    >
      {/* Header Provider */}
      <div className="card p-5">
        {loadingProvider ? (
          <div className="space-y-2">
            <div className="h-5 w-40 rounded bg-[var(--color-surface-soft)]" />
            <div className="h-4 w-60 rounded bg-[var(--color-surface-soft)]" />
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h1 className="text-xl font-extrabold">
                خوش آمدید، {provider?.user?.name ?? "ارائه‌دهنده"}
              </h1>
              <div className="muted text-sm mt-1">
                تخصص: {provider?.specialty?.name ?? "—"} | تعرفه:{" "}
                {rials(provider?.price)}{" "}
                {provider?.city ? `| شهر: ${provider.city}` : ""}
              </div>
              {provider?.address ? (
                <div className="text-xs muted mt-1">
                  آدرس: {provider.address}
                </div>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <span className="badge">امتیاز: {ratingDisplay}</span>
              <span className="badge">ID: #{provider?.id}</span>
            </div>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="در انتظار پاسخ"
          value={pending?.total ?? 0}
          hint="نوبت‌هایی که باید تأیید یا رد شوند"
          accent="orange"
        />
        <StatCard
          title="نوبت‌های امروز"
          value={todayConfirmedCount}
          hint="تأیید شدهٔ امروز"
          accent="green"
        />
        <StatCard
          title="موجودی کیف پول"
          value={rials(wallet?.balance)}
          accent="blue"
        />
        <StatCard title="امتیاز" value={ratingDisplay} />
      </div>

      {/* Last appointments */}
      <section className="card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">آخرین نوبت‌ها</h2>
          <Link href="/dashboard" className="btn">
            صفحهٔ مدیریت
          </Link>
        </div>

        {!lastAppointments ? (
          <div className="grid gap-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-12 rounded-xl bg-[var(--color-surface-soft)]"
              />
            ))}
          </div>
        ) : lastAppointments.items.length === 0 ? (
          <div className="muted text-center py-6">نوبتی ثبت نشده است.</div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[var(--color-border)]">
            <table className="w-full text-sm">
              <thead className="bg-[var(--color-surface-soft)]">
                <tr>
                  <th className="px-3 py-2 text-start">#</th>
                  <th className="px-3 py-2 text-start">بیمار</th>
                  <th className="px-3 py-2 text-start">شماره</th>
                  <th className="px-3 py-2 text-start">زمان</th>
                  <th className="px-3 py-2 text-start">وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {lastAppointments.items.map((ap) => {
                  const st = ap.schedule?.startTime ?? ap.date;
                  return (
                    <tr
                      key={ap.id}
                      className="border-t border-[var(--color-border)]"
                    >
                      <td className="px-3 py-2">#{ap.id}</td>
                      <td className="px-3 py-2">{ap.client?.name ?? "—"}</td>
                      <td className="px-3 py-2 ltr">
                        {ap.client?.phone ?? "—"}
                      </td>
                      <td className="px-3 py-2">{fmtDT(st)}</td>
                      <td className="px-3 py-2">
                        <span className="badge">
                          {ap.status === "PENDING" && (
                            <StatusPill kind="pending">
                              در انتظار پاسخ
                            </StatusPill>
                          )}
                          {ap.status === "CONFIRMED" && (
                            <StatusPill kind="confirmed">تأیید شده</StatusPill>
                          )}
                          {ap.status === "CANCELED" && (
                            <StatusPill kind="canceled">لغو شده</StatusPill>
                          )}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </PageShell>
  );
}

/* ============= Client Home ============= */
function QuickSearchCard() {
  return (
    <form className="card p-4 space-y-3" action="/providers">
      <label className="text-sm">جستجوی سریع</label>
      <input
        name="q"
        className="input"
        placeholder="مثلاً: پوست، تعمیر، کوتاهی مو..."
      />
      <div className="grid sm:grid-cols-2 gap-2">
        <select name="sort" className="select">
          <option value="">مرتب‌سازی</option>
          <option value="price_asc">ارزان‌ترین</option>
          <option value="price_desc">گران‌ترین</option>
          <option value="rating_desc">بیشترین امتیاز</option>
          <option value="rating_asc">کمترین امتیاز</option>
        </select>
        <button className="btn btn-primary" type="submit">
          جستجو در ارائه‌دهندگان
        </button>
      </div>
      <p className="muted text-xs">
        می‌توانید بعداً در صفحهٔ ارائه‌دهندگان فیلترها را دقیق‌تر کنید.
      </p>
    </form>
  );
}

function ClientHome() {
  // تخصص‌ها
  const { data: specialties, isLoading: loadingSpecs } = useQuery<Specialty[]>({
    queryKey: ["specialties"],
    queryFn: async () => (await api.get("/specialties")).data,
  });

  // برگزیده‌ها
  const { data: featured, isLoading: loadingFeat } = useQuery<{
    items: Provider[];
  }>({
    queryKey: ["providers", "featured"],
    queryFn: async () =>
      (
        await api.get("/providers", {
          params: { page: 1, pageSize: 6, sort: "rating_desc" },
        })
      ).data,
  });

  const items = Array.isArray(featured?.items) ? featured!.items : [];

  return (
    <PageShell
      title="نوبت‌دهی آنلاین برای همهٔ مشاغل"
      toolbar={
        <>
          <Link href="/providers" className="btn btn-primary">
            پیدا کردن ارائه‌دهنده
          </Link>
          <Link href="/appointments" className="btn">
            نوبت‌های من
          </Link>
          <Link href="/wallet" className="btn">
            کیف پول
          </Link>
        </>
      }
    >
      <div className="card p-0 overflow-hidden">
        <HeroCarousel />
      </div>

      {/* ✅ Hero - کاملاً کلاینتی و بدون خطای SSR */}
      <Hero
        title="نوبت خود را در چند ثانیه رزرو کنید"
        subtitle="از پزشک و آرایشگاه تا مشاور و مربی—همه در یک مکان. زمان آزاد را ببینید و آنلاین رزرو کنید."
      />

      {/* فرم جستجوی سریع (زیر Hero) */}
      <div className="mt-6">
        <QuickSearchCard />
      </div>

      {/* تخصص‌ها */}
      <div className="card p-6 mt-6">
        <h3 className="font-semibold mb-3">دسته‌بندی‌های محبوب</h3>
        {loadingSpecs ? (
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-9 w-28 rounded-full bg-[var(--color-surface-soft)]"
              />
            ))}
          </div>
        ) : (specialties ?? []).length === 0 ? (
          <div className="muted">دسته‌بندی‌ای ثبت نشده است.</div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {(specialties ?? []).slice(0, 12).map((s) => (
              <Link
                key={s.id}
                href={`/providers?specialtyId=${s.id}`}
                className="badge hover:bg-[var(--color-surface)]"
              >
                {s.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* برگزیده‌ها */}
      <div className="card p-6 mt-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">برگزیده‌ها</h3>
          <Link href="/providers" className="btn">
            مشاهده همه
          </Link>
        </div>

        {loadingFeat ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="muted">هنوز ارائه‌دهنده‌ای برای نمایش نیست.</div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((p) => (
              <div key={p.id} className="card p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold">
                    {p.user?.name ?? "بدون‌نام"}
                  </h4>
                  {typeof p.rating === "number" && (
                    <span className="badge">⭐ {p.rating.toFixed(1)}</span>
                  )}
                </div>
                <div className="muted text-sm">{p.specialty?.name ?? "—"}</div>
                <div className="text-sm">هزینه: {rials(p.price)}</div>
                <div className="text-sm">استان: {p.province ?? "—"}</div>
                <div className="text-sm">شهر: {p.city ?? "—"}</div>
                <div className="text-sm line-clamp-1">
                  آدرس: {p.address ?? "—"}
                </div>
                <Link
                  href={`/providers/${p.id}`}
                  className="btn btn-primary w-full mt-1"
                >
                  مشاهده و رزرو
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}

/* ============= Root ============= */
export default function HomePage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="card p-6 space-y-3">
          <div className="h-5 w-40 rounded bg-[var(--color-surface-soft)]" />
          <div className="h-4 w-2/3 rounded bg-[var(--color-surface-soft)]" />
        </div>
      </div>
    );
  }

  const isProvider =
    !!user && (user.role === "PROVIDER" || user.role === "ADMIN");

  return isProvider ? <ProviderHome /> : <ClientHome />;
}
