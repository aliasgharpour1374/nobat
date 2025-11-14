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

type Schedule = {
  id: number;
  startTime: string; // ISO
  endTime: string; // ISO
};

type SchedulesResp = {
  items: Schedule[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

function fmtDT(v?: string) {
  return v ? new Date(v).toLocaleString() : "—";
}

export default function BookingStepper({
  providerId,
  providerName,
  price,
  onBooked,
}: {
  providerId: number;
  providerName?: string | null;
  price?: number | null;
  onBooked?: () => void;
}) {
  const qc = useQueryClient();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const [selected, setSelected] = useState<Schedule | null>(null);

  // خواندن اسلات‌های آزاد
  const { data, isLoading, isFetching } = useQuery<SchedulesResp>({
    queryKey: ["schedules", String(providerId), "free", page, pageSize],
    queryFn: async () => {
      const res = await api.get<SchedulesResp>(
        `/schedules/provider/${providerId}`,
        {
          params: {
            page,
            pageSize,
            onlyFree: "true",
            from: new Date().toISOString(),
          },
        }
      );
      return res.data;
    },
    placeholderData: keepPreviousData,
  });

  const schedules = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;

  // رزرو
  const book = useMutation({
    mutationFn: async (scheduleId: number) =>
      (await api.post("/appointments/book", { scheduleId })).data,
    onSuccess: async () => {
      toast.success("نوبت رزرو شد! برای پرداخت به کیف پول برو.");
      // invalidate چند بخش مرتبط
      await Promise.all([
        qc.invalidateQueries({
          queryKey: ["schedules", String(providerId), "free"],
          exact: false,
        }),
        qc.invalidateQueries({
          queryKey: ["appointments:client"],
          exact: false,
        }),
        qc.invalidateQueries({ queryKey: ["wallet"], exact: false }),
      ]);
      setStep(3);
      onBooked?.();
    },
    onError: (e: any) => {
      const msg = e?.response?.data?.error || e?.message || "خطا در رزرو";
      if (e?.response?.status === 400) {
        // اگر اسلات از دست رفته، لیست را تازه کنیم
        qc.invalidateQueries({
          queryKey: ["schedules", String(providerId), "free"],
          exact: false,
        });
      }
      toast.error(msg);
    },
  });

  return (
    <div className="card p-4 rounded-2xl border border-[var(--color-border)]">
      {/* Stepper header */}
      <div className="flex items-center gap-2 mb-3">
        <StepDot active={step === 1} done={step > 1} label="انتخاب زمان" />
        <div className="h-px flex-1 bg-[var(--color-border)]" />
        <StepDot active={step === 2} done={step > 2} label="بازبینی و رزرو" />
        <div className="h-px flex-1 bg-[var(--color-border)]" />
        <StepDot active={step === 3} done={false} label="موفقیت" />
      </div>

      {step === 1 && (
        <div className="space-y-3">
          <div className="muted text-sm">
            زمان‌های آزاد{" "}
            {providerName ? `برای ${providerName}` : "ارائه‌دهنده"}:
          </div>

          {isLoading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-12 rounded-xl bg-[var(--color-surface-soft)] animate-pulse"
                />
              ))}
            </div>
          ) : schedules.length === 0 ? (
            <div className="card p-4">در حال حاضر زمان آزادی ثبت نشده است.</div>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {schedules.map((s) => (
                  <button
                    key={s.id}
                    className={`p-3 rounded-xl border text-start ${
                      selected?.id === s.id
                        ? "border-[var(--color-primary)] bg-[var(--color-surface-soft)]"
                        : "border-[var(--color-border)] hover:bg-[var(--color-surface-soft)]"
                    }`}
                    onClick={() => setSelected(s)}
                  >
                    <div className="text-sm">
                      <div>{fmtDT(s.startTime)}</div>
                      <div className="text-xs muted">تا {fmtDT(s.endTime)}</div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2">
                  <button
                    className="btn"
                    disabled={page <= 1 || isFetching}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    قبلی
                  </button>
                  <span className="badge">
                    صفحه {page} از {totalPages}
                  </span>
                  <button
                    className="btn"
                    disabled={page >= totalPages || isFetching}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    بعدی
                  </button>
                </div>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  className="btn btn-primary"
                  disabled={!selected}
                  onClick={() => setStep(2)}
                >
                  ادامه
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3">
          <div className="muted text-sm">بازبینی نهایی:</div>
          <div className="rounded-xl border border-[var(--color-border)] p-3">
            <div className="text-sm">
              <div>
                ارائه‌دهنده: <b>{providerName ?? `#${providerId}`}</b>
              </div>
              <div>
                زمان: <b>{fmtDT(selected?.startTime)}</b>{" "}
                <span className="muted text-xs">
                  تا {fmtDT(selected?.endTime)}
                </span>
              </div>
              <div>
                تعرفه: <b>{(price ?? 0).toLocaleString()} تومان</b>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              className="btn"
              onClick={() => setStep(1)}
              disabled={book.isPending}
            >
              قبلی
            </button>
            <button
              className="btn btn-primary"
              onClick={() => selected && book.mutate(selected.id)}
              disabled={!selected || book.isPending}
            >
              {book.isPending ? "در حال رزرو…" : "رزرو نهایی"}
            </button>
          </div>

          <div className="muted text-xs">
            پس از رزرو، برای پرداخت به صفحهٔ <b>کیف پول</b> بروید.
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-2 text-center">
          <div className="text-lg font-bold text-green-600">
            رزرو با موفقیت ثبت شد
          </div>
          <div className="muted text-sm">
            برای تکمیل فرآیند، پرداخت را انجام دهید.
          </div>
          <div className="flex items-center justify-center gap-2 mt-2">
            <a href="/wallet" className="btn btn-primary">
              رفتن به کیف پول
            </a>
            <a href="/appointments?status=PENDING" className="btn">
              نوبت‌های من
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

function StepDot({
  active,
  done,
  label,
}: {
  active: boolean;
  done: boolean;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={`w-6 h-6 rounded-full flex items-center justify-center ${
          done
            ? "bg-green-500 text-white"
            : active
            ? "bg-[var(--color-primary)] text-white"
            : "border border-[var(--color-border)]"
        }`}
      >
        {done ? "✓" : active ? "•" : "○"}
      </div>
      <div className={`text-sm ${active ? "font-semibold" : "muted"}`}>
        {label}
      </div>
    </div>
  );
}
