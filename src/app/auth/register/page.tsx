"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider"; // اضافه شده برای login بعد از ثبت نام

export default function RegisterPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 🔹 اعتبارسنجی سمت کلاینت
    if (name.trim().length < 2) {
      toast.error("نام باید حداقل ۲ کاراکتر باشد");
      return;
    }
    if (phone.trim().length < 8) {
      toast.error("شماره موبایل معتبر نیست");
      return;
    }
    if (password.length < 4) {
      toast.error("رمز عبور باید حداقل ۴ کاراکتر باشد");
      return;
    }

    try {
      const res = await api.post("/auth/register", { name, phone, password });
      const token = res.data?.token as string | undefined;

      toast.success("ثبت‌نام موفق؛ وارد شدید");

      if (token) {
        await login(token); // کاربر را لاگین می‌کنیم
      }

      router.push("/");
    } catch (e: any) {
      const msg =
        e?.response?.data?.error || e?.message || "ثبت‌نام ناموفق بود";
      toast.error(msg);
    }
  };

  return (
    <div className="max-w-md mx-auto p-6 card space-y-4">
      <h1 className="text-xl font-bold">ثبت نام</h1>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="text-sm">نام</label>
          <input
            className="input mt-1"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="text-sm">شماره موبایل</label>
          <input
            className="input mt-1"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="text-sm">رمز عبور</label>
          <input
            type="password"
            className="input mt-1"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button className="btn btn-primary w-full" type="submit">
          ثبت نام
        </button>
      </form>
    </div>
  );
}
