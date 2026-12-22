import type { NextRequest } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { Resend } from "resend";
import { saveTermSheet, type TermSheet } from "@/lib/store";

const HOURS_PER_YEAR = 8760;
const DEFAULT_RATE_PER_MWH = 50;

// Base rates in USD/MWh by market. Unknown markets use the default.
const MARKET_RATES: Record<string, number> = {
  ERCOT: 45,
  PJM: 55,
  CAISO: 62,
  MISO: 48,
  NYISO: 60,
  "ISO-NE": 58,
  SPP: 42,
};

function baseRate(market: string): number {
  return MARKET_RATES[market.trim().toUpperCase()] ?? DEFAULT_RATE_PER_MWH;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ success: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const { market, megawatts, email } = (body ?? {}) as Record<string, unknown>;
  const mw = typeof megawatts === "string" ? Number(megawatts) : megawatts;

  if (typeof market !== "string" || !market.trim() || market.length > 100) {
    return Response.json({ success: false, error: "Market is required" }, { status: 400 });
  }
  if (typeof mw !== "number" || !Number.isFinite(mw) || mw <= 0 || mw > 100_000) {
    return Response.json(
      { success: false, error: "Megawatts must be a positive number" },
      { status: 400 },
    );
  }
  if (typeof email !== "string" || !EMAIL_RE.test(email) || email.length > 254) {
    return Response.json({ success: false, error: "A valid email is required" }, { status: 400 });
  }

  const id = uuidv4();
  const ratePerMWh = baseRate(market);
  const estimatedAnnualValue = Math.round(mw * HOURS_PER_YEAR * ratePerMWh * 100) / 100;

  const sheet: TermSheet = {
    id,
    market: market.trim(),
    megawatts: mw,
    email: email.trim(),
    createdAt: new Date().toISOString(),
    ratePerMWh,
    estimatedAnnualValue,
  };
  try {
    await saveTermSheet(sheet);
  } catch (err) {
    console.error("Failed to save term sheet:", err);
    return Response.json(
      { success: false, error: "Could not save the term sheet. Please try again." },
      { status: 500 },
    );
  }

  // Prefer a configured base URL: the request's Host header can be spoofed,
  // which would let a caller put a link to their own site in our email.
  const origin = (process.env.APP_URL ?? request.nextUrl.origin).replace(/\/$/, "");
  const privateUrl = `${origin}/sheet/${id}`;

  let emailSent = false;
  if (process.env.RESEND_API_KEY) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: process.env.RESEND_FROM ?? "Term Sheets <onboarding@resend.dev>",
      to: sheet.email,
      subject: `Your confidential term sheet: ${sheet.market}`,
      html: `<p>Your term sheet for <strong>${escapeHtml(sheet.market)}</strong> (${sheet.megawatts} MW) is ready.</p>
<p><a href="${escapeHtml(privateUrl)}">View your confidential term sheet</a></p>
<p>This link is private. Do not forward it.</p>`,
      text: `Your term sheet for ${sheet.market} (${sheet.megawatts} MW) is ready.\n\nView it here: ${privateUrl}\n\nThis link is private. Do not forward it.`,
    });
    if (error) {
      console.error("Resend failed to send term sheet email:", error);
    } else {
      emailSent = true;
    }
  } else {
    console.warn("RESEND_API_KEY is not set; skipping term sheet email.");
  }

  return Response.json({ success: true, url: privateUrl, emailSent });
}
