"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useEffect, useMemo, useState } from "react";
import PageShell from "@/components/PageShell";
import toast from "react-hot-toast";
import { useSearchParams } from "next/navigation";
import EmptyState from "@/components/EmptyState";
import { LOTTIES } from "@/lib/lotties";
import Breadcrumbs from "@/components/Breadcrumbs";
import ProtectedRoute from "@/components/ProtectedRoute";

type TxType = "DEPOSIT" | "PAYMENT" | "REFUND" | "WITHDRAW"; // ← WITHDRAW اضافه شد
type TxStatus = "PENDING" | "SUCCESS" | "FAILED";

type Transaction = {
  id: number;
  amount: number;
  type: TxType;
  description?: string | null;
  createdAt: string;
  status?: TxStatus;
};

type WalletResp = {
  balance: number;
  transactions?: Transaction[];
};

type Paged<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

/** ساده: مودال تأیید/فرم */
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

export default function WalletPageWrapper() {
  return (
    <ProtectedRoute>
      <WalletPage />
    </ProtectedRoute>
  );
}

function WalletPage() {
  const qc = useQueryClient();
  const sp = useSearchParams();

  /** --- خواندن پارامترهای URL --- */
  const suggest = Number(sp.get("suggest") || 0); // مبلغ پیشنهادی شارژ
  const initialFilter = (sp.get("filter") || "").toUpperCase(); // فیلتر نوع تراکنش

  // مبلغ پیش‌فرض شارژ
  const [amount, setAmount] = useState<number>(Math.max(100000, suggest || 0));

  // فیلتر و صفحه‌بندی گزارش
  const [type, setType] = useState<
    "REFUND" | "PAYMENT" | "DEPOSIT" | "WITHDRAW" | "ALL"
  >("REFUND");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    if (!Number.isFinite(suggest)) return;
    if (suggest > 0) {
      setAmount(Math.max(100000, suggest));
    }
  }, [suggest]);

  useEffect(() => {
    if (!initialFilter) return;
    if (
      ["REFUND", "PAYMENT", "DEPOSIT", "WITHDRAW", "ALL"].includes(
        initialFilter
      )
    ) {
      setType(initialFilter as any);
      setPage(1);
    }
  }, [initialFilter]);

  // 1) موجودی کیف (+10 تراکنش آخر)
  const {
    data: wallet,
    isLoading: loadingWallet,
    isError: walletError,
    refetch: refetchWallet,
  } = useQuery<WalletResp>({
    queryKey: ["wallet"],
    queryFn: async () => (await api.get("/wallet")).data,
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchOnMount: "always",
  });

  // 2) گزارش تراکنش‌ها (اگر /transactions ندارید، از /wallet fallback می‌گیرد)
  const {
    data: txData,
    isLoading: loadingTx,
    isError: txError,
    error: txErrObj,
  } = useQuery<Paged<Transaction> | Transaction[]>({
    queryKey: ["transactions", type, page, pageSize],
    queryFn: async () => {
      try {
        const params =
          type === "ALL"
            ? `?page=${page}&pageSize=${pageSize}`
            : `?type=${type}&page=${page}&pageSize=${pageSize}`;
        // اگر اندپوینت مستقل دارید:
        const resp = await api.get(`/transactions${params}`);
        return resp.data;
      } catch (e) {
        // fallback به /wallet
        const w = (await api.get("/wallet")).data as WalletResp;
        const all = (w.transactions ?? []).slice().sort((a, b) => {
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        });
        const filtered =
          type === "ALL" ? all : all.filter((t) => t.type === type);
        const total = filtered.length;
        const start = (page - 1) * pageSize;
        const items = filtered.slice(start, start + pageSize);
        return {
          items,
          total,
          page,
          pageSize,
          totalPages: Math.max(1, Math.ceil(total / pageSize)),
        } as Paged<Transaction>;
      }
    },
    placeholderData: keepPreviousData,
    staleTime: 5000,
  });

  const txItems: Transaction[] = useMemo(() => {
    if (!txData) return [];
    return Array.isArray(txData) ? txData : txData.items ?? [];
  }, [txData]);

  const txTotalPages = useMemo(() => {
    if (!txData) return 1;
    return Array.isArray(txData) ? 1 : txData.totalPages ?? 1;
  }, [txData]);

  // شارژ کیف
  const deposit = useMutation({
    mutationFn: async (body: { amount: number }) =>
      (await api.post("/wallet/deposit", body)).data,
    onSuccess: async () => {
      toast.success("موجودی شارژ شد");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["wallet"] }),
        qc.invalidateQueries({ queryKey: ["transactions"] }),
      ]);
    },
    onError: (e: any) => {
      console.error("deposit error:", e?.response?.data ?? e);
      toast.error(e?.response?.data?.error ?? "خطا در شارژ");
    },
  });

  // ====== برداشت کیف ======
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState<number>(0);

  useEffect(() => {
    // وقتی کیف لود شد، مبلغ پیش‌فرض برداشت = تمام موجودی
    if (wallet?.balance != null) {
      setWithdrawAmount(wallet.balance > 0 ? wallet.balance : 0);
    }
  }, [wallet?.balance]);

  const withdraw = useMutation({
    mutationFn: async (amt: number) =>
      (await api.post("/wallet/withdraw", { amount: amt })).data,
    onSuccess: async () => {
      toast.success("برداشت با موفقیت ثبت شد");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["wallet"] }),
        qc.invalidateQueries({ queryKey: ["transactions"] }),
      ]);
      setWithdrawOpen(false);
    },
    onError: (e: any) => {
      console.error("withdraw error:", e?.response?.data ?? e);
      toast.error(e?.response?.data?.error ?? "خطا در برداشت");
    },
  });

  const balance = wallet?.balance ?? 0;

  // Toolbar بالای صفحه
  const toolbar = (
    <div className="flex items-center gap-2">
      <input
        type="number"
        className="input sm:w-48"
        value={amount}
        min={10000}
        onChange={(e) => setAmount(Number(e.target.value))}
        placeholder="مبلغ (تومان)"
      />
      <button
        className="btn btn-primary"
        disabled={deposit.isPending || amount <= 0}
        onClick={() => deposit.mutate({ amount })}
      >
        شارژ کیف
      </button>
    </div>
  );

  return (
    <>
      <Breadcrumbs
        items={[{ href: "/", label: "خانه" }, { label: "کیف پول" }]}
      />
      <PageShell title="کیف پول" toolbar={toolbar}>
        {/* بالای صفحه: کارت‌ها */}
        {loadingWallet ? (
          <div className="grid sm:grid-cols-2 gap-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="card p-4 space-y-3">
                <div className="h-4 w-1/2 rounded bg-[var(--color-surface-soft)]" />
                <div className="h-4 w-1/3 rounded bg-[var(--color-surface-soft)]" />
                <div className="h-10 w-full rounded bg-[var(--color-surface-soft)]" />
              </div>
            ))}
          </div>
        ) : walletError ? (
          <div className="card p-6 text-center">خطا در دریافت کیف پول.</div>
        ) : (
          <>
            <div className="grid sm:grid-cols-2 gap-4">
              {/* موجودی + برداشت */}
              <div className="card p-4">
                <div className="muted text-sm">موجودی فعلی</div>
                <div className="text-2xl font-extrabold mt-1">
                  {wallet?.balance?.toLocaleString?.() ?? 0} تومان
                </div>
                <div className="mt-3">
                  <button
                    className="btn"
                    disabled={withdraw.isPending || (wallet?.balance ?? 0) <= 0}
                    onClick={() => setWithdrawOpen(true)}
                    title={balance <= 0 ? "موجودی کافی نیست" : "برداشت موجودی"}
                  >
                    برداشت موجودی
                  </button>
                </div>
              </div>

              {/* راهنما */}
              <div className="card p-4">
                <div className="muted text-sm mb-2">راهنما</div>
                <ul className="space-y-1 text-sm">
                  <li>پس از شارژ، می‌تونی نوبت‌های رزرو شده رو پرداخت کنی.</li>
                  <li>لغو نوبت تأییدشده → بازگشت وجه (REFUND) به کیف پول.</li>
                  <li>برداشت موجودی باعث ثبت تراکنش WITHDRAW می‌شود.</li>
                </ul>
              </div>
            </div>

            {/* گزارش تراکنش‌ها */}
            <div className="card p-4 space-y-3 mt-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">تراکنش‌ها</h3>

                {/* فیلتر نوع تراکنش */}
                <div className="flex items-center gap-2">
                  <select
                    className="input w-44"
                    value={type}
                    onChange={(e) => {
                      setType(
                        e.target.value as
                          | "REFUND"
                          | "PAYMENT"
                          | "DEPOSIT"
                          | "WITHDRAW"
                          | "ALL"
                      );
                      setPage(1);
                    }}
                  >
                    <option value="REFUND">فقط REFUND</option>
                    <option value="PAYMENT">فقط PAYMENT</option>
                    <option value="DEPOSIT">فقط DEPOSIT</option>
                    <option value="WITHDRAW">فقط WITHDRAW</option>
                    <option value="ALL">همه</option>
                  </select>
                </div>
              </div>

              {/* بدنه لیست */}
              {loadingTx ? (
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-14 rounded-xl bg-[var(--color-surface-soft)]"
                    />
                  ))}
                </div>
              ) : txError && !txItems.length ? (
                <div className="card p-6 text-center">
                  خطا در دریافت تراکنش‌ها.
                  <div className="muted text-xs mt-1">
                    {(txErrObj as any)?.message ?? ""}
                  </div>
                </div>
              ) : txItems.length === 0 ? (
                <EmptyState
                  title="تراکنشی ثبت نشده"
                  subtitle="در اینجا لیست واریزها، پرداخت‌ها و بازگشت‌وجه‌ها نمایش داده می‌شود."
                  lottie={LOTTIES.emptyWallet}
                  size="md"
                  ctaHref="/providers"
                  ctaLabel="رزرو و پرداخت نوبت"
                />
              ) : (
                <>
                  <div className="space-y-2">
                    {txItems.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between rounded-xl border border-[var(--color-border)] p-3 bg-[var(--color-surface-soft)]"
                      >
                        <div className="text-sm">
                          <div className="font-medium">
                            {mapTypeFa(t.type)}{" "}
                            {t.status ? (
                              <span className="badge ms-1">{t.status}</span>
                            ) : null}
                          </div>
                          <div className="muted text-xs">
                            {new Date(t.createdAt).toLocaleString()}
                          </div>
                          {t.description ? (
                            <div className="muted text-xs mt-1">
                              توضیح: {t.description}
                            </div>
                          ) : null}
                        </div>
                        <div
                          className={`font-semibold ${
                            t.type === "DEPOSIT" || t.type === "REFUND"
                              ? "text-emerald-500"
                              : "text-rose-500"
                          }`}
                        >
                          {t.amount > 0 ? "+" : ""}
                          {t.amount.toLocaleString?.()} تومان
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* صفحه‌بندی */}
                  {txTotalPages > 1 && (
                    <div className="flex items-center gap-2 justify-center mt-3">
                      <button
                        className="btn"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        قبلی
                      </button>
                      <div className="badge">
                        صفحه {page} از {txTotalPages}
                      </div>
                      <button
                        className="btn"
                        disabled={page >= txTotalPages}
                        onClick={() =>
                          setPage((p) => Math.min(txTotalPages, p + 1))
                        }
                      >
                        بعدی
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}

        {/* مودال برداشت */}
        <Modal
          open={withdrawOpen}
          title="برداشت موجودی"
          onClose={() =>
            withdraw.isPending ? undefined : setWithdrawOpen(false)
          }
        >
          <div className="space-y-3">
            <div className="muted text-sm">
              موجودی قابل برداشت: {balance.toLocaleString()} تومان
            </div>
            <div>
              <label className="text-sm">مبلغ برداشت (تومان)</label>
              <input
                className="input mt-1"
                type="number"
                min={0}
                value={withdrawAmount}
                onChange={(e) =>
                  setWithdrawAmount(Math.max(0, Number(e.target.value)))
                }
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                className="btn"
                onClick={() => setWithdrawOpen(false)}
                disabled={withdraw.isPending}
              >
                انصراف
              </button>
              <button
                className="btn btn-primary"
                disabled={
                  withdraw.isPending ||
                  withdrawAmount <= 0 ||
                  withdrawAmount > balance
                }
                onClick={() => withdraw.mutate(withdrawAmount)}
                title={
                  withdrawAmount > balance ? "مبلغ بیشتر از موجودی است" : ""
                }
              >
                {withdraw.isPending ? "در حال ثبت…" : "ثبت برداشت"}
              </button>
            </div>
            <div className="muted text-xs">
              حداقل مبلغ برداشت از طرف سرور کنترل می‌شود.
            </div>
          </div>
        </Modal>
      </PageShell>
    </>
  );
}

function mapTypeFa(t: TxType) {
  switch (t) {
    case "DEPOSIT":
      return "واریز";
    case "PAYMENT":
      return "پرداخت";
    case "REFUND":
      return "بازگشت وجه";
    case "WITHDRAW":
      return "برداشت";
    default:
      return t;
  }
}
