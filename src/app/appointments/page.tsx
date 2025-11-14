//src/app/appointments/page.tsx
"use client";

import { useMemo, useState } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import PageShell from "@/components/PageShell";
import toast from "react-hot-toast";
import Link from "next/link";
import { LOTTIES } from "@/lib/lotties";
import EmptyState from "@/components/EmptyState";
import { popConfetti } from "@/lib/confetti";
import Breadcrumbs from "@/components/Breadcrumbs";

/** ===== types ===== */
type AppointmentStatus = "PENDING" | "CONFIRMED" | "CANCELED";
type CanceledBy = "CLIENT" | "PROVIDER" | "SYSTEM";

type ProviderLite = {
  id: number;
  price?: number | null;
  user?: { id: number; name?: string | null } | null;
};

type Appointment = {
  price: number | null | undefined;
  id: number;
  providerId: number;
  clientId: number;
  scheduleId: number;
  date?: string;
  startTime?: string;
  endTime?: string;
  status: AppointmentStatus;
  providerApproved?: boolean | null; // NEW
  canceledBy?: CanceledBy | null; // NEW
  createdAt: string;
  provider?: ProviderLite | null;
  schedule?: { startTime?: string; endTime?: string } | null;
};

type Paged<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

type WalletResp = {
  balance: number;
  transactions?: any[];
};

type RefundQuote = {
  amount: number;
  policy: string;
  timeToStartMinutes: number | null;
  fee: number;
  refund: number;
  allowed: boolean;
  reason: string | null;
};

/** ===== helpers ===== */
const fmtDT = (v?: string) => (v ? new Date(v).toLocaleString() : "—");
const rials = (n?: number | null) => (n ?? 0).toLocaleString() + " تومان";

function statusBadgeText(a: Appointment) {
  if (a.status === "PENDING") return "در انتظار پرداخت";
  if (a.status === "CONFIRMED") {
    if (a.providerApproved === true) return "تأیید نهایی ارائه‌دهنده";
    if (a.providerApproved === null || a.providerApproved === undefined)
      return "پرداخت‌شده — منتظر تایید ارائه‌دهنده";
    return "رد شده توسط ارائه‌دهنده";
  }
  // CANCELED
  if (a.canceledBy === "PROVIDER") return "لغو شده توسط ارائه‌دهنده";
  if (a.canceledBy === "CLIENT") return "لغو شده توسط شما";
  return "لغو شده";
}

/** Simple confirm modal */
function ConfirmModal({
  open,
  title,
  message,
  confirmText = "تأیید",
  cancelText = "انصراف",
  onConfirm,
  onClose,
  busy = false,
}: {
  open: boolean;
  title: string;
  message: string | React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onClose: () => void;
  busy?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-[min(520px,92vw)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xl">
        <h3 className="text-lg font-bold">{title}</h3>
        <div className="muted mt-2 leading-7">{message}</div>
        <div className="mt-4 flex items-center justify-end gap-2">
          <button className="btn" onClick={onClose} disabled={busy}>
            {cancelText}
          </button>
          <button
            className="btn btn-primary"
            onClick={onConfirm}
            disabled={busy}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

/** ====== صفحه اصلی ====== */
export default function AppointmentsPageWrapper() {
  return <AppointmentsPage />;
}

function AppointmentsPage() {
  const qc = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  /** URL sync */
  const tab = (sp.get("status") as AppointmentStatus) || "PENDING";
  const page = Math.max(1, Number(sp.get("page") || 1));
  const pageSize = 10;

  const setParam = (key: string, value?: string) => {
    const params = new URLSearchParams(sp.toString());
    if (!value) params.delete(key);
    else params.set(key, value);
    if (key === "status") params.set("page", "1");
    router.replace(`${pathname}?${params.toString()}`);
  };

  /** کیف پول */
  const { data: wallet, refetch: refetchWallet } = useQuery<WalletResp>({
    queryKey: ["wallet"],
    queryFn: async () => (await api.get("/wallet")).data,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  /** دریافت لیست نوبت‌ها */
  const { data, isLoading, isFetching, isError } = useQuery<Paged<Appointment>>(
    {
      queryKey: ["appointments:client", { tab, page, pageSize }],
      queryFn: async () => {
        const qs = new URLSearchParams();
        qs.set("page", String(page));
        qs.set("pageSize", String(pageSize));
        if (tab) qs.set("status", tab);
        return (await api.get(`/appointments/my?${qs.toString()}`)).data;
      },
      staleTime: 5000,
      placeholderData: keepPreviousData,
    }
  );

  const items = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;

  /** Modal state */
  const [payId, setPayId] = useState<number | null>(null);
  const [cancelId, setCancelId] = useState<number | null>(null);
  const [cancelAppt, setCancelAppt] = useState<Appointment | null>(null);

  /** Refund-quote state */
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quote, setQuote] = useState<RefundQuote | null>(null);

  const fetchRefundQuote = async (id: number) => {
    setQuote(null);
    setQuoteLoading(true);
    try {
      const resp = await api.get(`/appointments/${id}/refund-quote`, {
        params: { actor: "client" },
      });
      setQuote(resp.data);
    } catch {
      setQuote(null);
    } finally {
      setQuoteLoading(false);
    }
  };

  /** پرداخت */
  const pay = useMutation({
    mutationFn: async (id: number) =>
      (await api.post(`/appointments/${id}/pay`)).data,
    onSuccess: async () => {
      popConfetti();
      toast.success("پرداخت با موفقیت انجام شد");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["appointments:client"] }),
        qc.invalidateQueries({ queryKey: ["wallet"] }),
        qc.invalidateQueries({ queryKey: ["transactions"] }),
      ]);
      await refetchWallet();
      setPayId(null);
    },
    onError: (e: any) => {
      const msg = e?.response?.data?.error || e?.message || "خطا در پرداخت";
      toast.error(msg);
    },
  });

  /** لغو */
  const cancel = useMutation({
    mutationFn: async (id: number) =>
      (await api.patch(`/appointments/${id}/cancel`)).data,
    onSuccess: async () => {
      toast.success("نوبت لغو شد. اگر واجد شرایط بوده، بازگشت وجه انجام شد.");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["appointments:client"] }),
        qc.invalidateQueries({ queryKey: ["wallet"] }),
        qc.invalidateQueries({ queryKey: ["transactions"] }),
      ]);
      await refetchWallet();
      setCancelId(null);
    },
    onError: (e: any) => {
      const msg = e?.response?.data?.error || "خطا در لغو";
      toast.error(msg);
    },
  });

  /** Toolbar */
  const toolbar = (
    <div className="flex items-center gap-2">
      <div className="hidden sm:flex items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-soft)] p-1">
        {(["PENDING", "CONFIRMED", "CANCELED"] as AppointmentStatus[]).map(
          (s) => (
            <button
              key={s}
              onClick={() => setParam("status", s)}
              className={`px-3 py-1.5 rounded-lg text-sm ${
                tab === s
                  ? "bg-[var(--color-surface)] border border-[var(--color-border)]"
                  : "hover:bg-[var(--color-surface)]"
              }`}
            >
              {s === "PENDING"
                ? "در انتظار پرداخت"
                : s === "CONFIRMED"
                ? "پرداخت‌شده / تایید ارائه‌دهنده"
                : "لغو شده"}
            </button>
          )
        )}
      </div>
    </div>
  );

  /** ساخت متن پیش‌نمایش برای Modal لغو */
  const cancelModalMessage = useMemo(() => {
    if (!cancelAppt) return <>از لغو نوبت مطمئنی؟</>;
    if (cancelAppt.status === "PENDING") {
      return (
        <>
          این نوبت هنوز پرداخت نشده است. با لغو، رزرو شما حذف می‌شود و وجهی
          جابجا نخواهد شد.
        </>
      );
    }
    if (quoteLoading) return <>در حال محاسبه بازگشت وجه…</>;
    if (!quote || quote?.allowed === false) {
      return (
        <>
          از لغو نوبت تأییدشده مطمئنی؟
          <br />
          (امکان بازگشت وجه ممکن است محدود باشد)
        </>
      );
    }
    const mins = quote.timeToStartMinutes;
    return (
      <>
        {mins != null && (
          <div className="muted">زمان باقی‌مانده تا شروع: {mins} دقیقه</div>
        )}
        <div className="mt-2">
          <div>مبلغ نوبت: {quote.amount?.toLocaleString?.()} تومان</div>
          <div>سیاست محاسبه: {quote.policy}</div>
          <div className="mt-1">
            بازگشت وجه:{" "}
            <b className="text-green-600">{quote.refund?.toLocaleString?.()}</b>{" "}
            تومان
          </div>
          <div>
            جریمه/کسر:{" "}
            <b className="text-red-600">{quote.fee?.toLocaleString?.()}</b>{" "}
            تومان
          </div>
        </div>
      </>
    );
  }, [cancelAppt, quote, quoteLoading]);

  return (
    <>
      <Breadcrumbs
        items={[{ href: "/", label: "خانه" }, { label: "نوبت‌های من" }]}
      />
      <PageShell title="نوبت‌های من" toolbar={toolbar}>
        {/* تب‌ها در موبایل */}
        <div className="sm:hidden card p-2 mb-3">
          <select
            className="input"
            value={tab}
            onChange={(e) => setParam("status", e.target.value)}
          >
            <option value="PENDING">در انتظار پرداخت</option>
            <option value="CONFIRMED">پرداخت‌شده / تایید ارائه‌دهنده</option>
            <option value="CANCELED">لغو شده</option>
          </select>
        </div>

        {/* وضعیت دریافت */}
        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card p-4 space-y-3">
                <div className="h-4 w-2/5 rounded bg-[var(--color-surface-soft)]" />
                <div className="h-5 w-1/2 rounded bg-[var(--color-surface-soft)]" />
                <div className="h-4 w-1/3 rounded bg-[var(--color-surface-soft)]" />
                <div className="h-10 w-full rounded bg-[var(--color-surface-soft)]" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="card p-6 text-center">خطا در دریافت نوبت‌ها.</div>
        ) : items.length === 0 ? (
          <EmptyState
            title={
              tab === "PENDING"
                ? "نوبت در انتظار پرداختی ندارید"
                : tab === "CONFIRMED"
                ? "نوبت تأییدشده‌ای ثبت نشده"
                : "نوبت لغوشده‌ای ثبت نشده"
            }
            subtitle={
              tab === "PENDING"
                ? "برای رزرو به لیست ارائه‌دهندگان بروید."
                : undefined
            }
            lottie={
              tab === "PENDING"
                ? LOTTIES.search
                : tab === "CONFIRMED"
                ? LOTTIES.success
                : LOTTIES.emptyAppointments
            }
            ctaHref="/providers"
            ctaLabel={tab === "PENDING" ? "مشاهده ارائه‌دهندگان" : undefined}
            size="md"
          />
        ) : (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {items.map((a) => {
                const amount = a.price ?? a.provider?.price ?? 0;
                const balance = wallet?.balance ?? 0;
                const canPay = amount > 0 && balance >= amount;
                const need = Math.max(0, amount - balance);

                const st = a.schedule?.startTime ?? a.date;
                const et = a.schedule?.endTime ?? null;

                return (
                  <div key={a.id} className="card p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="badge"># {a.id}</span>
                      <span className="badge">{statusBadgeText(a)}</span>
                    </div>

                    <div className="text-sm">
                      <div className="font-medium">
                        ارائه‌دهنده:{" "}
                        {a.provider?.user?.name ?? `#${a.providerId}`}
                      </div>
                      <div className="muted">
                        {st ? (
                          <>
                            <div>از: {fmtDT(st)}</div>
                            {et && <div>تا: {fmtDT(et)}</div>}
                          </>
                        ) : (
                          <div>تاریخ: {fmtDT(a.date ?? a.createdAt)}</div>
                        )}
                      </div>
                      {amount != null && (
                        <div className="mt-1">مبلغ: {rials(amount)}</div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      {a.status === "PENDING" && (
                        <>
                          <button
                            className="btn btn-primary"
                            onClick={() => setPayId(a.id)}
                            disabled={pay.isPending || !canPay}
                            title={
                              !canPay
                                ? `برای پرداخت به ${need.toLocaleString()} تومان دیگر نیاز دارید`
                                : ""
                            }
                          >
                            پرداخت از کیف
                          </button>

                          {!canPay && need > 0 && (
                            <Link
                              href={`/wallet?suggest=${need}`}
                              className="btn"
                              title="رفتن به کیف پول برای شارژ"
                            >
                              شارژ {need.toLocaleString()} تومان
                            </Link>
                          )}

                          <button
                            className="btn"
                            onClick={() => {
                              setCancelId(a.id);
                              setCancelAppt(a);
                              setQuote(null);
                            }}
                            disabled={cancel.isPending}
                          >
                            لغو
                          </button>
                        </>
                      )}

                      {a.status === "CONFIRMED" && (
                        <button
                          className="btn"
                          onClick={async () => {
                            setCancelId(a.id);
                            setCancelAppt(a);
                            setQuote(null);
                            setQuoteLoading(true);
                            try {
                              await fetchRefundQuote(a.id);
                            } finally {
                              setQuoteLoading(false);
                            }
                          }}
                          disabled={cancel.isPending}
                          title="لغو با محاسبه بازگشت وجه پلکانی"
                        >
                          لغو (با بازگشت وجه)
                        </button>
                      )}

                      {isFetching && <div className="muted text-xs">…</div>}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center gap-2 justify-center mt-4">
                <button
                  className="btn"
                  disabled={page <= 1}
                  onClick={() =>
                    setParam("page", String(Math.max(1, page - 1)))
                  }
                >
                  قبلی
                </button>
                <div className="badge">
                  صفحه {page} از {totalPages}
                </div>
                <button
                  className="btn"
                  disabled={page >= totalPages}
                  onClick={() =>
                    setParam("page", String(Math.min(totalPages, page + 1)))
                  }
                >
                  بعدی
                </button>
              </div>
            )}
          </>
        )}

        {/* Pay Modal */}
        <ConfirmModal
          open={payId != null}
          title="پرداخت نوبت"
          message={
            <>
              می‌خوای این نوبت رو از طریق کیف پول پرداخت کنی؟
              <br />
              در صورت کافی نبودن موجودی، ابتدا کیف رو شارژ کن.
            </>
          }
          confirmText={pay.isPending ? "در حال پرداخت…" : "پرداخت"}
          onConfirm={() => payId != null && pay.mutate(payId)}
          onClose={() => (pay.isPending ? null : setPayId(null))}
          busy={pay.isPending}
        />

        {/* Cancel Modal */}
        <ConfirmModal
          open={cancelId != null}
          title="لغو نوبت"
          message={cancelModalMessage}
          confirmText={cancel.isPending ? "در حال لغو…" : "لغو نوبت"}
          onConfirm={() => cancelId != null && cancel.mutate(cancelId)}
          onClose={() => {
            if (cancel.isPending) return;
            setCancelId(null);
            setCancelAppt(null);
            setQuote(null);
            setQuoteLoading(false);
          }}
          busy={cancel.isPending}
        />
      </PageShell>
    </>
  );
}
