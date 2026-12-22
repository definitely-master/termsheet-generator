"use client";

import { useState, type FormEvent } from "react";
import { COMPANY_NAME, TECHNOLOGIES, type Technology } from "@/lib/pricing";

type Result = { url: string; emailSent: boolean };

const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base text-zinc-900 outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-300";

export default function Home() {
  const [market, setMarket] = useState("");
  const [megawatts, setMegawatts] = useState("");
  const [technology, setTechnology] = useState<Technology>("solar");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ market, technology, megawatts: Number(megawatts), email }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error ?? "Something went wrong");
      }
      setResult({ url: data.url, emailSent: Boolean(data.emailSent) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex flex-1 items-start justify-center bg-zinc-50 px-4 py-10 sm:items-center sm:py-16 dark:bg-black">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200 sm:p-8 dark:bg-zinc-950 dark:ring-zinc-800">
        <p className="text-sm font-semibold tracking-wide text-zinc-500 dark:text-zinc-400">{COMPANY_NAME}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Generate a term sheet
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          We&apos;ll email you a private link to your confidential term sheet.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Market</span>
            <input
              type="text"
              required
              maxLength={100}
              placeholder="e.g. ERCOT"
              value={market}
              onChange={(e) => setMarket(e.target.value)}
              className={inputClass}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Technology</span>
            <select
              value={technology}
              onChange={(e) => setTechnology(e.target.value as Technology)}
              className={inputClass}
            >
              {(Object.keys(TECHNOLOGIES) as Technology[]).map((key) => (
                <option key={key} value={key}>
                  {TECHNOLOGIES[key].label} ({Math.round(TECHNOLOGIES[key].capacityFactor * 100)}% capacity factor)
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Megawatts</span>
            <input
              type="number"
              required
              min="0.01"
              step="any"
              inputMode="decimal"
              placeholder="e.g. 100"
              value={megawatts}
              onChange={(e) => setMegawatts(e.target.value)}
              className={inputClass}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 h-12 w-full rounded-lg bg-zinc-900 font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            {loading ? "Generating…" : "Generate term sheet"}
          </button>
        </form>

        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            {error}
          </p>
        )}

        {result && (
          <div className="mt-6 rounded-lg bg-emerald-50 p-4 dark:bg-emerald-950">
            <p className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
              Your term sheet is ready{result.emailSent ? " and the link was emailed to you" : ""}.
            </p>
            <a
              href={result.url}
              className="mt-2 block break-all text-sm font-medium text-emerald-900 underline dark:text-emerald-100"
            >
              {result.url}
            </a>
          </div>
        )}
      </div>
    </main>
  );
}
