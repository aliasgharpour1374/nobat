"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import toast from "react-hot-toast";

type Props = {
  open: boolean;
  appointmentId?: number | null;
  onClose: () => void;
  onSuccess?: () => void; // refresh list
};

export default function RejectAppointmentModal({
  open,
  appointmentId,
  onClose,
  onSuccess,
}: Props) {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  if (!open) return null;

  const submit = async () => {
    if (!appointmentId) return;
    if (!reason.trim()) {
      toast.error("علت رد نوبت را بنویسید.");
      return;
    }
    try {
      setLoading(true);
      await api.post(`/appointments/${appointmentId}/reject`, { reason });
      toast.success("نوبت رد شد.");
      onClose();
      onSuccess?.();
    } catch (e: any) {
      toast.error(e?.response?.data?.error ?? "خطا در رد نوبت");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div
        className="absolute inset-0 bg-black/50"
        onClick={() => !loading && onClose()}
      />
      <div className="relative w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-4 sm:p-5">
        <h3 className="text-base font-bold">رد نوبت</h3>
        <p className="muted text-sm mt-1">
          علت رد نوبت را برای اطلاع‌رسانی به کاربر بنویسید.
        </p>
        <textarea
          className="input mt-3 h-28"
          placeholder="مثلاً: تداخل برنامه / عدم حضور در تاریخ موردنظر / ..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          disabled={loading}
        />
        <div className="mt-3 flex items-center justify-end gap-2">
          <button className="btn" disabled={loading} onClick={onClose}>
            انصراف
          </button>
          <button
            className="btn btn-danger"
            disabled={loading}
            onClick={submit}
            title="رد نوبت"
          >
            {loading ? "در حال ارسال…" : "رد نوبت"}
          </button>
        </div>
      </div>
    </div>
  );
}
