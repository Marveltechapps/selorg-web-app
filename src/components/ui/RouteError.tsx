"use client";

import Link from "next/link";

export function RouteError({
  title,
  message,
  reset,
}: {
  title: string;
  message: string;
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[480px] flex-col items-center px-4 py-16 text-center">
      <h1 className="text-xl font-extrabold text-ink">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">{message}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex h-11 items-center rounded-xl bg-accent px-5 text-sm font-extrabold text-white"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-xl border border-line px-5 text-sm font-extrabold text-ink"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
