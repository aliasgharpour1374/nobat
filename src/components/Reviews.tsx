"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useState } from "react";
import toast from "react-hot-toast";

function normalizeList(data: any): any[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
}

export function ReviewList({ providerId }: { providerId: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["reviews", providerId],
    queryFn: async () =>
      (await api.get(`/reviews/provider/${providerId}`)).data,
  });

  const list = normalizeList(data);

  if (isLoading) return <div className="muted">در حال بارگذاری نظرات…</div>;
  if (isError) return <div className="muted">خطا در دریافت نظرات</div>;
  if (list.length === 0)
    return <div className="card p-6 muted">نظری ثبت نشده است.</div>;

  return (
    <div className="space-y-2">
      {list.map((r: any) => (
        <div key={r.id} className="card p-3">
          <div className="flex items-center justify-between">
            <div className="font-medium">{r.client?.name ?? "کاربر"}</div>
            <span className="badge">⭐ {r.rating}/5</span>
          </div>
          {r.comment && <p className="text-sm mt-2">{r.comment}</p>}
          {r.createdAt && (
            <div className="muted text-xs mt-1">
              {new Date(r.createdAt).toLocaleString()}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function ReviewForm({ providerId }: { providerId: number }) {
  const qc = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const create = useMutation({
    mutationFn: async () =>
      (await api.post(`/reviews`, { providerId, rating, comment })).data,
    onSuccess: async () => {
      toast.success("نظر شما ثبت شد");
      setComment("");
      await qc.invalidateQueries({ queryKey: ["reviews", providerId] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.error ?? "خطا در ثبت"),
  });

  return (
    <form
      className="card p-4 space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        create.mutate();
      }}
    >
      <div>
        <label className="text-sm">امتیاز</label>
        <select
          className="select mt-1"
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
        >
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-sm">نظر شما</label>
        <textarea
          className="textarea mt-1"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="تجربه‌تان را بنویسید…"
        />
      </div>
      <button className="btn btn-primary" disabled={create.isPending}>
        ثبت نظر
      </button>
    </form>
  );
}
