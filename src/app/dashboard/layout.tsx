import RequireRole from "@/components/RequireRole";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RequireRole allow={["ADMIN", "PROVIDER"]}>
      <div className="max-w-6xl mx-auto px-4 py-6">{children}</div>
    </RequireRole>
  );
}
