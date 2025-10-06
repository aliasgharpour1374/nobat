import Link from "next/link";
import React from "react";

export default function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 py-16 sm:py-20">
        <div className="grid md:grid-cols-2 gap-8 items-center">
          <div>
            <h1 className="text-3xl sm:text-5xl font-extrabold leading-[1.15]">
              رزرو نوبت برای هر نوع خدمت، سریع و ساده
            </h1>
            <p className="mt-4 text-gray-600 text-lg">
              پزشک، مربی ورزشی، آرایشگر، مشاور و… — همه در یکجا. زمان آزاد را
              ببین و با چند کلیک رزرو کن.
            </p>
            <div className="mt-6 flex gap-3">
              <Link
                href="/providers"
                className="px-5 py-3 rounded-2xl bg-black text-white"
              >
                یافتن ارائه‌دهنده
              </Link>
              <Link
                href="/register"
                className="px-5 py-3 rounded-2xl border hover:bg-gray-100"
              >
                ثبت‌نام
              </Link>
            </div>
            <div className="mt-6 text-sm text-gray-500">
              بدون نیاز به تماس تلفنی، با پشتیبانی کیف پول و بازگشت وجه.
            </div>
          </div>
          <div className="hidden md:block">
            <div className="aspect-[4/3] rounded-3xl bg-white shadow-xl border grid place-items-center">
              <div className="text-gray-400">
                اینجا می‌تونی بعداً اسکرین/تصویر قرار بدی
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
