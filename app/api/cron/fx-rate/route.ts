import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { fxRates } from "@/lib/db/schema";
import { fetchFxRatesFromApi } from "@/lib/quote/fx";

export async function GET(req: NextRequest) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const rates = await fetchFxRatesFromApi();
    const today = new Date().toISOString().slice(0, 10);
    await db.insert(fxRates).values({ capturedAt: today, rates }).onConflictDoNothing();
    return NextResponse.json({ ok: true, date: today, currencies: Object.keys(rates).length });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
