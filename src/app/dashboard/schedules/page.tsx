"use client";

import { useState } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { api } from "@/lib/api";
import toast from "react-hot-toast";
import Breadcrumbs from "@/components/Breadcrumbs";

// ---------------- Types ----------------
type ProviderMine = {
  id: number;
  user?: { id: number; name?: string | null; role?: string | null } | null;
  specialty?: { id: number; name: string } | null;
  price?: number | null;
};

type Schedule = {
  id: number;
  providerId: number;
  startTime: string; // ISO
  endTime: string; // ISO
  slotDuration?: number | null;
  note?: string | null;
  isBlocked?: boolean;
  blockedReason?: string | null;
};

type Paged<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

// --------------- UI helpers ---------------
const fmtDT = (v?: string) => (v ? new Date(v).toLocaleString() : "—");

// ------------ Small Modal ---------------
function Modal({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-[min(520px,92vw)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">{title}</h3>
          <button className="btn" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}

// ---------------- Main Page ----------------
export default function DashboardSchedulesPage() {
  const qc = useQueryClient();

  // 1) providerId از /providers/mine می‌آید (برای PROVIDER)
  const {
    data: mine,
    isLoading: loadingMine,
    isError: errorMine,
  } = useQuery<ProviderMine>({
    queryKey: ["providers:mine"],
    queryFn: async () => (await api.get("/providers/mine")).data,
    staleTime: 5000,
  });

  const providerId = mine?.id;

  // 2) فیلترها
  const [page, setPage] = useState(1);
  const pageSize = 12;
  const [onlyFree, setOnlyFree] = useState(false);

  // 3) دریافت لیست اسلات‌ها
  const {
    data: list,
    isLoading: loadingList,
    isFetching: fetchingList,
    isError: listError,
  } = useQuery<Paged<Schedule>>({
    queryKey: ["schedules:list", providerId, page, pageSize, onlyFree],
    queryFn: async () => {
      if (!providerId) {
        return { items: [], total: 0, page: 1, pageSize, totalPages: 1 };
      }
      const resp = await api.get(`/schedules/provider/${providerId}`, {
        params: {
          page,
          pageSize,
          // در داشبورد، معمولاً فقطFree=false می‌خواهیم (ولی کاربر امکان تغییر دارد)
          onlyFree: onlyFree ? "true" : "false",
        },
      });
      return resp.data;
    },
    enabled: !!providerId,
    placeholderData: keepPreviousData,
    staleTime: 3000,
  });

  const items = list?.items ?? [];
  const totalPages = list?.totalPages ?? 1;

  // 4) ساخت تکی
  const [st, setST] = useState(""); // datetime-local
  const [et, setET] = useState("");
  const [dur, setDur] = useState<number>(30);
  const [note, setNote] = useState<string>("");
  const [makeBlocked, setMakeBlocked] = useState(false); // NEW

  const createSingle = useMutation({
    mutationFn: async () => {
      if (!providerId) throw new Error("شناسه ارائه‌دهنده مشخص نیست");
      const startIso = new Date(st);
      const endIso = new Date(et);
      if (!(st && et && startIso < endIso)) {
        throw new Error("بازه زمانی معتبر نیست");
      }
      // توجه: isBlocked را در body نمی‌فرستیم. اگر لازم باشد بعداً مسدود می‌کنیم.
      const created = (
        await api.post("/schedules", {
          startTime: startIso.toISOString(),
          endTime: endIso.toISOString(),
          slotDuration: dur,
          note: note || undefined,
        })
      ).data as Schedule;

      // اگر تیک "بلافاصله مسدود شود" فعال است، مستقیم بلوکه کن
      if (makeBlocked && created?.id) {
        await api.patch(`/schedules/${created.id}/block`, {
          reason: "مسدود توسط ارائه‌دهنده (ایجاد تکی)",
        });
      }

      return created;
    },
    onSuccess: () => {
      toast.success("اسلات با موفقیت ساخته شد");
      setST("");
      setET("");
      setNote("");
      setMakeBlocked(false);
      qc.invalidateQueries({ queryKey: ["schedules:list"] });
    },
    onError: (e: any) => {
      toast.error(
        e?.response?.data?.error ?? e?.message ?? "خطا در ساخت اسلات"
      );
    },
  });

  // 5) ساخت دسته‌ای (Bulk)
  const [fromDate, setFromDate] = useState(""); // type="date" -> YYYY-MM-DD
  const [toDate, setToDate] = useState("");
  const [dailyStart, setDailyStart] = useState("09:00"); // type="time" -> HH:mm
  const [dailyEnd, setDailyEnd] = useState("12:00");
  const [bulkDur, setBulkDur] = useState<number>(30);
  const [bulkNote, setBulkNote] = useState<string>("");
  const [bulkBlocked, setBulkBlocked] = useState(false); // NEW

  // daysOfWeek: 0..6 (0=Sunday)
  const dayNames: Record<number, string> = {
    0: "یک‌شنبه",
    1: "دو‌شنبه",
    2: "سه‌شنبه",
    3: "چهارشنبه",
    4: "پنج‌شنبه",
    5: "جمعه",
    6: "شنبه",
  };
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1, 3, 5]);

  const toggleDow = (d: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : prev.concat(d)
    );
  };

  // helper: ساخت Date از YYYY-MM-DD + HH:mm به ISO (local -> ISO)
  function toLocalIso(dateStr: string, hhmm: string): string {
    const parts = hhmm?.split(":");
    if (!parts || parts.length < 2) {
      throw new Error("فرمت ساعت معتبر نیست (باید به‌صورت HH:mm باشد)");
    }

    const h = Number(parts[0]);
    const m = Number(parts[1]);
    if (isNaN(h) || isNaN(m)) {
      throw new Error("ساعت یا دقیقه عدد معتبر نیست");
    }

    const d = new Date(`${dateStr}T00:00:00`);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  }

  const bulkCreate = useMutation({
    mutationFn: async () => {
      if (!providerId) throw new Error("شناسه ارائه‌دهنده مشخص نیست");
      if (!fromDate || !toDate) {
        throw new Error("بازه تاریخ را مشخص کنید");
      }
      if (daysOfWeek.length === 0) {
        throw new Error("حداقل یک روز هفته را انتخاب کنید");
      }

      // 1) ابتدا createMany (بدون makeBlocked در body)
      const body = {
        daysOfWeek,
        fromDate,
        toDate,
        dailyStart,
        dailyEnd,
        slotDuration: bulkDur,
        note: bulkNote || undefined,
      };
      const resp = await api.post("/schedules/bulk", body);

      // 2) اگر تیک "ساخت به‌صورت مسدود" فعال بود، روی همان بازه بلوک کن
      if (bulkBlocked) {
        // block-range: هر اسلاتی که بین این بازه است و رزرو فعال ندارد را مسدود می‌کند
        const fromIso = toLocalIso(fromDate, dailyStart);
        const toIso = toLocalIso(toDate, dailyEnd);
        await api.post("/schedules/block-range", {
          providerId,
          from: fromIso,
          to: toIso,
          reason: "مسدودسازی گروهی (ساخت دسته‌ای)",
        });
      }

      return resp.data;
    },
    onSuccess: (res) => {
      toast.success(`ساخت دسته‌ای انجام شد (تعداد: ${res?.created ?? 0})`);
      qc.invalidateQueries({ queryKey: ["schedules:list"] });
    },
    onError: (e: any) => {
      toast.error(
        e?.response?.data?.error ?? e?.message ?? "خطا در ساخت دسته‌ای"
      );
    },
  });

  // 6) حذف اسلات
  const del = useMutation({
    mutationFn: async (id: number) =>
      (await api.delete(`/schedules/${id}`)).data,
    onSuccess: () => {
      toast.success("اسلات حذف شد");
      qc.invalidateQueries({ queryKey: ["schedules:list"] });
    },
    onError: (e: any) => {
      toast.error(e?.response?.data?.error ?? "خطا در حذف اسلات");
    },
  });

  // 7) Block / Unblock
  const block = useMutation({
    mutationFn: async (id: number) =>
      (
        await api.patch(`/schedules/${id}/block`, {
          reason: "مسدود توسط ارائه‌دهنده",
        })
      ).data,
    onSuccess: () => {
      toast.success("اسلات مسدود شد");
      qc.invalidateQueries({ queryKey: ["schedules:list"] });
    },
    onError: (e: any) => {
      toast.error(e?.response?.data?.error ?? "خطا در مسدودسازی");
    },
  });

  const unblock = useMutation({
    mutationFn: async (id: number) =>
      (await api.patch(`/schedules/${id}/unblock`)).data,
    onSuccess: () => {
      toast.success("اسلات از حالت مسدود خارج شد");
      qc.invalidateQueries({ queryKey: ["schedules:list"] });
    },
    onError: (e: any) => {
      toast.error(e?.response?.data?.error ?? "خطا در رفع مسدودیت");
    },
  });

  // 8) Offline booking (modal)
  const [offlineOpen, setOfflineOpen] = useState(false);
  const [offlineScheduleId, setOfflineScheduleId] = useState<number | null>(
    null
  );

  // روش A: clientId مستقیم
  const [offlineClientId, setOfflineClientId] = useState<string>("");

  // روش B: اگر clientId ندادی، با نام/شماره بساز یا پیدا کن
  const [offlineName, setOfflineName] = useState("");
  const [offlinePhone, setOfflinePhone] = useState("");

  // قیمت اختیاری (snapshot)
  const [offlinePrice, setOfflinePrice] = useState<string>("");

  const openOffline = (sid: number) => {
    setOfflineScheduleId(sid);
    setOfflineClientId("");
    setOfflineName("");
    setOfflinePhone("");
    setOfflinePrice("");
    setOfflineOpen(true);
  };
  const closeOffline = () => setOfflineOpen(false);

  const offlineBook = useMutation({
    mutationFn: async () => {
      if (!offlineScheduleId) throw new Error("scheduleId نامشخص است");

      const payload: Record<string, any> = {
        scheduleId: offlineScheduleId,
      };

      // اولویت با clientId
      const cid = Number(offlineClientId);
      if (!isNaN(cid) && cid > 0) {
        payload.clientId = cid;
      } else {
        if (offlineName) payload.clientName = offlineName;
        if (offlinePhone) payload.clientPhone = offlinePhone;
      }

      if (offlinePrice.trim() !== "") {
        const p = Number(offlinePrice);
        if (!isNaN(p) && p >= 0) payload.price = p;
      }

      // الزام: یا clientId یا (clientName+clientPhone) باید باشد
      if (!payload.clientId && !(payload.clientName && payload.clientPhone)) {
        throw new Error("clientId یا نام+موبایل را وارد کنید");
      }

      return (await api.post("/appointments/offline", payload)).data;
    },
    onSuccess: () => {
      toast.success("نوبت آفلاین ثبت شد");
      setOfflineOpen(false);
      qc.invalidateQueries({ queryKey: ["schedules:list"] });
      qc.invalidateQueries({ queryKey: ["appointments:provider"] });
    },
    onError: (e: any) => {
      toast.error(e?.response?.data?.error ?? "خطا در رزرو آفلاین");
    },
  });

  // ---------- UI ----------
  if (loadingMine) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-3">
        <div className="card p-6 space-y-3">
          <div className="h-4 w-1/3 rounded bg-[var(--color-surface-soft)]" />
          <div className="h-4 w-1/2 rounded bg-[var(--color-surface-soft)]" />
          <div className="h-10 w-full rounded bg-[var(--color-surface-soft)]" />
        </div>
      </div>
    );
  }

  if (errorMine || !providerId) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="card p-6 text-center">
          <div className="text-lg font-bold">دسترسی محدود</div>
          <div className="muted mt-2">
            به نظر می‌رسد این حساب کاربری ارائه‌دهنده (PROVIDER) نیست، یا
            ارائه‌دهنده‌ای برای این کاربر ثبت نشده.
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Breadcrumbs
        items={[
          { href: "/", label: "خانه" },
          { href: "/dashboard", label: "داشبورد" },
          { label: "زمان‌بندی" },
        ]}
      />

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* فیلتر / اطلاعات */}
        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">مدیریت اسلات‌های ارائه‌دهنده</h2>
            <div className="badge">Provider ID: {providerId}</div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="flex items-center gap-2">
              <input
                id="onlyfree"
                type="checkbox"
                className="scale-115 accent-[var(--color-primary)]"
                checked={onlyFree}
                onChange={(e) => {
                  setOnlyFree(e.target.checked);
                  setPage(1);
                }}
              />
              <label htmlFor="onlyfree" className="text-sm">
                نمایش فقط زمان‌های آزاد
              </label>
            </div>

            {fetchingList ? (
              <div className="muted text-sm">در حال به‌روزرسانی...</div>
            ) : null}
          </div>
        </div>

        {/* ساخت تکی */}
        <div className="card p-4 space-y-3">
          <h3 className="text-lg font-semibold">ایجاد اسلات جدید</h3>
          <div className="grid sm:grid-cols-4 gap-3">
            <div>
              <label className="text-sm">شروع (datetime-local)</label>
              <input
                className="input mt-1"
                type="datetime-local"
                value={st}
                onChange={(e) => setST(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm">پایان (datetime-local)</label>
              <input
                className="input mt-1"
                type="datetime-local"
                value={et}
                onChange={(e) => setET(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm">مدت هر اسلات (دقیقه)</label>
              <input
                className="input mt-1"
                type="number"
                min={5}
                max={240}
                value={dur}
                onChange={(e) => setDur(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="text-sm">یادداشت (اختیاری)</label>
              <input
                className="input mt-1"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="مثلاً حضوری/آنلاین..."
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-sm flex items-center gap-2">
              <input
                type="checkbox"
                checked={makeBlocked}
                onChange={(e) => setMakeBlocked(e.target.checked)}
              />
              بلافاصله مسدود شود
            </label>

            <button
              className="btn btn-primary"
              disabled={createSingle.isPending}
              onClick={() => createSingle.mutate()}
            >
              {createSingle.isPending ? "در حال ایجاد…" : "ایجاد"}
            </button>
          </div>
        </div>

        {/* ساخت دسته‌ای (Bulk) */}
        <div className="card p-4 space-y-3">
          <h3 className="text-lg font-semibold">ساخت دسته‌ای اسلات‌ها</h3>
          <div className="grid sm:grid-cols-4 gap-3">
            <div>
              <label className="text-sm">از تاریخ (YYYY-MM-DD)</label>
              <input
                className="input mt-1"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm">تا تاریخ (YYYY-MM-DD)</label>
              <input
                className="input mt-1"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm">شروع روز (HH:mm)</label>
              <input
                className="input mt-1"
                type="time"
                value={dailyStart}
                onChange={(e) => setDailyStart(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm">پایان روز (HH:mm)</label>
              <input
                className="input mt-1"
                type="time"
                value={dailyEnd}
                onChange={(e) => setDailyEnd(e.target.value)}
              />
            </div>
          </div>

          <div>
            <div className="text-sm mb-1">روزهای هفته (0=یکشنبه .. 6=شنبه)</div>
            <div className="flex flex-wrap gap-2">
              {([0, 1, 2, 3, 4, 5, 6] as number[]).map((d) => (
                <label
                  key={d}
                  className={`px-3 py-1 rounded-xl border cursor-pointer ${
                    daysOfWeek.includes(d)
                      ? "bg-[var(--color-surface-soft)] border-[var(--color-border)]"
                      : "border-[var(--color-border)]"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="me-1 align-middle"
                    checked={daysOfWeek.includes(d)}
                    onChange={() => toggleDow(d)}
                  />
                  {d} — {dayNames[d]}
                </label>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="text-sm">مدت هر اسلات (دقیقه)</label>
              <input
                className="input mt-1"
                type="number"
                min={5}
                max={240}
                value={bulkDur}
                onChange={(e) => setBulkDur(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="text-sm">یادداشت (اختیاری)</label>
              <input
                className="input mt-1"
                value={bulkNote}
                onChange={(e) => setBulkNote(e.target.value)}
                placeholder="مثلاً شیفت صبح"
              />
            </div>
            <label className="text-sm flex items-center gap-2">
              <input
                type="checkbox"
                checked={bulkBlocked}
                onChange={(e) => setBulkBlocked(e.target.checked)}
              />
              ساخت به‌صورت مسدود
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              className="btn btn-primary"
              disabled={bulkCreate.isPending}
              onClick={() => bulkCreate.mutate()}
            >
              {bulkCreate.isPending ? "در حال ایجاد…" : "ایجاد دسته‌ای"}
            </button>
            <div className="muted text-xs">
              نکته: در صورت وجود تداخل با اسلات‌های قبلی، آن‌ها نادیده گرفته
              می‌شوند.
            </div>
          </div>
        </div>

        {/* لیست اسلات‌ها */}
        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">لیست اسلات‌ها</h3>
            {fetchingList ? <div className="muted text-sm">…</div> : null}
          </div>

          {loadingList ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-20 rounded-xl bg-[var(--color-surface-soft)]"
                />
              ))}
            </div>
          ) : listError ? (
            <div className="card p-6 text-center">خطا در دریافت لیست.</div>
          ) : items.length === 0 ? (
            <div className="muted">موردی یافت نشد.</div>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {items.map((s) => (
                  <div key={s.id} className="card p-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="badge"># {s.id}</span>
                      <div className="flex items-center gap-2">
                        {s.isBlocked ? (
                          <span className="badge">مسدود</span>
                        ) : (
                          <span className="badge">آزاد</span>
                        )}
                        {s.slotDuration ? (
                          <span className="badge">
                            مدت: {s.slotDuration} دقیقه
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="text-sm">
                      <div>از: {fmtDT(s.startTime)}</div>
                      <div>تا: {fmtDT(s.endTime)}</div>
                      {s.note ? (
                        <div className="muted text-xs mt-1">
                          یادداشت: {s.note}
                        </div>
                      ) : null}
                      {s.isBlocked && s.blockedReason ? (
                        <div className="muted text-xs mt-1">
                          دلیل مسدود: {s.blockedReason}
                        </div>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      {/* دکمه‌های مدیریتی */}
                      {!s.isBlocked ? (
                        <>
                          <button
                            className="btn"
                            onClick={() => block.mutate(s.id)}
                            disabled={block.isPending}
                            title="مسدودسازی (برای مرخصی/جلسه/عدم ارائه)"
                          >
                            مسدود
                          </button>
                          <button
                            className="btn btn-primary"
                            onClick={() => openOffline(s.id)}
                            title="ثبت رزرو آفلاین (حضوری/تلفنی)"
                          >
                            رزرو آفلاین
                          </button>
                        </>
                      ) : (
                        <button
                          className="btn"
                          onClick={() => unblock.mutate(s.id)}
                          disabled={unblock.isPending}
                          title="رفع مسدودیت"
                        >
                          رفع مسدودیت
                        </button>
                      )}

                      <button
                        className="btn"
                        onClick={() => del.mutate(s.id)}
                        disabled={del.isPending}
                        title="حذف (اگر رزرو فعال دارد، حذف ممکن نیست)"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center gap-2 justify-center mt-2">
                  <button
                    className="btn"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    قبلی
                  </button>
                  <div className="badge">
                    صفحه {page} از {totalPages}
                  </div>
                  <button
                    className="btn"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    بعدی
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Offline booking modal */}
        <Modal
          open={offlineOpen}
          title="ثبت رزرو آفلاین"
          onClose={() => (offlineBook.isPending ? null : closeOffline())}
        >
          <div className="space-y-2">
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="text-sm">clientId (اختیاری)</label>
                <input
                  className="input mt-1"
                  type="number"
                  min={1}
                  value={offlineClientId}
                  onChange={(e) => setOfflineClientId(e.target.value)}
                  placeholder="اگر شناسه‌ی کاربر را داری وارد کن"
                />
              </div>
              <div>
                <label className="text-sm">نام (اختیاری)</label>
                <input
                  className="input mt-1"
                  value={offlineName}
                  onChange={(e) => setOfflineName(e.target.value)}
                  placeholder="مثلاً: خانم احمدی"
                />
              </div>
              <div>
                <label className="text-sm">موبایل (اختیاری)</label>
                <input
                  className="input mt-1"
                  value={offlinePhone}
                  onChange={(e) => setOfflinePhone(e.target.value)}
                  placeholder="مثلاً: 0912..."
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="text-sm">قیمت (اختیاری)</label>
                <input
                  className="input mt-1"
                  type="number"
                  min={0}
                  value={offlinePrice}
                  onChange={(e) => setOfflinePrice(e.target.value)}
                  placeholder="اگر خالی باشد از قیمت ارائه‌دهنده استفاده می‌شود"
                />
              </div>
            </div>

            <div className="muted text-xs">
              نکته: یا <b>clientId</b> را وارد کنید، یا هر دو فیلد <b>نام</b> و{" "}
              <b>موبایل</b> را پر کنید تا کاربر ساخته/یافت شود.
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                className="btn"
                onClick={closeOffline}
                disabled={offlineBook.isPending}
              >
                انصراف
              </button>
              <button
                className="btn btn-primary"
                onClick={() => offlineBook.mutate()}
                disabled={offlineBook.isPending}
              >
                {offlineBook.isPending ? "در حال ثبت…" : "ثبت رزرو آفلاین"}
              </button>
            </div>
          </div>
        </Modal>
      </div>
    </>
  );
}
