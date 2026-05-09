import type { BillingModel } from "@/lib/quote/pricing-jsonb";

export const INITIAL_FX_RATE = {
  date: "2026-05-08",
  rates: { USD: 1, CNY: 7.2 },
} as const;

export const VENDOR_SEED = [
  { slug: "moonshot", nameZh: "月之暗面 Kimi", nameEn: "Moonshot Kimi", category: "domestic_model", countryCode: "CN", pricingUrl: "https://platform.moonshot.cn/docs/pricing", parser: "glm-air" },
  { slug: "zhipu", nameZh: "智谱 GLM", nameEn: "Zhipu GLM", category: "domestic_model", countryCode: "CN", pricingUrl: "https://bigmodel.cn/pricing", parser: "glm-air" },
  { slug: "minimax", nameZh: "MiniMax", nameEn: "MiniMax", category: "domestic_model", countryCode: "CN", pricingUrl: "https://platform.minimaxi.com/document/Price", parser: "glm-air" },
  { slug: "deepseek", nameZh: "DeepSeek", nameEn: "DeepSeek", category: "domestic_model", countryCode: "CN", pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing", parser: "glm-air" },
  { slug: "qoder", nameZh: "Qoder", nameEn: "Qoder", category: "integrated_tool", countryCode: "CN", pricingUrl: "https://docs.qoder.com/account/pricing", parser: "glm-air" },
  { slug: "trae", nameZh: "Trae（字节）", nameEn: "Trae (ByteDance)", category: "integrated_tool", countryCode: "CN", pricingUrl: "https://www.trae.ai/pricing", parser: "glm-air" },
  { slug: "baidu-comate", nameZh: "百度 Comate", nameEn: "Baidu Comate", category: "integrated_tool", countryCode: "CN", pricingUrl: "https://comate.baidu.com/pricing", parser: "glm-air" },
  { slug: "alibaba-bailian", nameZh: "阿里云百炼", nameEn: "Alibaba Bailian", category: "cloud_coding_plan", countryCode: "CN", pricingUrl: "https://help.aliyun.com/zh/model-studio/model-pricing", parser: "glm-air" },
  { slug: "tencent-cloud", nameZh: "腾讯云", nameEn: "Tencent Cloud", category: "cloud_coding_plan", countryCode: "CN", pricingUrl: "https://cloud.tencent.com/document/product/1729/97731", parser: "glm-air" },
  { slug: "volcengine", nameZh: "火山方舟", nameEn: "Volcengine Ark", category: "cloud_coding_plan", countryCode: "CN", pricingUrl: "https://www.volcengine.com/docs/82379/1544106", parser: "glm-air" },
  { slug: "openrouter", nameZh: "OpenRouter", nameEn: "OpenRouter", category: "aggregator", countryCode: "US", pricingUrl: "https://openrouter.ai/models", parser: "haiku-4-5" },
  { slug: "infiniai", nameZh: "无问芯穹 Infiniai", nameEn: "Infiniai", category: "aggregator", countryCode: "CN", pricingUrl: "https://cloud.infini-ai.com/pricing", parser: "glm-air" },
  { slug: "siliconflow", nameZh: "硅基流动", nameEn: "SiliconFlow", category: "aggregator", countryCode: "CN", pricingUrl: "https://siliconflow.cn/pricing", parser: "glm-air" },
  { slug: "openai", nameZh: "OpenAI", nameEn: "OpenAI", category: "overseas_model", countryCode: "US", pricingUrl: "https://openai.com/api/pricing/", parser: "haiku-4-5" },
  { slug: "anthropic", nameZh: "Anthropic", nameEn: "Anthropic", category: "overseas_model", countryCode: "US", pricingUrl: "https://www.anthropic.com/pricing", parser: "haiku-4-5" },
  { slug: "github-copilot", nameZh: "GitHub Copilot", nameEn: "GitHub Copilot", category: "overseas_model", countryCode: "US", pricingUrl: "https://github.com/features/copilot/plans", parser: "haiku-4-5" },
] as const;

type ProductType = "model_api" | "saas_subscription" | "coding_plan" | "hybrid" | "aggregator";

function productTypeFor(category: string): ProductType {
  if (category === "integrated_tool") return "saas_subscription";
  if (category === "cloud_coding_plan") return "coding_plan";
  if (category === "aggregator") return "aggregator";
  return "model_api";
}

export const PRODUCT_SEED = VENDOR_SEED.map((vendor) => ({
  vendorSlug: vendor.slug,
  slug: "default",
  name: vendor.category === "integrated_tool" ? `${vendor.nameEn} Coding` : `${vendor.nameEn} API`,
  type: productTypeFor(vendor.category),
  description: `Default quote product for ${vendor.nameEn}`,
}));

type PlanSeed = {
  vendorSlug: string;
  productSlug: string;
  slug: string;
  name: string;
  billingModel: BillingModel;
  currency: "USD" | "CNY";
  category: string;
  effectiveFrom: string;
  pricingJsonb: {
    billing_model: BillingModel;
    currency: "USD" | "CNY";
    data: Record<string, unknown>;
  };
};

function perToken(
  vendorSlug: string,
  slug: string,
  name: string,
  model: string,
  input: number,
  output: number,
  currency: "USD" | "CNY",
  effectiveFrom: string,
  cacheRead?: number,
): PlanSeed {
  return {
    vendorSlug,
    productSlug: "default",
    slug,
    name,
    billingModel: "per_token",
    currency,
    category: "Token 计费",
    effectiveFrom,
    pricingJsonb: {
      billing_model: "per_token",
      currency,
      data: { models: [{ model, input, output, cache_read: cacheRead ?? Math.max(input * 0.1, 0.01), unit: `${currency}/1M tokens` }] },
    },
  };
}

function perSeat(vendorSlug: string, slug: string, name: string, monthly: number, currency: "USD" | "CNY", effectiveFrom: string): PlanSeed {
  return {
    vendorSlug,
    productSlug: "default",
    slug,
    name,
    billingModel: "per_seat_subscription",
    currency,
    category: "订阅制",
    effectiveFrom,
    pricingJsonb: {
      billing_model: "per_seat_subscription",
      currency,
      data: { monthly_per_seat: monthly, currency, included_quota: "fair_use" },
    },
  };
}

export const PRICING_PLAN_SEED: PlanSeed[] = [
  perToken("zhipu", "glm-5-1", "GLM-5.1", "GLM-5.1", 5.98, 23.98, "CNY", "2026-05-01", 1.3),
  perToken("zhipu", "glm-4-air", "GLM-4 Air", "GLM-4 Air", 1, 1, "CNY", "2026-04-08"),
  perToken("siliconflow", "qwen-2-5-coder-32b", "Qwen 2.5 Coder · SiliconFlow", "qwen-2.5-coder-32b", 0.7, 0.7, "CNY", "2026-04-01"),
  perToken("siliconflow", "deepseek-v3", "DeepSeek V3 · SiliconFlow", "deepseek-v3", 2, 2, "CNY", "2026-04-01"),
  perToken("deepseek", "deepseek-v4-pro", "DeepSeek V4-Pro", "DeepSeek-V4-Pro", 12.53, 25.06, "CNY", "2026-05-01", 0.1),
  perToken("openai", "gpt-5-5", "GPT-5.5 · API", "GPT-5.5", 5, 30, "USD", "2026-04-01"),
  perToken("openai", "gpt-5-5-pro", "GPT-5.5-pro · API", "GPT-5.5-pro", 30, 180, "USD", "2026-05-01", 30),
  perToken("openai", "gpt-5-4-mini", "GPT-5.4-mini · API", "GPT-5.4-mini", 0.75, 4.5, "USD", "2026-05-01", 0.075),
  perToken("openai", "gpt-5-4-nano", "GPT-5.4-nano · API", "GPT-5.4-nano", 0.2, 1.25, "USD", "2026-05-01", 0.02),
  perToken("anthropic", "claude-sonnet-4-6", "Claude Sonnet 4.6 · API", "Claude Sonnet 4.6", 3, 15, "USD", "2026-02-01"),
  perToken("anthropic", "claude-opus-4-7", "Claude Opus 4.7 · API", "Claude Opus 4.7", 5, 25, "USD", "2026-04-01"),
  perSeat("anthropic", "claude-code-team", "Claude Code · Team", 30, "USD", "2026-04-15"),
  perSeat("github-copilot", "copilot-business", "Copilot Business", 19, "USD", "2026-02-10"),
  perSeat("github-copilot", "copilot-enterprise", "Copilot Enterprise", 39, "USD", "2026-02-10"),
  perToken("moonshot", "kimi-dev", "Kimi Dev（轻量）", "kimi-dev", 4, 16, "CNY", "2026-04-01"),
  perToken("moonshot", "kimi-k2-6", "kimi-k2.6", "kimi-k2.6", 5.4, 25.2, "CNY", "2026-05-01"),
  perToken("minimax", "minimax-m2-7", "MiniMax-M2.7", "MiniMax-M2.7", 2.16, 8.64, "CNY", "2026-05-01", 0.43),
  perToken("openrouter", "openrouter-coder", "OpenRouter Coder Mix", "openrouter-coder-mix", 2, 8, "USD", "2026-04-20"),
  perToken("infiniai", "infiniai-deepseek-v3", "DeepSeek V3 · Infiniai", "deepseek-v3", 2.2, 8.8, "CNY", "2026-04-05"),
  perSeat("qoder", "qoder-pro", "Qoder Pro", 20, "USD", "2026-05-01"),
  perSeat("trae", "trae-pro", "Trae Pro", 10, "USD", "2026-05-01"),
  perSeat("baidu-comate", "comate-team", "Comate Team", 69, "CNY", "2026-04-18"),
  perToken("alibaba-bailian", "qwen3-6-max", "Qwen3.6-Max · 百炼", "Qwen3.6-Max", 9, 54, "CNY", "2026-05-01"),
  perToken("alibaba-bailian", "qwen3-max", "Qwen3-Max · 百炼", "Qwen3-Max", 2.52, 10.01, "CNY", "2026-05-01"),
  perToken("alibaba-bailian", "qwen-flash", "Qwen-Flash · 百炼", "Qwen-Flash", 0.15, 1.51, "CNY", "2026-05-01"),
  perToken("alibaba-bailian", "qwen3-coder-next", "Qwen3-Coder-Next · 百炼", "Qwen3-Coder-Next", 1.01, 4.03, "CNY", "2026-05-01"),
  perToken("tencent-cloud", "hy-2-think", "HY 2.0 Think · 腾讯云", "HY 2.0 Think", 3.96, 15.91, "CNY", "2026-05-01"),
  perToken("tencent-cloud", "hunyuan-turbos", "Hunyuan-TurboS · 腾讯云", "Hunyuan-TurboS", 0.79, 2.02, "CNY", "2026-05-01"),
  perToken("tencent-cloud", "hunyuan-lite", "Hunyuan-lite · 腾讯云", "Hunyuan-lite", 0, 0, "CNY", "2026-05-01", 0),
  perToken("volcengine", "seed-2-pro", "Seed-2.0-Pro · 火山方舟", "Seed-2.0-Pro", 3.17, 15.98, "CNY", "2026-05-01", 0.64),
  perToken("volcengine", "seed-2-mini", "Seed-2.0-Mini · 火山方舟", "Seed-2.0-Mini", 0.2, 2.02, "CNY", "2026-05-01", 0.04),
  perToken("volcengine", "seed-2-code", "Seed-2.0-Code · 火山方舟", "Seed-2.0-Code", 3.17, 15.98, "CNY", "2026-05-01", 0.64),
  perToken("siliconflow", "glm-4-air-siliconflow", "GLM-4 Air · SiliconFlow", "glm-4-air", 1.2, 1.2, "CNY", "2026-04-01"),
];
