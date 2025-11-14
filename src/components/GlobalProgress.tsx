// src/components/GlobalProgress.tsx
"use client";
import { useEffect } from "react";
import NProgress from "nprogress";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import "nprogress/nprogress.css";

// سبک دهی سریع
NProgress.configure({ showSpinner: false, trickleSpeed: 100 });

export default function GlobalProgress() {
  const pathname = usePathname();
  const sp = useSearchParams();

  // هر بار مسیر/پارامتر عوض شد → نمایش/پنهان
  useEffect(() => {
    NProgress.start();
    const t = setTimeout(() => NProgress.done(), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, sp?.toString()]);

  return null;
}
