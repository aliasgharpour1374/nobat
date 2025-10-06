"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import toast from "react-hot-toast";

export default function BulkDeleteSchedules({
  providerId,
}: {
  providerId: number;
}) {
  const qc = useQueryClient();
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const bulkDel = useMutation({
    mutationFn: async () =>
      (
        await api.post("/schedules/bulk-delete", {
          providerId,
          fromDate,
          toDate,
        })
      ).data,
    onSuccess: (res: any) => {
      toast.success(`حذف شد: ${res?.deleted ?? 0} اسلات`);
      qc.invalidateQueries({ queryKey: ["schedules", providerId] });
    },
    onError: (e: any) => {
      toast.error(e?.response?.data?.error || "حذف دسته‌ای ناموفق بود");
    },
  });

  return (
    <section className="card p-4 space-y-3">
      <h3 className="font-bold">حذف دسته‌ای</h3>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label">از تاریخ</label>
          <input
            type="date"
            className="input"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </div>
        <div>
          <label className="label">تا تاریخ</label>
          <input
            type="date"
            className="input"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>
      </div>
      <div className="flex justify-end">
        <button
          className="btn"
          disabled={bulkDel.isPending}
          onClick={() => bulkDel.mutate()}
        >
          حذف
        </button>
      </div>
      <p className="muted text-xs">
        فقط اسلات‌هایی حذف می‌شوند که نوبت فعال (لغو نشده) نداشته باشند.
      </p>
    </section>
  );
}
