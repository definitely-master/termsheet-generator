import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTermSheet } from "@/lib/store";

export const metadata: Metadata = {
  title: "Confidential Term Sheet",
  robots: { index: false, follow: false },
};

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usdWhole = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

async function Sheet({ params }: { params: PageProps<"/sheet/[id]">["params"] }) {
  const { id } = await params;
  const sheet = await getTermSheet(id);
  if (!sheet) notFound();

  const rows: [string, string][] = [
    ["Market", sheet.market],
    ["Capacity", `${sheet.megawatts.toLocaleString("en-US")} MW`],
    ["Rate per MWh", usd.format(sheet.ratePerMWh)],
    ["Estimated annual value", usdWhole.format(sheet.estimatedAnnualValue)],
    ["Recipient", sheet.email],
    [
      "Generated",
      new Date(sheet.createdAt).toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "UTC",
      }) + " UTC",
    ],
  ];

  return (
    <>
      <dl className="mt-6 divide-y divide-zinc-200 dark:divide-zinc-800">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
            <dt className="text-sm text-zinc-500 dark:text-zinc-400">{label}</dt>
            <dd className="break-all text-base font-medium text-zinc-900 sm:text-right dark:text-zinc-100">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-xs text-zinc-500 dark:text-zinc-500">
        Reference: <span className="font-mono">{sheet.id}</span>
      </p>
    </>
  );
}

export default function Page({ params }: PageProps<"/sheet/[id]">) {
  return (
    <main className="flex flex-1 items-start justify-center bg-zinc-50 px-4 py-10 sm:py-16 dark:bg-black">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200 sm:p-8 dark:bg-zinc-950 dark:ring-zinc-800">
        <span className="inline-block rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-red-700 dark:bg-red-950 dark:text-red-300">
          Confidential
        </span>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Term Sheet
        </h1>
        <Suspense fallback={<p className="mt-6 text-sm text-zinc-500">Loading term sheet…</p>}>
          <Sheet params={params} />
        </Suspense>
      </div>
    </main>
  );
}
