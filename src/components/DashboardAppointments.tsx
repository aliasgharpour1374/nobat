//src/components/DashboardAppointments.tsx
"use client";

import { useState, useMemo } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { api } from "@/lib/api";
import toast from "react-hot-toast";
// import StatusBadge from "./ui/StatusBadge"; // ❌ دیگر لازم نیست
import LoadingButton from "./ui/LoadingButton";
import { popConfetti } from "@/lib/confetti";
// import AppointmentDrawer from "./AppointmentDrawer"; // اگر لازم نبود حذفش کن

type AppointmentStatus = "PENDING" | "CONFIRMED" | "CANCELED";
type CanceledBy = "CLIENT" | "PROVIDER" | "ADMIN" | "SYSTEM";

type Appointment = {
  id: number;
  providerId: number;
  clientId: number | null;
  scheduleId: number;
  date: string; // ISO
  status: AppointmentStatus;
  price?: number | null;
  source?: "ONLINE" | "OFFLINE" | null;

  // تایید/رد توسط ارائه‌دهنده
  providerApproved?: boolean | null;
  canceledBy?: CanceledBy | null;

  client?: { id: number; name: string; phone: string } | null;
  schedule?: { id: number; startTime: string; endTime: string } | null;
};

type Paged<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

// === Helpers ===
function fmtDT(s?: string) {
  if (!s) return "—";
  try {
    return new Date(s).toLocaleString();
  } catch {
    return s;
  }
}

function providerStatusBadgeText(ap: Appointment) {
  if (ap.status === "PENDING") return "در انتظار پرداخت";
  if (ap.status === "CONFIRMED") {
    if (ap.providerApproved === null || ap.providerApproved === undefined)
      return "پرداخت‌شده — منتظر پاسخ ارائه‌دهنده";
    if (ap.providerApproved === true) return "پرداخت‌شده — تأیید شده";
    return "پرداخت‌شده — رد شده";
  }
  // CANCELED
  if (ap.canceledBy === "PROVIDER") return "لغو شده توسط ارائه‌دهنده";
  if (ap.canceledBy === "CLIENT") return "لغو شده توسط بیمار";
  if (ap.canceledBy === "ADMIN") return "لغو شده توسط ادمین";
  return "لغو شده";
}

// === Modal ساده ===
function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-[min(560px,92vw)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xl">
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

export default function DashboardAppointments({
  providerId,
}: {
  providerId: number;
}) {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);

  // فیلتر وضعیت: همه/در انتظار پرداخت/پرداخت‌شده/لغو شده
  const [status, setStatus] = useState<
    "" | "PENDING" | "CONFIRMED" | "CANCELED"
  >("");

  // فقط موارد منتظر تایید ارائه‌دهنده؟
  const [awaitingOnly, setAwaitingOnly] = useState(true);

  // پارامترهای کوئری
  const queryParams = useMemo(() => {
    const p: Record<string, any> = {
      page,
      pageSize: 12,
      providerId,
    };
    if (status) p.status = status;
    if (awaitingOnly) p.awaiting = "true"; // فقط CONFIRMED + providerApproved=null
    return p;
  }, [page, status, providerId, awaitingOnly]);

  // لیست نوبت‌ها برای ارائه‌دهنده
  const { data, isLoading, isFetching, isError } = useQuery<Paged<Appointment>>(
    {
      queryKey: ["appointments:provider", queryParams],
      queryFn: async () =>
        (await api.get("/appointments/provider", { params: queryParams })).data,
      placeholderData: keepPreviousData,
      staleTime: 3000,
    }
  );

  const items = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;

  // === Approve (تأیید) ===
  // ⛔ قبلاً از POST /appointments/confirm اشتباه استفاده شده بود.
  // ✅ روت صحیح: PATCH /appointments/:id/approve
  const approveMutation = useMutation({
    mutationFn: async (id: number) =>
      (await api.patch(`/appointments/${id}/approve`)).data,
    onSuccess: async () => {
      popConfetti();
      toast.success("نوبت تایید شد");
      await qc.invalidateQueries({ queryKey: ["appointments:provider"] });
    },
    onError: (e: any) => {
      console.error("approve error:", e);
      toast.error(
        e?.response?.data?.error || e?.message || "خطا در تایید نوبت"
      );
    },
  });

  // === Reject (رد/لغو) ===
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectId, setRejectId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [blockSchedule, setBlockSchedule] = useState(true);

  const openReject = (id: number) => {
    setRejectId(id);
    setRejectReason("");
    setBlockSchedule(true);
    setRejectOpen(true);
  };
  const closeReject = () => {
    if (rejectMutation.isPending) return;
    setRejectOpen(false);
    setRejectId(null);
    setRejectReason("");
  };

  const rejectMutation = useMutation({
    mutationFn: async () => {
      if (!rejectId) throw new Error("شناسه نوبت نامشخص است");
      return (
        await api.patch(`/appointments/${rejectId}/reject`, {
          reason: rejectReason || undefined,
          blockSchedule,
        })
      ).data;
    },
    onSuccess: async (res) => {
      toast.success(
        res?.refunded ? "نوبت لغو شد و مبلغ به بیمار برگشت" : "نوبت لغو شد."
      );
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["appointments:provider"] }),
        qc.invalidateQueries({ queryKey: ["wallet"] }),
        qc.invalidateQueries({ queryKey: ["transactions"] }),
      ]);
      closeReject();
    },
    onError: (e: any) => {
      console.error("reject error:", e);
      toast.error(
        e?.response?.data?.error || e?.message || "خطا در رد/لغو نوبت"
      );
    },
  });

  return (
    <section className="card p-4 space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <h2 className="font-bold">مدیریت نوبت‌ها</h2>

        <div className="flex items-center gap-2">
          <label className="text-sm flex items-center gap-2">
            <input
              type="checkbox"
              checked={awaitingOnly}
              onChange={(e) => {
                setAwaitingOnly(e.target.checked);
                setPage(1);
              }}
            />
            فقط «در انتظار پاسخ»
          </label>

          <select
            className="input"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as any);
              setPage(1);
            }}
          >
            <option value="">همه وضعیت‌ها</option>
            <option value="PENDING">در انتظار پرداخت</option>
            <option value="CONFIRMED">پرداخت‌شده (منتظر/تأیید/رد)</option>
            <option value="CANCELED">لغو شده</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--color-border)]">
        <table className="w-full text-sm">
          <thead className="bg-[var(--color-surface-soft)]">
            <tr>
              <th className="px-3 py-2 text-start">#</th>
              <th className="px-3 py-2 text-start">مراجع</th>
              <th className="px-3 py-2 text-start">شماره</th>
              <th className="px-3 py-2 text-start">زمان</th>
              <th className="px-3 py-2 text-start">وضعیت</th>
              <th className="px-3 py-2 text-start">اکشن</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-t border-[var(--color-border)]">
                  <td className="px-3 py-3" colSpan={6}>
                    <div className="h-8 rounded bg-[var(--color-surface-soft)] animate-pulse" />
                  </td>
                </tr>
              ))
            ) : isError ? (
              <tr className="border-t border-[var(--color-border)]">
                <td
                  colSpan={6}
                  className="px-3 py-6 text-center text-[var(--color-text-muted)]"
                >
                  خطا در دریافت نوبت‌ها.
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr className="border-t border-[var(--color-border)]">
                <td
                  className="px-3 py-6 text-center text-[var(--color-text-muted)]"
                  colSpan={6}
                >
                  نوبتی یافت نشد.
                </td>
              </tr>
            ) : (
              items.map((ap) => {
                const st = ap.schedule?.startTime ?? ap.date;
                const et = ap.schedule?.endTime;

                const canApprove =
                  ap.status === "CONFIRMED" &&
                  (ap.providerApproved === null ||
                    ap.providerApproved === undefined);

                const canReject = ap.status !== "CANCELED";

                return (
                  <tr
                    key={ap.id}
                    className="border-t border-[var(--color-border)]"
                  >
                    <td className="px-3 py-2">#{ap.id}</td>
                    <td className="px-3 py-2">{ap.client?.name ?? "—"}</td>
                    <td className="px-3 py-2 ltr">{ap.client?.phone ?? "—"}</td>
                    <td className="px-3 py-2">
                      <div className="text-sm">
                        <div>{fmtDT(st)}</div>
                        {et && (
                          <div className="text-xs text-[var(--color-text-muted)]">
                            تا {new Date(et).toLocaleTimeString()}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <span className="badge">
                        {providerStatusBadgeText(ap)}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex gap-2">
                        {/* ✅ تأیید: روت درست و شرط درست */}
                        <LoadingButton
                          loading={approveMutation.isPending}
                          disabled={!canApprove || approveMutation.isPending}
                          onClick={() => approveMutation.mutate(ap.id)}
                          className="btn btn-primary"
                        >
                          تأیید
                        </LoadingButton>

                        {/* ✅ رد/لغو: اول مودال را با id باز کن */}
                        <LoadingButton
                          loading={rejectMutation.isPending}
                          disabled={!canReject || rejectMutation.isPending}
                          onClick={() => openReject(ap.id)} // ← به جای rejectMutation.mutate()
                          className="btn"
                        >
                          رد/لغو
                        </LoadingButton>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-[var(--color-text-muted)]">
          {isFetching ? "در حال بروزرسانی..." : null}
        </div>
        <div className="flex gap-2">
          <button
            className="btn"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            قبلی
          </button>
          <span className="px-3 py-2 rounded-xl bg-[var(--color-surface-soft)]">
            صفحه {page} از {totalPages}
          </span>
          <button
            className="btn"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            بعدی
          </button>
        </div>
      </div>

      {/* Reject/Cancel Modal */}
      <Modal open={rejectOpen} title="رد/لغو نوبت" onClose={closeReject}>
        <div className="space-y-3">
          <div className="muted text-sm">
            با رد/لغو نوبت، اگر آنلاین و پرداخت‌شده باشد، مبلغ به طور کامل به
            بیمار برمی‌گردد.
          </div>

          <div>
            <label className="text-sm">دلیل (اختیاری)</label>
            <textarea
              className="input mt-1"
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="مثلاً: تغییر برنامه، عدم امکان حضور، ..."
            />
          </div>

          <label className="text-sm flex items-center gap-2">
            <input
              type="checkbox"
              checked={blockSchedule}
              onChange={(e) => setBlockSchedule(e.target.checked)}
            />
            زمان این اسلات مسدود شود
          </label>

          <div className="flex items-center justify-end gap-2">
            <button
              className="btn"
              onClick={closeReject}
              disabled={rejectMutation.isPending}
            >
              انصراف
            </button>
            <button
              className="btn btn-primary"
              onClick={() => rejectMutation.mutate()}
              disabled={rejectMutation.isPending}
              title="رد/لغو نوبت"
            >
              {rejectMutation.isPending ? "در حال انجام…" : "تأیید رد/لغو"}
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
