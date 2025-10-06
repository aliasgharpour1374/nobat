"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="card p-6 space-y-2">
        <h1 className="text-lg font-bold">یه مشکلی پیش اومد</h1>
        <p className="muted">{error?.message ?? "خطای نامشخص"}</p>
        <button className="btn mt-2" onClick={() => reset()}>
          تلاش دوباره
        </button>
      </div>
    </div>
  );
}
