import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTermSheet } from "@/lib/store";
import { COMPANY_NAME, HOURS_PER_YEAR, TECHNOLOGIES, VALIDITY_DAYS, isTechnology } from "@/lib/pricing";
import { DateTime, PrintButton } from "./client";

export const metadata: Metadata = {
  title: `Confidential Term Sheet · ${COMPANY_NAME}`,
  robots: { index: false, follow: false },
};

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usdWhole = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const num = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

/** "secret@gmail.com" -> "s•••••@gmail.com", so a forwarded link doesn't expose the address. */
function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!user || !domain) return "•••";
  return `${user[0]}${"•".repeat(Math.min(Math.max(user.length - 1, 3), 6))}@${domain}`;
}

async function Sheet({ params }: { params: PageProps<"/sheet/[id]">["params"] }) {
  const { id } = await params;
  const sheet = await getTermSheet(id);
  if (!sheet) notFound();

  // Sheets created before capacity factors were added assumed 100% output.
  const capacityFactor = sheet.capacityFactor ?? 1;
  const technologyLabel = isTechnology(sheet.technology)
    ? TECHNOLOGIES[sheet.technology].label
    : "Not specified";
  const annualMWh = sheet.megawatts * HOURS_PER_YEAR * capacityFactor;
  const validUntil = new Date(
    new Date(sheet.createdAt).getTime() + VALIDITY_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();
  const contactEmail = process.env.CONTACT_EMAIL;

  const rows: [string, ReactNode][] = [
    ["Market", sheet.market],
    ["Technology", technologyLabel],
    ["Capacity", `${num.format(sheet.megawatts)} MW`],
    ["Capacity factor", `${Math.round(capacityFactor * 100)}%`],
    ["Estimated annual energy", `${num.format(Math.round(annualMWh))} MWh`],
    ["Rate per MWh", usd.format(sheet.ratePerMWh)],
    ["Estimated annual value", usdWhole.format(sheet.estimatedAnnualValue)],
    ["Prepared for", maskEmail(sheet.email)],
    ["Generated", <DateTime key="g" iso={sheet.createdAt} />],
    ["Valid until", <DateTime key="v" iso={validUntil} dateOnly />],
  ];

  return (
    <>
      <dl className="mt-6 divide-y divide-zinc-200 dark:divide-zinc-800">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
          >
            <dt className="shrink-0 text-sm text-zinc-500 dark:text-zinc-400">{label}</dt>
            <dd className="break-words text-base font-medium text-zinc-900 sm:text-right dark:text-zinc-100">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <section className="mt-6 rounded-lg bg-zinc-50 p-4 text-sm text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">How this estimate is calculated</h2>
        <p className="mt-1 font-mono text-xs leading-relaxed sm:text-sm">
          {num.format(sheet.megawatts)} MW × {HOURS_PER_YEAR.toLocaleString("en-US")} h ×{" "}
          {Math.round(capacityFactor * 100)}% × {usd.format(sheet.ratePerMWh)}/MWh ={" "}
          {usdWhole.format(sheet.estimatedAnnualValue)}
        </p>
        <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
          Capacity factor is the share of the year&apos;s hours the plant would run at full output.
          Actual output and prices will vary.
        </p>
      </section>

      <section className="mt-6 text-sm text-zinc-700 dark:text-zinc-300">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Next steps</h2>
        <p className="mt-1">
          {contactEmail ? (
            <>
              To discuss or proceed, contact {COMPANY_NAME} at{" "}
              <a href={`mailto:${contactEmail}?subject=Term sheet ${sheet.id}`} className="font-medium underline">
                {contactEmail}
              </a>{" "}
              and quote the reference below.
            </>
          ) : (
            <>To discuss or proceed, contact your {COMPANY_NAME} representative and quote the reference below.</>
          )}
        </p>
      </section>

      <p className="mt-6 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
        <strong className="font-semibold">Indicative and non-binding.</strong> This term sheet is
        provided for discussion only and is not an offer, commitment or contract. Figures are
        estimates based on the assumptions shown above. Terms are valid for {VALIDITY_DAYS} days
        from the date generated and are subject to final agreement in a definitive contract.
      </p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Reference: <span className="font-mono">{sheet.id}</span>
        </p>
        <PrintButton />
      </div>
    </>
  );
}

export default function Page({ params }: PageProps<"/sheet/[id]">) {
  return (
    <main className="flex flex-1 items-start justify-center bg-zinc-50 px-4 py-10 sm:py-16 print:bg-white print:p-0 dark:bg-black">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200 sm:p-8 print:max-w-none print:shadow-none print:ring-0 dark:bg-zinc-950 dark:ring-zinc-800">
        <div className="flex items-center justify-between gap-4">
          <p className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {COMPANY_NAME}
          </p>
          <span className="inline-block rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-red-700 dark:bg-red-950 dark:text-red-300">
            Confidential
          </span>
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Indicative Term Sheet
        </h1>
        <Suspense fallback={<p className="mt-6 text-sm text-zinc-500">Loading term sheet…</p>}>
          <Sheet params={params} />
        </Suspense>
      </div>
    </main>
  );
}
