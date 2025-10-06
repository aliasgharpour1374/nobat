"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import toast from "react-hot-toast";
import RejectAppointmentModal from "@/components/modals/RejectAppointmentModal";

type Appt = {
  id: number;
  date: string;
  status: "PENDING" | "CONFIRMED" | "CANCELED";
  client?: { id: number; name: string | null };
};

export default function ProviderAppointmentsPage() {
  const qc = useQueryClient();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const { data: appts, isLoading } = useQuery({
    queryKey: ["provider-appointments"],
    queryFn: async () => (await api.get("/appointments/provider/mine")).data, // لیست نوبت‌های provider
    staleTime: 5000,
  });

  const confirm = useMutation({
    mutationFn: async (id: number) =>
      (await api.post(`/appointments/${id}/confirm`)).data,
    onSuccess: () => {
      toast.success("نوبت تایید شد.");
      qc.invalidateQueries({ queryKey: ["provider-appointments"] });
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.error ?? "خطا در تایید نوبت"),
  });

  const openReject = (id: number) => {
    setSelectedId(id);
    setRejectOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <h1 className="text-lg font-bold">نوبت‌های من</h1>
      </div>

      <div className="card p-4 space-y-3">
        {isLoading ? (
          <div className="muted">در حال بارگذاری…</div>
        ) : !appts || appts.length === 0 ? (
          <div className="muted">نوبتی وجود ندارد.</div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {appts.map((a: Appt) => (
              <div key={a.id} className="card p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="badge">#{a.id}</span>
                  <span className="badge">{a.status}</span>
                </div>
                <div className="text-sm">
                  <div>تاریخ: {new Date(a.date).toLocaleString()}</div>
                  {a.client?.name ? (
                    <div className="muted">مراجع: {a.client.name}</div>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    className="btn btn-primary"
                    onClick={() => confirm.mutate(a.id)}
                    disabled={confirm.isPending}
                  >
                    تایید
                  </button>
                  <button
                    className="btn btn-danger"
                    onClick={() => openReject(a.id)}
                  >
                    رد
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal رد */}
      <RejectAppointmentModal
        open={rejectOpen}
        appointmentId={selectedId}
        onClose={() => setRejectOpen(false)}
        onSuccess={() =>
          qc.invalidateQueries({ queryKey: ["provider-appointments"] })
        }
      />
    </div>
  );
}
