"use client";

import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

// True only in the browser after hydration, so server and client HTML match.
function useIsClient() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/** Shows the time in UTC, plus the reader's local time once in the browser. */
export function DateTime({ iso, dateOnly = false }: { iso: string; dateOnly?: boolean }) {
  const isClient = useIsClient();
  const date = new Date(iso);
  const opts: Intl.DateTimeFormatOptions = dateOnly
    ? { dateStyle: "medium" }
    : { dateStyle: "medium", timeStyle: "short" };

  const utc = date.toLocaleString("en-US", { ...opts, timeZone: "UTC" }) + " UTC";
  if (!isClient || dateOnly) return <>{dateOnly ? date.toLocaleDateString("en-US", { ...opts, timeZone: "UTC" }) : utc}</>;

  // dateStyle/timeStyle can't be combined with timeZoneName (browsers throw),
  // so spell out the fields here.
  const local = date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
  return (
    <>
      {local}
      <span className="block text-xs font-normal text-zinc-500 dark:text-zinc-400">{utc}</span>
    </>
  );
}

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="h-10 rounded-lg border border-zinc-300 px-4 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 print:hidden dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
    >
      Print / Save as PDF
    </button>
  );
}
