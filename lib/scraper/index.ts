import { listActiveVendors } from "@/lib/db/queries/vendors";
import { runVendorPipeline } from "./pipeline";
import { adapters } from "./vendors";

export async function runDailyScrape() {
  const vendors = await listActiveVendors();
  const results: Array<{ vendor: string; ok: boolean; error?: string }> = [];

  // 顺序跑，每家间隔 5s（避免被限流）
  for (const v of vendors) {
    try {
      const adapter = adapters[v.slug];
      if (adapter && typeof adapter.runPipeline === "function") {
        await adapter.runPipeline(v);
      } else {
        await runVendorPipeline(v);
      }
      results.push({ vendor: v.slug, ok: true });
    } catch (e) {
      results.push({ vendor: v.slug, ok: false, error: String(e) });
    }
    await new Promise((r) => setTimeout(r, 5000));
  }
  return results;
}
