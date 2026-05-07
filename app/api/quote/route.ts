import { NextRequest, NextResponse } from "next/server";
import { runQuote } from "@/lib/quote/engine";
import { QuoteRequest } from "@/lib/quote/schemas";
import { db } from "@/lib/db/client";
import { quoteRequests } from "@/lib/db/schema";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = QuoteRequest.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 });
  }

  const t0 = Date.now();
  const results = await runQuote(parsed.data);
  const elapsed = Date.now() - t0;

  db.insert(quoteRequests).values({
    inputJsonb: parsed.data,
    resultJsonb: { count: results.length, top_3: results.slice(0, 3) },
    locale: req.headers.get("accept-language")?.startsWith("en") ? "en" : "zh-CN",
  }).catch((e) => console.error("log quote failed:", e));

  return NextResponse.json({ results, elapsed_ms: elapsed });
}
