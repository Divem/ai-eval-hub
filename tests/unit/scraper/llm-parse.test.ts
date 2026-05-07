import { describe, it, expect, vi, beforeEach } from "vitest";

describe("parsePricing routing", () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.ANTHROPIC_API_KEY = "x";
    process.env.ZHIPU_API_KEY = "x";
  });

  it("routes to zhipu when preferredModel = glm-air", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [
            {
              message: {
                content:
                  '{"billing_model":"per_token","currency":"CNY","data":{"models":[{"model":"x","input":1,"output":3,"unit":"CNY/1M tokens"}]}}',
              },
            },
          ],
          usage: { prompt_tokens: 10, completion_tokens: 5 },
        }),
    }) as unknown as typeof fetch;

    const { parsePricing } = await import("@/lib/scraper/llm-parse");
    const r = await parsePricing("text", "kimi", "glm-air");
    expect(r.model).toBe("glm-4-air");
    expect((r.jsonb as Record<string, unknown>).billing_model).toBe("per_token");
  });
});
