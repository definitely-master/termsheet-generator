// Pricing assumptions shared by the API and the term sheet page.
// Adjust these to your real numbers.

export const HOURS_PER_YEAR = 8760;
export const DEFAULT_RATE_PER_MWH = 50;
export const VALIDITY_DAYS = 30;

export const COMPANY_NAME = "Chima";

// Base rates in USD/MWh by market. Unknown markets use the default.
export const MARKET_RATES: Record<string, number> = {
  ERCOT: 45,
  PJM: 55,
  CAISO: 62,
  MISO: 48,
  NYISO: 60,
  "ISO-NE": 58,
  SPP: 42,
};

// Typical US capacity factors (share of the year's hours at full output).
export const TECHNOLOGIES = {
  solar: { label: "Solar", capacityFactor: 0.25 },
  wind: { label: "Wind", capacityFactor: 0.35 },
  gas: { label: "Natural gas", capacityFactor: 0.55 },
  hydro: { label: "Hydro", capacityFactor: 0.4 },
  nuclear: { label: "Nuclear", capacityFactor: 0.92 },
} as const;

export type Technology = keyof typeof TECHNOLOGIES;

export function isTechnology(v: unknown): v is Technology {
  return typeof v === "string" && Object.hasOwn(TECHNOLOGIES, v);
}

export function baseRate(market: string): number {
  return MARKET_RATES[market.trim().toUpperCase()] ?? DEFAULT_RATE_PER_MWH;
}
