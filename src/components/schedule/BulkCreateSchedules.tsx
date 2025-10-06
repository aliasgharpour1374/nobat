"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import toast from "react-hot-toast";

export default function BulkCreateSchedules({
  providerId,
}: {
  providerId: number;
}) {
  const qc = useQueryClient();
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([]); // 0..6 => شنبه..جمعه (یا مطابق بک‌اند شما)
  const [dailyStart, setDailyStart] = useState("09:00");
  const [dailyEnd, setDailyEnd] = useState("12:00");
  const [slotDuration, setSlotDuration] = useState(30);
  const [note, setNote] = useState("");

  const toggleDow = (d: number) =>
    setDaysOfWeek((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );

  const createBulk = useMutation({
    mutationFn: async () =>
      (
        await api.post("/schedules/bulk", {
          providerId,
          fromDate,
          toDate,
          daysOfWeek,
          dailyStart,
          dailyEnd,
          slotDuration,
          note: note || undefined,
        })
      ).data,
    onSuccess: (res: any) => {
      toast.success(`ایجاد شد: ${res?.created ?? 0} اسلات`);
      qc.invalidateQueries({ queryKey: ["schedules", providerId] });
    },
    onError: (e: any) => {
      toast.error(e?.response?.data?.error || "خطا در ایجاد اسلات‌ها");
    },
  });

  return (
    <section className="card p-4 space-y-3">
      <h3 className="font-bold">افزودن دسته‌ای</h3>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <label className="label">بازه تاریخ</label>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              className="input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
            <input
              type="date"
              className="input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
        </div>

        <div className="col-span-2">
          <label className="label">روزهای هفته</label>
          <div className="flex flex-wrap gap-2">
            {[
              { d: 6, t: "جمعه" },
              { d: 5, t: "پنجشنبه" },
              { d: 4, t: "چهارشنبه" },
              { d: 3, t: "سه‌شنبه" },
              { d: 2, t: "دوشنبه" },
              { d: 1, t: "یکشنبه" },
              { d: 0, t: "شنبه" },
            ].map(({ d, t }) => (
              <button
                key={d}
                type="button"
                onClick={() => toggleDow(d)}
                className={`px-3 py-2 rounded-xl border ${
                  daysOfWeek.includes(d)
                    ? "bg-[var(--color-primary)] text-[var(--color-primary-fg)] border-transparent"
                    : "bg-transparent"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label">شروع روز</label>
          <input
            type="time"
            className="input"
            value={dailyStart}
            onChange={(e) => setDailyStart(e.target.value)}
          />
        </div>
        <div>
          <label className="label">پایان روز</label>
          <input
            type="time"
            className="input"
            value={dailyEnd}
            onChange={(e) => setDailyEnd(e.target.value)}
          />
        </div>

        <div>
          <label className="label">طول هر اسلات (دقیقه)</label>
          <input
            type="number"
            className="input"
            min={5}
            step={5}
            value={slotDuration}
            onChange={(e) => setSlotDuration(Number(e.target.value))}
          />
        </div>

        <div className="col-span-2">
          <label className="label">یادداشت (اختیاری)</label>
          <input
            className="input"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="مثلاً: شیفت صبح"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          className="btn btn-primary"
          disabled={createBulk.isPending}
          onClick={() => createBulk.mutate()}
        >
          ایجاد
        </button>
      </div>
    </section>
  );
}
