import type { Metadata } from "next";
import "./globals.css";
import NavBar from "@/components/NavBar";
import Footer from "@/components/Footer";
import { Vazirmatn } from "next/font/google";
import React from "react";
import AppToaster from "@/components/Toaster";
import ReactQueryProvider from "@/components/ReactQueryProvider";
import AuthProvider from "@/components/AuthProvider";
import ThemeProvider from "@/components/ThemeProvider";
import GlobalProgress from "@/components/GlobalProgress";

export const metadata: Metadata = {
  title: "سامانه نوبت‌دهی آنلاین",
  description: "رزرو نوبت برای هر نوع خدمت؛ پزشک، مربی، آرایشگر و ...",
};

const vazir = Vazirmatn({
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "800"],
  variable: "--font-vazir",
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body className={`${vazir.variable}`}>
        <ReactQueryProvider>
          <AuthProvider>
            <ThemeProvider>
              <GlobalProgress />
              <NavBar />
              <main className="min-h-[calc(100dvh-200px)]">{children}</main>
              <Footer />
              <AppToaster />
            </ThemeProvider>
          </AuthProvider>
        </ReactQueryProvider>
      </body>
    </html>
  );
}
