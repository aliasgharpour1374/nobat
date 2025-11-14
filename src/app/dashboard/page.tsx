//src/app/dashboard
"use client";

import React from "react";
import Link from "next/link";
import { useProviderMine } from "@/hooks/useProvider";
import DashboardAppointments from "@/components/DashboardAppointments";
import ProviderProfileCard from "@/components/ProviderProfileCard";
import Breadcrumbs from "@/components/Breadcrumbs";

export default function DashboardPage() {
  const { data: provider, isLoading, isError } = useProviderMine();

  return (
    <>
      <Breadcrumbs
        items={[{ href: "/", label: "خانه" }, { label: "داشبورد" }]}
      />

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-4">
        {/* کارت اطلاعات ارائه‌دهنده */}
        <div className="card p-4">
          <h1 className="text-lg font-bold">داشبورد ارائه‌دهنده</h1>

          {isLoading ? (
            <p className="muted mt-2">در حال دریافت اطلاعات ارائه‌دهنده…</p>
          ) : isError ? (
            <p className="muted mt-2">خطا در دریافت ارائه‌دهنده</p>
          ) : !provider ? (
            <div className="mt-2">
              <p className="muted">ارائه‌دهنده‌ای برای این کاربر یافت نشد.</p>
              <Link href="/providers" className="btn mt-3">
                مشاهده ارائه‌دهندگان
              </Link>
            </div>
          ) : (
            <div className="mt-2 text-sm">
              <div>
                نام: <b>{provider.user?.name ?? "—"}</b>
              </div>
              <div className="mt-1">
                تخصص: {provider.specialty?.name ?? "—"}
              </div>
              <div className="mt-1">
                تعرفه پایه: {provider.price?.toLocaleString?.() ?? 0} تومان
              </div>
              <ProviderProfileCard
                provider={provider}
                canEdit={true /* یا isOwner */}
              />
            </div>
          )}
        </div>

        {/* کارت دسترسی سریع (اکشن‌ها) */}
        {provider && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="card p-4 space-y-2">
              <div className="font-semibold">زمان‌بندی نوبت‌ها</div>
              <div className="muted text-sm">
                ایجاد/مسدودسازی اسلات‌ها یا ثبت رزرو آفلاین.
              </div>
              <Link href="/dashboard/schedules" className="btn btn-primary">
                ورود به زمان‌بندی
              </Link>
            </div>

            <div className="card p-4 space-y-2">
              <div className="font-semibold">مالی و کیف پول</div>
              <div className="muted text-sm">
                مشاهده تراکنش‌ها، درآمدها و بازگشت وجه‌ها.
              </div>
              <Link href="/wallet" className="btn">
                رفتن به کیف پول
              </Link>
            </div>

            {/* اگر بعداً بخش‌های دیگری داشتی، اینجا اضافه کن */}
          </div>
        )}

        {/* مدیریت نوبت‌ها با همان کامپوننت قبلی */}
        {provider && <DashboardAppointments providerId={provider.id} />}
      </div>
    </>
  );
}
