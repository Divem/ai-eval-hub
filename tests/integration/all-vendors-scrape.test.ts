import { describe, it, expect, vi, beforeEach } from "vitest";
import { runDailyScrape } from "@/lib/scraper";

vi.mock("@/lib/scraper/pipeline", () => ({
  runVendorPipeline: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/db/queries/vendors", () => ({
  listActiveVendors: vi.fn().mockResolvedValue(
    [
      "anthropic",
      "openai",
      "deepseek",
      "kimi",
      "openrouter",
      "alibaba-bailian",
      "baidu-comate",
      "trae",
      "qoder",
      "tencent-cloud",
      "volcengine",
      "zhipu",
      "minimax",
      "infiniai",
      "siliconflow",
      "github-copilot",
    ].map((slug) => ({ id: slug, slug, name: slug, pricingUrl: `https://${slug}.test` })),
  ),
}));

beforeEach(() => vi.clearAllMocks());

describe("runDailyScrape", () => {
  it("全部 16 家 vendor 都被调用，至少 14 家成功", async () => {
    const results = await runDailyScrape();
    expect(results).toHaveLength(16);
    expect(results.filter((r) => r.ok).length).toBeGreaterThanOrEqual(14);
  }, 120_000);
});
