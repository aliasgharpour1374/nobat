"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import toast from "react-hot-toast";
import { useState } from "react";

type Specialty = { id: number; name: string };
type Provider = {
  id: number;
  userId: number;
  specialtyId: number | null;
  bio: string | null;
  price: number | null;
  user?: { id: number; name: string };
};

export default function DashboardProvidersPage() {
  const { user } = useAuth();
  const qc = useQueryClient();

  // اگر Admin هستیم می‌تونیم یک providerId را دستی وارد کنیم، اگر Provider هستیم provider خودش را بگیریم
  const [providerId, setProviderId] = useState<number | undefined>(undefined);

  // گرفتن لیست تخصص‌ها
  const { data: specialties } = useQuery<Specialty[]>({
    queryKey: ["specialties"],
    queryFn: async () => (await api.get("/specialties")).data,
  });

  // اگر Provider هست، از /providers/by-user/me (اگر چنین روتی داری) یا /providers?userId= استفاده کن.
  const { data: myProvider } = useQuery<Provider | null>({
    queryKey: ["my-provider", user?.id],
    queryFn: async () => {
      if (!user) return null;
      // اگر بک‌اندت این روت را دارد:
      // return (await api.get("/providers/me")).data;
      // اگر نه، از روی userId بگیر:
      const res = await api.get(`/providers?userId=${user.id}`);
      const items: Provider[] = res.data?.items ?? [];
      return items[0] ?? null;
    },
    enabled: !!user,
  });

  // provider انتخاب شده برای ویرایش:
  const activeProviderId =
    (user?.role === "PROVIDER" ? myProvider?.id : providerId) ?? undefined;

  // گرفتن جزئیات provider انتخاب‌شده
  const { data: provider } = useQuery<Provider | null>({
    queryKey: ["provider-detail", activeProviderId],
    queryFn: async () => {
      if (!activeProviderId) return null;
      return (await api.get(`/providers/${activeProviderId}`)).data;
    },
    enabled: !!activeProviderId,
  });

  // فرم‌های محلی
  const [bio, setBio] = useState<string>("");
  const [price, setPrice] = useState<number | "">("");
  const [spec, setSpec] = useState<number | "">("");

  // وقتی provider لود شد، فرم را پر کن
  const filled = !!provider;
  if (filled && bio === "" && price === "" && spec === "") {
    setBio(provider!.bio ?? "");
    setPrice(provider!.price ?? "");
    setSpec(provider!.specialtyId ?? "");
  }

  // آپدیت
  const update = useMutation({
    mutationFn: async () => {
      if (!activeProviderId) throw new Error("Provider انتخاب نشده");
      const payload: any = {
        bio: bio || null,
        price: price === "" ? null : Number(price),
        specialtyId: spec === "" ? null : Number(spec),
      };
      return (await api.put(`/providers/${activeProviderId}`, payload)).data;
    },
    onSuccess: () => {
      toast.success("ذخیره شد");
      qc.invalidateQueries({ queryKey: ["provider-detail", activeProviderId] });
      qc.invalidateQueries({ queryKey: ["providers"] });
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.error || "خطا در ذخیره"),
  });

  return (
    <div className="space-y-6">
      <div className="card p-4 space-y-3">
        <h1 className="text-lg font-bold">مدیریت پروفایل ارائه‌دهنده</h1>

        {user?.role === "ADMIN" && (
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="label">شناسه Provider</label>
              <input
                type="number"
                className="input"
                value={providerId ?? ""}
                onChange={(e) =>
                  setProviderId(
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                placeholder="برای مدیر: شناسه را وارد کنید"
              />
            </div>
          </div>
        )}

        {!activeProviderId ? (
          <div className="muted">
            برای ویرایش، شناسه Provider را انتخاب کنید.
          </div>
        ) : !provider ? (
          <div className="muted">در حال بارگذاری یا موردی یافت نشد.</div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">نام</label>
              <input
                className="input"
                value={provider.user?.name ?? "—"}
                readOnly
              />
            </div>

            <div>
              <label className="label">تخصص</label>
              <select
                className="input"
                value={spec}
                onChange={(e) =>
                  setSpec(e.target.value ? Number(e.target.value) : "")
                }
              >
                <option value="">—</option>
                {(specialties ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="label">بیو</label>
              <textarea
                className="input min-h-24"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="توضیحات درباره شما/خدمت"
              />
            </div>

            <div>
              <label className="label">قیمت (تومان)</label>
              <input
                className="input"
                type="number"
                value={price}
                onChange={(e) =>
                  setPrice(e.target.value === "" ? "" : Number(e.target.value))
                }
                placeholder="مثلاً 200000"
              />
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            className="btn btn-primary"
            disabled={!activeProviderId || update.isPending}
            onClick={() => update.mutate()}
          >
            ذخیره تغییرات
          </button>
        </div>
      </div>
    </div>
  );
}
