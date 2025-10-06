"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "@/components/ThemeToggle";
import { useAuth } from "@/components/AuthProvider";
import { useEffect, useRef, useState } from "react";

const NavLink = ({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) => {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(href + "/");
  return (
    <Link
      href={href}
      className={`px-3 py-2 rounded-xl ${
        active
          ? "bg-[var(--color-surface-soft)]"
          : "hover:bg-[var(--color-surface-soft)]"
      }`}
    >
      {children}
    </Link>
  );
};

export default function NavBar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false); // mobile drawer
  const [dashOpen, setDashOpen] = useState(false); // dashboard dropdown (desktop)
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const isProvider =
    !!user && (user.role === "PROVIDER" || user.role === "ADMIN");

  // بستن Dropdown با کلیک بیرون
  useEffect(() => {
    if (!dashOpen) return;
    const onDocMouseDown = (e: MouseEvent) => {
      const el = dropdownRef.current;
      if (el && !el.contains(e.target as Node)) {
        setDashOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [dashOpen]);

  // بستن با Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDashOpen(false);
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-surface)]/80 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* Left */}
        <div className="flex items-center gap-2">
          <Link href="/" className="font-extrabold">
            Nobat.ir
          </Link>

          {/* Desktop nav */}
          <nav className="hidden sm:flex items-center gap-1 ms-3 relative">
            <NavLink href="/">خانه</NavLink>

            {/* Dashboard dropdown for provider/admin - کلیک‌محور */}
            {isProvider && (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  className="px-3 py-2 rounded-xl hover:bg-[var(--color-surface-soft)]"
                  onClick={() => setDashOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={dashOpen}
                  aria-controls="dashboard-menu"
                >
                  داشبورد ▾
                </button>

                {dashOpen && (
                  <div
                    id="dashboard-menu"
                    className="absolute top-full left-0 w-56 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-lg"
                    role="menu"
                    // با کلیک روی هر لینکی منو بسته شود (بدون نیاز به onClick روی Link)
                    onClickCapture={() => setDashOpen(false)}
                  >
                    <Link
                      href="/dashboard"
                      className="block px-3 py-2 rounded-xl hover:bg-[var(--color-surface-soft)]"
                      role="menuitem"
                    >
                      مدیریت نوبت‌ها
                    </Link>
                    <Link
                      href="/dashboard/schedules"
                      className="block px-3 py-2 rounded-xl hover:bg-[var(--color-surface-soft)]"
                      role="menuitem"
                    >
                      زمان‌بندی نوبت‌ها
                    </Link>
                  </div>
                )}
              </div>
            )}

            <NavLink href="/providers">ارائه‌دهندگان</NavLink>
            <NavLink href="/appointments">نوبت‌ها</NavLink>
            <NavLink href="/wallet">کیف پول</NavLink>
          </nav>
        </div>

        {/* Right */}
        <div className="flex items-center gap-2">
          <ThemeToggle />

          {/* Desktop auth */}
          <div className="hidden sm:flex items-center gap-2">
            {user ? (
              <>
                <span className="badge">{user?.name ?? "کاربر"}</span>
                <button className="btn" onClick={logout}>
                  خروج
                </button>
              </>
            ) : (
              <>
                <Link className="btn" href="/auth/login">
                  ورود
                </Link>
                <Link className="btn btn-primary" href="/auth/register">
                  ثبت‌نام
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            className="sm:hidden btn"
            aria-label="menu"
            onClick={() => setOpen((v) => !v)}
          >
            منو
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="sm:hidden border-t border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="max-w-6xl mx-auto px-4 py-3 flex flex-col gap-2">
            <NavLink href="/">خانه</NavLink>

            {/* Mobile dashboard links if provider */}
            {isProvider && (
              <>
                <Link href="/dashboard" className="btn">
                  مدیریت نوبت‌ها
                </Link>
                <Link href="/dashboard/schedules" className="btn">
                  زمان‌بندی نوبت‌ها
                </Link>
                <div className="h-px bg-[var(--color-border)] my-2" />
              </>
            )}

            <NavLink href="/providers">ارائه‌دهندگان</NavLink>
            <NavLink href="/appointments">نوبت‌ها</NavLink>
            <NavLink href="/wallet">کیف پول</NavLink>

            <div className="h-px bg-[var(--color-border)] my-2" />

            {user ? (
              <>
                <span className="badge">{user?.name ?? "کاربر"}</span>
                <button className="btn" onClick={logout}>
                  خروج
                </button>
              </>
            ) : (
              <>
                <Link className="btn" href="/auth/login">
                  ورود
                </Link>
                <Link className="btn btn-primary" href="/auth/register">
                  ثبت‌نام
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
