import { NextRequest, NextResponse } from "next/server";
import { runDailyScrape } from "@/lib/scraper";

export const maxDuration = 300; // 5 分钟（Vercel Pro 必需）

export async function GET(req: NextRequest) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const t0 = Date.now();
  const results = await runDailyScrape();
  const elapsed = Date.now() - t0;
  const ok = results.filter((r) => r.ok).length;
  return NextResponse.json({
    elapsed_ms: elapsed,
    success: ok,
    failed: results.length - ok,
    details: results,
  });
}
