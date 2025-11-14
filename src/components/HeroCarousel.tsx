"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

/** اسلایدها: هر اسلاید تصویر + کپشن + دکمهٔ اختصاصی خودش را دارد */
const slides = [
  {
    src: "/hero/poost.avif",
    caption: "نوبت‌گیری اینترنتی پزشکان",
    btnLabel: "👨‍⚕️ یافتن پزشک",
    query: "پزشک",
  },
  {
    src: "/hero/barber.webp",
    caption: "رزرو آنلاین آرایشگاه و زیبایی",
    btnLabel: "💇‍♀️ آرایشگر",
    query: "آرایشگر",
  },
  {
    src: "/hero/sport.jpeg",
    caption: "ورزش و آموزش — مربیان حرفه‌ای",
    btnLabel: "🏋️‍♂️ مربی",
    query: "مربی",
  },
  {
    src: "/hero/hoghogh.webp",
    caption: "خدمات فنی، تعمیرکار و نصاب",
    btnLabel: "🔧 تعمیرکار",
    query: "تعمیرکار",
  },
  {
    src: "/hero/teacher.webp",
    caption: "مدرس، کلاس تقویتی کنکور",
    btnLabel: "🔧 مدرس",
    query: "مدرس",
  },
];

export default function HeroHeroSection() {
  const [index, setIndex] = React.useState(0);
  const router = useRouter();
  const count = slides.length;

  // اتوپلی: هر ۵ ثانیه اسلاید بعدی
  React.useEffect(() => {
    const t = setInterval(() => {
      setIndex((i) => (i + 1) % count);
    }, 5000);
    return () => clearInterval(t);
  }, [count]);

  const goToProviders = (q: string) => {
    router.push(`/providers?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="relative w-full h-[380px] sm:h-[460px] overflow-hidden rounded-2xl shadow-lg">
      {/* لایهٔ اسلایدها - فقط اسلاید فعال قابل مشاهده است */}
      {slides.map((s, i) => {
        const active = i === index;
        return (
          <div
            key={i}
            className={`absolute inset-0 transition-opacity duration-700 ease-out ${
              active ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          >
            {/* تصویر پس‌زمینه */}
            <Image
              src={s.src}
              alt={s.caption}
              fill
              priority={i === 0}
              sizes="100vw"
              className="object-cover"
            />
            {/* گرادیان برای خوانایی متن */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

            {/* کپشن + دکمهٔ مربوط به همین اسلاید */}
            <div className="absolute bottom-10 right-8 text-white space-y-3 max-w-[85%]">
              <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold drop-shadow-lg">
                {s.caption}
              </h2>
              <button
                onClick={() => goToProviders(s.query)}
                className="px-5 py-2.5 bg-white/90 hover:bg-white text-gray-900 rounded-full text-sm font-semibold shadow"
              >
                {s.btnLabel}
              </button>
            </div>
          </div>
        );
      })}

      {/* دکمه‌های ناوبری (نقطه‌ای) */}
      <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-1 z-10">
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={() => setIndex(i)}
            className={`h-2 rounded-full transition-all ${
              i === index ? "w-6 bg-white" : "w-2 bg-white/50"
            }`}
            aria-label={`اسلاید ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
