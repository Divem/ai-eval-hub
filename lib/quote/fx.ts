import { db } from "@/lib/db/client";
import { fxRates } from "@/lib/db/schema";
import { desc } from "drizzle-orm";

export type FxRateMap = Record<string, number>;

export function convertCurrency(amount: number, from: string, to: string, rates: FxRateMap): number {
  if (from === to) return amount;
  const fromRate = rates[from];
  const toRate = rates[to];
  if (!fromRate || !toRate) return NaN;
  return Math.round((amount / fromRate) * toRate * 10000) / 10000;
}

export async function getLatestFxRates(): Promise<{ rates: FxRateMap; date: string } | null> {
  const rows = await db.select().from(fxRates).orderBy(desc(fxRates.capturedAt)).limit(1);
  if (!rows[0]) return null;
  return { rates: rows[0].rates as FxRateMap, date: rows[0].capturedAt };
}

export async function fetchFxRatesFromApi(): Promise<FxRateMap> {
  const apiKey = process.env.EXCHANGE_RATE_API_KEY;
  const url = `https://v6.exchangerate-api.com/v6/${apiKey}/latest/USD`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fx api failed: ${res.status}`);
  const json = await res.json();
  return json.conversion_rates as FxRateMap;
}
