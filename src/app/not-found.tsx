import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-3">
      <div className="card p-6">
        <h1 className="text-lg font-bold">صفحه یافت نشد</h1>
        <p className="muted mt-2">ممکنه آدرس تغییر کرده باشه یا موجود نباشه.</p>
        <Link className="btn mt-3" href="/">
          بازگشت به خانه
        </Link>
      </div>
    </div>
  );
}
