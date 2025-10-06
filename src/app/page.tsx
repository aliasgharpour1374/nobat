"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import PageShell from "@/components/PageShell";

// --- Types ---
type Specialty = { id: number; name: string };
type Provider = {
  id: number;
  user?: { name?: string | null } | null;
  specialty?: Specialty | null;
  price?: number | null;
  rating?: number | null;
};

export default function HomePage() {
  // لیست کوتاه تخصص‌ها (برای ناوبری سریع)
  const { data: specialties, isLoading: loadingSpecs } = useQuery<Specialty[]>({
    queryKey: ["specialties"],
    queryFn: async () => (await api.get("/specialties")).data,
  });

  // چند ارائه‌دهندهٔ پیشنهادی برای صفحهٔ اول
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
    // اگر بک‌اندت endpoint مخصوص featured ندارد، همین کافیست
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
      {/* Hero */}
      <div className="card p-6">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="text-xl font-extrabold">
              سریع، شفاف، حرفه‌ای — نوبت آنلاین بدون دردسر
            </h2>
            <p className="muted">
              از پزشک و آرایشگاه تا تعمیرگاه؛ همه در یک مکان. ارائه‌دهندهٔ مناسب
              را پیدا کنید، زمان آزاد را ببینید و همان‌جا رزرو و پرداخت کنید.
            </p>

            <div className="flex flex-wrap gap-2 pt-2">
              <Link href="/providers" className="btn btn-primary">
                شروع کنید
              </Link>
              <Link href="/auth/register" className="btn">
                ثبت‌نام کاربر جدید
              </Link>
            </div>
          </div>

          {/* جستجوی سریع */}
          <QuickSearchCard />
        </div>
      </div>

      {/* تخصص‌ها */}
      <div className="card p-6">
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
      <div className="card p-6">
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
                <div className="text-sm">
                  هزینه: {p.price?.toLocaleString?.() ?? 0} تومان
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

function QuickSearchCard() {
  return (
    <form
      className="card p-4 space-y-3"
      action="/providers"
      // اگر بخوای سمت کلاینت هندل کنی، می‌تونیم state و router.push اضافه کنیم
    >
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
