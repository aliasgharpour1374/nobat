"use client";

import React from "react";
import dynamic from "next/dynamic";

// Player فقط در کلاینت لود شود تا SSR ارور document ندهد
const LottiePlayer = dynamic(
  () => import("@lottiefiles/react-lottie-player").then((m) => m.Player),
  { ssr: false }
);

type Props = {
  title: string;
  subtitle?: string | React.ReactNode;
  lottie?: string;
  ctaHref?: string;
  ctaLabel?: string | undefined;
  onCtaClick?: () => void;
  size?: "sm" | "md" | "lg";
  className?: string;
};

export default function EmptyState({
  title,
  subtitle,
  lottie,
  ctaHref,
  ctaLabel,
  onCtaClick,
  size = "md",
  className = "",
}: Props) {
  const dim =
    size === "sm" ? "w-[180px]" : size === "lg" ? "w-[360px]" : "w-[260px]";

  const CtaButton = () => {
    if (!ctaHref && !onCtaClick) return null;
    return (
      <div className="mt-3">
        {ctaHref ? (
          <a href={ctaHref} className="btn btn-primary">
            {ctaLabel ?? "اقدام"}
          </a>
        ) : (
          <button onClick={onCtaClick} className="btn btn-primary">
            {ctaLabel ?? "اقدام"}
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      className={`card p-6 flex flex-col items-center text-center ${className}`}
    >
      {lottie ? (
        <div className={`${dim}`}>
          <LottiePlayer autoplay loop src={lottie} />
        </div>
      ) : null}

      <h3 className="font-semibold mt-2">{title}</h3>
      {subtitle ? (
        <div className="muted text-sm leading-7 mt-1">{subtitle}</div>
      ) : null}

      <CtaButton />
    </div>
  );
}
