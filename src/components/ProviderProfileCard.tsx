// src/components/ProviderProfileCard.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api } from "@/lib/api";
import { PROVINCES, getCitiesOfProvince } from "@/lib/geo";

type Specialty = { id: number; name: string };

type ProviderDetail = {
  id: number;
  price?: number | null;
  rating?: number | null;
  province?: string | null;
  city?: string | null;
  address?: string | null;
  bio?: string | null;
  user?: { id: number; name?: string | null } | null;
  specialty?: { id: number; name: string } | null;
};

function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-[min(640px,92vw)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">{title}</h3>
          <button className="btn" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}

export default function ProviderProfileCard({
  provider,
  canEdit = false,
}: {
  provider?: ProviderDetail;
  canEdit?: boolean;
}) {
  const qc = useQueryClient();

  // -------- کارت نمایش (read-only) --------
  const ReadOnlyCard = (
    <div className="card p-5 space-y-2">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">
          {provider?.user?.name ?? "بدون‌نام"}
        </h1>
        {typeof provider?.rating === "number" && (
          <span className="badge">⭐ {provider.rating.toFixed(1)}</span>
        )}
      </div>
      <div className="muted">
        {provider?.specialty?.name ?? "بدون تخصص"} — شناسه #{provider?.id}
      </div>

      {provider?.price != null && (
        <div className="text-sm">
          تعرفه: {provider.price.toLocaleString?.()} تومان
        </div>
      )}
      <div className="text-xs muted">
        {provider?.province ? `استان: ${provider.province}` : "استان: —"}
      </div>
      <div className="text-xs muted">
        {provider?.city ? `شهر: ${provider.city}` : "شهر: —"}
      </div>
      <div className="text-xs muted">
        {provider?.address ? `آدرس: ${provider.address}` : "آدرس: —"}
      </div>

      {provider?.bio && (
        <p className="mt-2 text-sm leading-7">{provider.bio}</p>
      )}

      {canEdit && (
        <div className="pt-2">
          <button className="btn" onClick={() => setOpen(true)}>
            ویرایش پروفایل
          </button>
        </div>
      )}
    </div>
  );

  // اگر provider پاس داده شده و اجازهٔ ویرایش نداریم → فقط کارت نمایش
  if (provider && !canEdit) {
    return ReadOnlyCard;
  }

  // ---------------- ویرایش با مودال ----------------
  const [open, setOpen] = useState(false);

  // داده‌ی اولیه برای فرم: اگر provider نداریم، از /providers/mine بخوان
  const { data: mine, isLoading: loadingMine } = useQuery<ProviderDetail>({
    queryKey: ["provider:mine:for-edit"],
    queryFn: async () => (await api.get("/providers/mine")).data,
    enabled: !provider && canEdit, // فقط وقتی prop نداریم و ممکن است ویرایش کنیم
  });

  const source = provider ?? mine;
  const providerId = source?.id;

  // تخصص‌ها
  const { data: specialties } = useQuery<Specialty[]>({
    queryKey: ["specialties"],
    queryFn: async () => (await api.get("/specialties")).data,
    staleTime: 60_000,
  });

  // فیلدهای فرم و مقداردهی اولیه در زمان باز شدن مودال
  const [name, setName] = useState<string>("");
  const [specialtyId, setSpecialtyId] = useState<number | "">("");
  const [price, setPrice] = useState<number | "">("");
  const [province, setProvince] = useState<string>("");
  const [city, setCity] = useState<string>("");
  const [address, setAddress] = useState<string>("");

  useEffect(() => {
    if (!open) return;
    if (!source) return;
    setName(source.user?.name ?? "");
    setSpecialtyId(source.specialty?.id ?? "");
    setPrice(source.price ?? "");
    setProvince(source.province ?? "");
    setCity(source.city ?? "");
    setAddress(source.address ?? "");
  }, [open, source]);

  // شهرها بر اساس استان
  const cityOptions = useMemo(() => getCitiesOfProvince(province), [province]);
  useEffect(() => {
    if (!province) setCity("");
    else if (city && !cityOptions.includes(city)) setCity("");
  }, [province, city, cityOptions]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!providerId) throw new Error("شناسهٔ ارائه‌دهنده نامشخص است");
      const body: any = {
        name: name || null,
        specialtyId: specialtyId === "" ? null : Number(specialtyId),
        price: price === "" ? null : Number(price),
        province: province || null,
        city: city || null,
        address: address || null,
      };
      return (await api.put(`/providers/${providerId}`, body)).data;
    },
    onSuccess: async () => {
      toast.success("پروفایل با موفقیت ذخیره شد");
      setOpen(false);
      // invalidate کش‌ها
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["provider", String(providerId)] }),
        qc.invalidateQueries({ queryKey: ["provider:mine"] }),
        qc.invalidateQueries({ queryKey: ["providers"] }),
      ]);
    },
    onError: (e: any) => {
      console.error("save provider error:", e?.response?.data ?? e);
      toast.error(e?.response?.data?.error ?? "خطا در ذخیره پروفایل");
    },
  });

  return (
    <>
      {provider ? ReadOnlyCard : null}

      {canEdit && (
        <Modal
          open={open}
          title="ویرایش پروفایل ارائه‌دهنده"
          onClose={() => (!saveMutation.isPending ? setOpen(false) : null)}
        >
          {loadingMine && !provider ? (
            <div className="space-y-3">
              <div className="h-4 w-1/2 rounded bg-[var(--color-surface-soft)]" />
              <div className="h-4 w-1/3 rounded bg-[var(--color-surface-soft)]" />
              <div className="h-10 w-full rounded bg-[var(--color-surface-soft)]" />
            </div>
          ) : !source ? (
            <div>امکان دریافت اطلاعات برای ویرایش وجود ندارد.</div>
          ) : (
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm">نام</label>
                  <input
                    className="input mt-1"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="نام شما"
                  />
                </div>

                <div>
                  <label className="text-sm">تخصص</label>
                  <select
                    className="input mt-1"
                    value={specialtyId}
                    onChange={(e) =>
                      setSpecialtyId(
                        e.target.value ? Number(e.target.value) : ""
                      )
                    }
                  >
                    <option value="">— انتخاب تخصص —</option>
                    {(specialties ?? []).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm">تعرفه (تومان)</label>
                  <input
                    type="number"
                    className="input mt-1"
                    value={price}
                    onChange={(e) =>
                      setPrice(
                        e.target.value === "" ? "" : Number(e.target.value)
                      )
                    }
                    placeholder="مثلاً 250000"
                    min={0}
                  />
                </div>

                <div>
                  <label className="text-sm">استان</label>
                  <select
                    className="input mt-1"
                    value={province}
                    onChange={(e) => {
                      setProvince(e.target.value);
                      setCity("");
                    }}
                  >
                    <option value="">— انتخاب استان —</option>
                    {PROVINCES.map((p) => (
                      <option key={p.name} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm">شهر</label>
                  <select
                    className="input mt-1"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    disabled={!province}
                  >
                    {!province ? (
                      <option value="">ابتدا استان را انتخاب کنید</option>
                    ) : (
                      <>
                        <option value="">— انتخاب شهر —</option>
                        {cityOptions.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="text-sm">آدرس</label>
                  <input
                    className="input mt-1"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="مثلاً: خیابان ...، کوچه ...، پلاک ..."
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  className="btn"
                  onClick={() => setOpen(false)}
                  disabled={saveMutation.isPending}
                >
                  انصراف
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => saveMutation.mutate()}
                  disabled={saveMutation.isPending}
                >
                  {saveMutation.isPending ? "در حال ذخیره…" : "ذخیره"}
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* اگر در حالت نمایش هستیم و مجوز ویرایش داریم، دکمه نمایش داده شود */}
      {!provider && canEdit && (
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div className="font-semibold">پروفایل ارائه‌دهنده</div>
            <button className="btn" onClick={() => setOpen(true)}>
              ویرایش پروفایل
            </button>
          </div>
          <div className="muted text-sm mt-2">
            روی «ویرایش پروفایل» کلیک کنید تا اطلاعاتتان را تکمیل کنید.
          </div>
        </div>
      )}
    </>
  );
}
