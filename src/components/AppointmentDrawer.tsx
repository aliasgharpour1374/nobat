// src/components/AppointmentDrawer.tsx
"use client";

export default function AppointmentDrawer({
  open,
  onClose,
  title,
  children,
  appt,
  onConfirm,
  onReject,
  busy = false,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children?: React.ReactNode;
  appt: any | null;
  onConfirm?: () => void;
  onReject?: () => void;
  busy?: boolean;
}) {
  const defaultTitle =
    title ??
    (appt
      ? `نوبت #${appt.id} ${appt.status ? `(${appt.status})` : ""}`
      : "جزئیات نوبت");

  return (
    <div
      className={`fixed inset-0 z-[90] ${open ? "" : "pointer-events-none"}`}
    >
      <div
        className={`absolute inset-0 bg-black/30 transition-opacity ${
          open ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
      />
      <div
        className={`absolute top-0 bottom-0 end-0 w-[min(420px,92vw)] border-s ps-4 pe-3 py-4 bg-[var(--color-surface)] transition-transform ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between">
          <h3 id="appt-modal-title" className="text-lg font-bold">
            {defaultTitle}
          </h3>
          <button className="btn" onClick={onClose}>
            ×
          </button>
        </div>
        {!appt ? (
          <div className="muted mt-3">نوبتی انتخاب نشده.</div>
        ) : (
          <div className="mt-3 space-y-2 text-sm">
            {children ? (
              children
            ) : appt ? (
              <>
                <div>
                  شناسه: <b>#{appt.id}</b>
                </div>
                <div>
                  بیمار: {appt?.client?.name ?? "—"}{" "}
                  <span className="ltr text-[var(--color-text-muted)]">
                    {appt?.client?.phone ?? ""}
                  </span>
                </div>
                <div>
                  زمان:{" "}
                  {appt?.schedule?.startTime
                    ? new Date(appt.schedule.startTime).toLocaleString()
                    : "—"}
                </div>
                <div>
                  وضعیت: <span className="badge">{appt.status}</span>
                </div>
              </>
            ) : null}
            {/* اگر لازم داری اینجا refund-quote، قیمت و ... */}
            <div className="flex gap-2 pt-2">
              {onConfirm && (
                <button
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={onConfirm}
                >
                  تأیید
                </button>
              )}
              {onReject && (
                <button className="btn" disabled={busy} onClick={onReject}>
                  لغو/رد
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
