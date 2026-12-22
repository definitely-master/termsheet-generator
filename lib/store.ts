import { Redis } from "@upstash/redis";

export interface TermSheet {
  id: string;
  market: string;
  megawatts: number;
  email: string;
  createdAt: string; // ISO 8601
  ratePerMWh: number; // USD per MWh
  estimatedAnnualValue: number; // USD per year
  // Added later; sheets created before this change don't have them.
  technology?: string; // key of TECHNOLOGIES in lib/pricing.ts
  capacityFactor?: number; // 0–1
}

// In-memory fallback, used when no Redis is configured (e.g. local dev).
// Kept on globalThis so it survives hot reloads. Data is lost on restart
// and is not shared across server instances.
const globalForDb = globalThis as unknown as { termSheetDb?: Map<string, TermSheet> };

export const db: Map<string, TermSheet> =
  globalForDb.termSheetDb ?? (globalForDb.termSheetDb = new Map());

// Upstash credentials. The Vercel Marketplace integration sets the KV_* names.
const redisUrl = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

const redis = redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null;

if (!redis && process.env.NODE_ENV === "production") {
  console.warn(
    "UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN not set; term sheets are stored in memory only.",
  );
}

const key = (id: string) => `termsheet:${id}`;

export async function saveTermSheet(sheet: TermSheet): Promise<void> {
  if (redis) {
    await redis.set(key(sheet.id), sheet);
  } else {
    db.set(sheet.id, sheet);
  }
}

export async function getTermSheet(id: string): Promise<TermSheet | null> {
  if (redis) {
    // Upstash deserializes the stored JSON back into an object.
    return (await redis.get<TermSheet>(key(id))) ?? null;
  }
  return db.get(id) ?? null;
}
