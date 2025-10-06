"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useRouter } from "next/navigation";
import PageShell from "@/components/PageShell";
import toast from "react-hot-toast";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", { phone, password });
      const token: string = data?.token;
      if (!token) throw new Error("توکن دریافت نشد");
      await login(token);
      toast.success("ورود موفق!");
      router.push("/");
    } catch (err: any) {
      const msg = err?.response?.data?.error;
      if (msg === "invalid credentials") {
        toast.error("شماره موبایل یا رمز عبور اشتباه است");
      } else if (msg === "Invalid body") {
        toast.error("ورودی‌ها معتبر نیستند");
      } else {
        toast.error("خطا در ورود، لطفاً دوباره تلاش کنید");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell title="ورود">
      <form onSubmit={submit} className="card p-5 max-w-md mx-auto space-y-4">
        <div>
          <label className="text-sm">شماره موبایل</label>
          <input
            className="input mt-1"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="مثلاً 09123456789"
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
            placeholder="حداقل ۴ کاراکتر"
            required
          />
        </div>
        <button
          type="submit"
          className="btn btn-primary w-full"
          disabled={loading}
        >
          {loading ? "در حال ورود..." : "ورود"}
        </button>
      </form>
    </PageShell>
  );
}
