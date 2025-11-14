//src/app/providers/[id]/page.tsx
"use client";

import React, { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { api } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import toast from "react-hot-toast";
import Link from "next/link";
import { ReviewList, ReviewForm } from "@/components/Reviews";
import { makeICS, downloadICS, googleCalendarLink } from "@/lib/calendar";
import ProviderProfileCard from "@/components/ProviderProfileCard"; // ✅ اضافه شد
import { useAuth } from "@/components/AuthProvider";
import Breadcrumbs from "@/components/Breadcrumbs";
import BookingStepper from "@/components/BookingStepper";

/* -------------------- Types -------------------- */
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

/* -------------------- UI helpers -------------------- */
function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card p-6 rounded-2xl dark:bg-gray-900 border dark:border-gray-800 shadow-sm">
      <h3 className="font-semibold mb-3">{title}</h3>
      {children}
    </section>
  );
}

function HeaderSkeleton() {
  return (
    <div className="card p-6 rounded-2xl dark:bg-gray-900 border dark:border-gray-800">
      <div className="h-6 w-40 bg-gray-200 dark:bg-gray-800 rounded animate-pulse mb-2" />
      <div className="h-4 w-28 bg-gray-200 dark:bg-gray-800 rounded animate-pulse mb-3" />
      <div className="h-4 w-full bg-gray-200 dark:bg-gray-800 rounded animate-pulse mb-2" />
      <div className="h-4 w-3/4 bg-gray-200 dark:bg-gray-800 rounded animate-pulse" />
    </div>
  );
}

function SlotSkeleton() {
  return (
    <div className="h-12 rounded-xl bg-gray-200 dark:bg-gray-800 animate-pulse" />
  );
}

/* -------------------- Page -------------------- */
export default function ProviderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();

  const [page, setPage] = useState(1);
  const pageSize = 12;
  const { user } = useAuth();

  // Provider detail
  const {
    data: provider,
    isLoading: loadingProvider,
    isError: providerError,
  } = useQuery({
    queryKey: ["provider", id],
    queryFn: async () => (await api.get(`/providers/${id}`)).data,
    enabled: !!id,
  });

  const isOwner = useMemo(() => {
    if (!user || !provider) return false;
    return user.role === "ADMIN" || user.id === provider.user?.id;
  }, [user, provider]);

  // Schedules (ONLY FREE)
  const {
    data: schedResp,
    isLoading: loadingSched,
    isFetching: fetchingSched,
  } = useQuery<SchedulesResp>({
    // کلید کش شامل "free" شود تا از لیست‌های قدیمی جدا باشد
    queryKey: ["schedules", String(id), "free", page, pageSize] as const,
    queryFn: async () => {
      const res = await api.get<SchedulesResp>(`/schedules/provider/${id}`, {
        params: {
          page,
          pageSize,
          onlyFree: "true",
          from: new Date().toISOString(), // فقط آینده
        },
      });
      return res.data;
    },
    placeholderData: keepPreviousData,
  });

  const schedules: Schedule[] = Array.isArray(schedResp?.items)
    ? schedResp!.items
    : [];
  const totalPages = schedResp?.totalPages ?? 1;

  // Book mutation
  const book = useMutation({
    mutationFn: async (scheduleId: number) =>
      (await api.post("/appointments/book", { scheduleId })).data,
    onSuccess: () => {
      toast.success("نوبت رزرو شد! برای پرداخت به کیف پول برو.");
      // تازه‌سازی لیست زمان‌های آزاد این provider
      qc.invalidateQueries({
        queryKey: ["schedules", String(id), "free"],
        exact: false,
      });
      // اگر صفحه‌ی دیگری لیست نوبت‌ها را نمایش می‌دهد، می‌توانیم آن‌ها را هم invalidate کنیم
      qc.invalidateQueries({ queryKey: ["appointments:client"] });
      qc.invalidateQueries({ queryKey: ["wallet"] });
    },
    onError: (e: any) => {
      const msg = e?.response?.data?.error || e?.message || "خطا در رزرو";
      // اگر 400 بود (رزرو قبلی) → لیست رو تازه کنیم تا اسلات حذف بشه
      if (e?.response?.status === 400) {
        qc.invalidateQueries({
          queryKey: ["schedules", String(id), "free"],
          exact: false,
        });
      }
      console.error("book error raw:", e);
      if (e?.toJSON) console.error("book error toJSON:", e.toJSON());
      console.error("book error resp:", e?.response?.status, e?.response?.data);
      toast.error(msg);
    },
  });

  // ❌ این سه خط قبلاً وسط رندر بود و باعث لوپ درخواست‌ها می‌شد؛ حذف شدند:
  // qc.invalidateQueries({ queryKey: ["schedules", id] });
  // qc.invalidateQueries({ queryKey: ["appointments:client"] });
  // qc.invalidateQueries({ queryKey: ["wallet"] });

  const isLoading = loadingProvider || loadingSched;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <Breadcrumbs
        items={[
          { href: "/", label: "خانه" },
          { href: "/providers", label: "ارائه‌دهندگان" },
          { label: provider?.user?.name ?? `/${id}` },
        ]}
      />
      {/* Header: Provider Profile */}
      {isLoading ? (
        <HeaderSkeleton />
      ) : providerError || !provider ? (
        <div className="card p-6 text-center">ارائه‌دهنده پیدا نشد.</div>
      ) : (
        <>
          {/* کارت پروفایل + دکمه ویرایش (اگر مالک) */}
          <ProviderProfileCard provider={provider} canEdit={isOwner} />

          {/* دکمه بازگشت در بالای صفحه */}
          <div className="flex justify-end">
            <Link
              href="/providers"
              className="px-4 py-2 rounded-xl border dark:border-gray-800 text-sm hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              بازگشت
            </Link>
          </div>
        </>
      )}

      <Section title="رزرو آنلاین">
        {provider ? (
          <BookingStepper
            providerId={provider.id}
            providerName={provider.user?.name}
            price={provider.price}
            onBooked={() => {
              // اگر خواستی کار اضافی انجام دهی
              toast.success("رزرو ثبت شد. لطفاً پرداخت را انجام دهید.");
            }}
          />
        ) : (
          <div className="muted">در حال بارگذاری ارائه‌دهنده…</div>
        )}
      </Section>

      {/* Schedules */}
      <Section title="زمان‌های آزاد">
        {loadingSched ? (
          <div className="card p-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <SlotSkeleton key={i} />
            ))}
          </div>
        ) : schedules.length > 0 ? (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {schedules.map((s) => (
                <div
                  key={s.id}
                  className="card p-3 rounded-xl dark:bg-gray-800/60 border dark:border-gray-800 flex items-center justify-between"
                >
                  <div className="text-sm">
                    <div>{fmtDateTime(s.startTime)}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      تا {fmtDateTime(s.endTime)}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      disabled={book.isPending}
                      onClick={() => book.mutate(s.id)}
                      className="px-3 py-2 rounded-xl text-sm bg-primary text-white dark:bg-white dark:text-gray-900"
                    >
                      رزرو
                    </button>

                    {/* ICS download */}
                    <button
                      onClick={() => {
                        const title = `نوبت با ${
                          provider?.user?.name || "ارائه‌دهنده"
                        }`;
                        const ics = makeICS({
                          title,
                          description: provider?.specialty?.name || "",
                          start: new Date(s.startTime),
                          end: new Date(s.endTime),
                        });
                        downloadICS(
                          `appointment-${provider?.id}-${s.id}.ics`,
                          ics
                        );
                      }}
                      className="px-3 py-2 rounded-xl text-sm border dark:border-gray-800"
                      title="دانلود فایل تقویم"
                    >
                      .ICS
                    </button>

                    {/* Google Calendar */}
                    <a
                      href={googleCalendarLink({
                        title: `نوبت با ${
                          provider?.user?.name || "ارائه‌دهنده"
                        }`,
                        details: provider?.specialty?.name || "",
                        start: new Date(s.startTime),
                        end: new Date(s.endTime),
                      })}
                      target="_blank"
                      className="px-3 py-2 rounded-xl text-sm border dark:border-gray-800"
                    >
                      Google
                    </a>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                disabled={page <= 1 || fetchingSched}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 rounded-xl border dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50"
              >
                قبلی
              </button>
              <span className="text-sm text-gray-600 dark:text-gray-300">
                صفحه {page} از {totalPages}
              </span>
              <button
                disabled={page >= totalPages || fetchingSched}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-4 py-2 rounded-xl border dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50"
              >
                بعدی
              </button>
            </div>
          </>
        ) : (
          <div className="card p-6 rounded-xl dark:bg-gray-800/60 border dark:border-gray-800 text-gray-600 dark:text-gray-300">
            در حال حاضر زمان آزادی ثبت نشده است.
          </div>
        )}

        <div className="mt-4 text-xs text-gray-500 dark:text-gray-400">
          پس از رزرو، برای تایید نهایی باید پرداخت انجام دهید. به{" "}
          <Link href="/wallet" className="underline">
            کیف پول
          </Link>{" "}
          بروید.
        </div>
      </Section>

      {/* Info */}
      <Section title="راهنما">
        <ul className="card p-6 list-disc ps-6 text-sm text-gray-700 dark:text-gray-200 space-y-1">
          <li>
            می‌توانید قبل از پرداخت، رزرو را از لیست نوبت‌های خود لغو کنید.
          </li>
          <li>
            در صورت لغو نوبت تاییدشده، بازگشت وجه به کیف پول انجام می‌شود.
          </li>
          <li>در صورت نبود زمان مناسب، بعداً دوباره سر بزنید.</li>
        </ul>
      </Section>

      {/* Reviews */}
      <Section title="امتیاز و نظرات">
        <ReviewList providerId={Number(id)} />
      </Section>

      <Section title="ثبت نظر شما">
        <ReviewForm providerId={Number(id)} />
      </Section>
    </div>
  );
}
