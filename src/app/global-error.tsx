"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    const pathname =
      typeof window !== "undefined" ? window.location.pathname : "/";
    void fetch("/api/error-report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "client-boundary",
        message: error.message || "Unhandled client error",
        pathname,
        ...(error.digest ? { digest: error.digest } : {}),
      }),
    }).catch(() => undefined);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-[#faf8f5] px-4 py-16 text-[#16232b]">
        <main
          id="main-content"
          className="mx-auto max-w-lg rounded-3xl border border-stone-200 bg-white p-8 shadow-sm"
        >
          <p className="text-xs font-semibold tracking-wider text-[#135e50] uppercase">
            AAROH · Calm Recovery
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-[#090d12]">
            Something paused unexpectedly
          </h1>
          <p className="mt-3 text-sm text-[#253342]">
            Your private wellness data was not lost. You can retry this view or
            head back home.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-xl bg-[#135e50] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0f4c41] focus-visible:ring-2 focus-visible:ring-[#135e50] focus-visible:outline-none"
            >
              Try again
            </button>
            <Link
              href="/"
              className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-[#090d12] hover:bg-stone-50"
            >
              Return Home
            </Link>
            <Link
              href="/en/crisis"
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-semibold text-[#090d12] hover:bg-amber-100"
            >
              Crisis Support (Always Free)
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
