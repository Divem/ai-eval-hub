import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { db } from "@/lib/db/client";
import { vendors } from "@/lib/db/schema";

const SEED = [
  // 国内模型厂商
  { slug: "moonshot", name_zh: "月之暗面 Kimi", name_en: "Moonshot Kimi", category: "domestic_model" as const, country: "CN",
    pricing_url: "https://platform.moonshot.cn/docs/pricing", parser: "glm-air" },
  { slug: "zhipu", name_zh: "智谱 GLM", name_en: "Zhipu GLM", category: "domestic_model" as const, country: "CN",
    pricing_url: "https://open.bigmodel.cn/pricing", parser: "glm-air" },
  { slug: "minimax", name_zh: "MiniMax", name_en: "MiniMax", category: "domestic_model" as const, country: "CN",
    pricing_url: "https://platform.minimaxi.com/document/pricing", parser: "glm-air" },
  { slug: "deepseek", name_zh: "DeepSeek", name_en: "DeepSeek", category: "domestic_model" as const, country: "CN",
    pricing_url: "https://api-docs.deepseek.com/zh-cn/quick_start/pricing", parser: "glm-air" },

  // 一体化工具+模型
  { slug: "qoder", name_zh: "Qoder", name_en: "Qoder", category: "integrated_tool" as const, country: "CN",
    pricing_url: "https://qoder.com/pricing", parser: "glm-air" },
  { slug: "trae", name_zh: "Trae（字节）", name_en: "Trae (ByteDance)", category: "integrated_tool" as const, country: "CN",
    pricing_url: "https://www.trae.ai/pricing", parser: "glm-air" },
  { slug: "baidu-comate", name_zh: "百度 Comate", name_en: "Baidu Comate", category: "integrated_tool" as const, country: "CN",
    pricing_url: "https://comate.baidu.com/pricing", parser: "glm-air" },

  // 云厂商 Coding Plan
  { slug: "alibaba-bailian", name_zh: "阿里云百炼", name_en: "Alibaba Bailian", category: "cloud_coding_plan" as const, country: "CN",
    pricing_url: "https://help.aliyun.com/zh/dashscope/product-pricing", parser: "glm-air" },
  { slug: "tencent-cloud", name_zh: "腾讯云", name_en: "Tencent Cloud", category: "cloud_coding_plan" as const, country: "CN",
    pricing_url: "https://cloud.tencent.com/document/product/1729", parser: "glm-air" },
  { slug: "volcengine", name_zh: "火山方舟", name_en: "Volcengine Ark", category: "cloud_coding_plan" as const, country: "CN",
    pricing_url: "https://www.volcengine.com/docs/82379/1099320", parser: "glm-air" },

  // 模型中转/聚合
  { slug: "openrouter", name_zh: "OpenRouter", name_en: "OpenRouter", category: "aggregator" as const, country: "US",
    pricing_url: "https://openrouter.ai/models", parser: "haiku-4-5" },
  { slug: "infiniai", name_zh: "无问芯穹 Infiniai", name_en: "Infiniai", category: "aggregator" as const, country: "CN",
    pricing_url: "https://cloud.infini-ai.com/pricing", parser: "glm-air" },
  { slug: "siliconflow", name_zh: "硅基流动", name_en: "SiliconFlow", category: "aggregator" as const, country: "CN",
    pricing_url: "https://siliconflow.cn/pricing", parser: "glm-air" },

  // 海外厂商
  { slug: "openai", name_zh: "OpenAI", name_en: "OpenAI", category: "overseas_model" as const, country: "US",
    pricing_url: "https://openai.com/pricing", parser: "haiku-4-5" },
  { slug: "anthropic", name_zh: "Anthropic", name_en: "Anthropic", category: "overseas_model" as const, country: "US",
    pricing_url: "https://www.anthropic.com/pricing", parser: "haiku-4-5" },
  { slug: "github-copilot", name_zh: "GitHub Copilot", name_en: "GitHub Copilot", category: "overseas_model" as const, country: "US",
    pricing_url: "https://github.com/features/copilot/plans", parser: "haiku-4-5" },
];

async function main() {
  for (const v of SEED) {
    await db.insert(vendors).values({
      slug: v.slug, nameZh: v.name_zh, nameEn: v.name_en, category: v.category,
      countryCode: v.country, pricingUrl: v.pricing_url, preferredParserModel: v.parser, isActive: true,
    }).onConflictDoNothing();
  }
  console.log(`✅ Seeded ${SEED.length} vendors`);
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
