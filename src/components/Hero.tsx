"use client";

import React from "react";
import dynamic from "next/dynamic";

// Player لوتی را فقط در کلاینت لود کن
const LottiePlayer = dynamic(
  () => import("@lottiefiles/react-lottie-player").then((m) => m.Player),
  { ssr: false }
);

export default function Hero({
  title,
  subtitle,
  lottieSrc = "https://assets2.lottiefiles.com/packages/lf20_9wpyhdzo.json",
}: {
  title: string;
  subtitle?: string;
  lottieSrc?: string;
}) {
  return (
    <section className="card p-6">
      <div className="grid md:grid-cols-2 gap-6 items-center">
        {/* متن سمت راست (در RTL) */}
        <div className="space-y-3">
          <h1 className="text-2xl font-extrabold">{title}</h1>
          {subtitle ? <p className="muted leading-7">{subtitle}</p> : null}

          <div className="flex flex-wrap gap-2 pt-2">
            {/* اگر بخواهی این دکمه‌ها را پراپ کنی، بعداً قابل تغییر است */}
            <a href="/providers" className="btn btn-primary">
              پیدا کردن ارائه‌دهنده
            </a>
            <a href="/auth/register" className="btn">
              ثبت‌نام سریع
            </a>
          </div>
        </div>

        {/* انیمیشن (چپ) — فقط در کلاینت */}
        <div className="flex justify-center">
          {/* اگر لوتی در دسترس نباشد، هیچ مشکلی پیش نمی‌آید */}
          <div className="w-[min(420px,86vw)] aspect-square">
            {/* LottiePlayer فقط در مرورگر رندر می‌شود */}
            <LottiePlayer autoplay loop src={lottieSrc} />
          </div>
        </div>
      </div>
    </section>
  );
}
