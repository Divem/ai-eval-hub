import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { products, vendors, pricingPlans, pricePoints } from "@/lib/db/schema";

const connectionString = process.env.DATABASE_URL!;
const sql = postgres(connectionString, { prepare: false, max: 1, connect_timeout: 30, idle_timeout: 5 });
const db = drizzle(sql);

type PricingSeed = {
  vendorSlug: string;
  planSlug: string;
  planName: string;
  billingModel: "per_token" | "per_seat_subscription" | "coding_plan_quota";
  pricingJsonb: object;
  currency: string;
  sourceUrl: string;
};

const SEED: PricingSeed[] = [
  {
    vendorSlug: "anthropic",
    planSlug: "claude-sonnet-4.6",
    planName: "Claude Sonnet 4.6",
    billingModel: "per_token",
    currency: "USD",
    sourceUrl: "https://www.anthropic.com/pricing",
    pricingJsonb: {
      billing_model: "per_token",
      data: {
        models: [
          { model: "Claude Sonnet 4.6", input: 3.0, output: 15.0, cache_read: 0.3, unit: "USD/1M tokens" },
          { model: "Claude Opus 4.7", input: 5.0, output: 25.0, cache_read: 0.5, unit: "USD/1M tokens" },
        ],
      },
    },
  },
  {
    vendorSlug: "openai",
    planSlug: "gpt-5.5",
    planName: "GPT-5.5",
    billingModel: "per_token",
    currency: "USD",
    sourceUrl: "https://openai.com/api/pricing",
    pricingJsonb: {
      billing_model: "per_token",
      data: {
        models: [
          { model: "GPT-5.5", input: 5.0, output: 30.0, cache_read: 0.5, unit: "USD/1M tokens" },
          { model: "GPT-5.4-mini", input: 0.75, output: 4.5, cache_read: 0.075, unit: "USD/1M tokens" },
        ],
      },
    },
  },
  {
    vendorSlug: "zhipu",
    planSlug: "glm-5.1",
    planName: "GLM-5.1",
    billingModel: "per_token",
    currency: "USD",
    sourceUrl: "https://bigmodel.cn/pricing",
    pricingJsonb: {
      billing_model: "per_token",
      data: {
        models: [
          { model: "GLM-5.1", input: 0.83, output: 3.33, cache_read: 0.18, unit: "USD/1M tokens" },
          { model: "GLM-4-Plus", input: 0.69, output: 0.69, unit: "USD/1M tokens" },
          { model: "GLM-Z1-FlashX", input: 0.014, output: 0.014, unit: "USD/1M tokens" },
        ],
      },
    },
  },
  {
    vendorSlug: "moonshot",
    planSlug: "kimi-k2.5",
    planName: "kimi-k2.5",
    billingModel: "per_token",
    currency: "USD",
    sourceUrl: "https://platform.moonshot.cn/docs/pricing",
    pricingJsonb: {
      billing_model: "per_token",
      data: {
        models: [
          { model: "kimi-k2.5", input: 0.6, output: 3.0, cache_read: 0.1, unit: "USD/1M tokens" },
        ],
      },
    },
  },
  {
    vendorSlug: "minimax",
    planSlug: "minimax-m2.7",
    planName: "MiniMax-M2.7",
    billingModel: "per_token",
    currency: "USD",
    sourceUrl: "https://platform.minimaxi.com/document/pricing",
    pricingJsonb: {
      billing_model: "per_token",
      data: {
        models: [
          { model: "MiniMax-M2.7", input: 0.3, output: 1.2, cache_read: 0.06, unit: "USD/1M tokens" },
        ],
      },
    },
  },
  {
    vendorSlug: "deepseek",
    planSlug: "deepseek-v3.1",
    planName: "DeepSeek-V3.1",
    billingModel: "per_token",
    currency: "USD",
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    pricingJsonb: {
      billing_model: "per_token",
      data: {
        models: [
          { model: "DeepSeek-V3.1", input: 0.56, output: 1.68, cache_read: 0.07, unit: "USD/1M tokens" },
          { model: "DeepSeek-R1", input: 0.56, output: 1.68, cache_read: 0.07, unit: "USD/1M tokens" },
        ],
      },
    },
  },
  {
    vendorSlug: "alibaba-bailian",
    planSlug: "qwen3.6-max",
    planName: "Qwen3.6-Max",
    billingModel: "per_token",
    currency: "USD",
    sourceUrl: "https://help.aliyun.com/zh/model-studio/model-pricing",
    pricingJsonb: {
      billing_model: "per_token",
      data: {
        models: [
          { model: "Qwen3.6-Max", input: 1.25, output: 7.5, unit: "USD/1M tokens" },
          { model: "Qwen-Flash", input: 0.021, output: 0.21, unit: "USD/1M tokens" },
        ],
      },
    },
  },
  {
    vendorSlug: "tencent-cloud",
    planSlug: "hunyuan-think",
    planName: "HY 2.0 Think",
    billingModel: "per_token",
    currency: "USD",
    sourceUrl: "https://cloud.tencent.com/document/product/1729/97731",
    pricingJsonb: {
      billing_model: "per_token",
      data: {
        models: [
          { model: "HY 2.0 Think", input: 0.55, output: 2.21, unit: "USD/1M tokens" },
          { model: "Hunyuan-TurboS", input: 0.11, output: 0.28, unit: "USD/1M tokens" },
        ],
      },
    },
  },
  {
    vendorSlug: "volcengine",
    planSlug: "seed-2.0-pro",
    planName: "Seed-2.0-Pro",
    billingModel: "per_token",
    currency: "USD",
    sourceUrl: "https://www.volcengine.com/docs/82379/1544106",
    pricingJsonb: {
      billing_model: "per_token",
      data: {
        models: [
          { model: "Seed-2.0-Pro", input: 0.44, output: 2.22, cache_read: 0.089, unit: "USD/1M tokens" },
          { model: "Seed-2.0-Mini", input: 0.028, output: 0.28, cache_read: 0.006, unit: "USD/1M tokens" },
        ],
      },
    },
  },
  {
    vendorSlug: "trae",
    planSlug: "trae-pro",
    planName: "TRAE Pro",
    billingModel: "per_seat_subscription",
    currency: "USD",
    sourceUrl: "https://www.trae.ai/pricing",
    pricingJsonb: {
      billing_model: "per_seat_subscription",
      data: {
        monthly_per_seat: 10,
        yearly_per_seat: 96,
        currency: "USD",
        included_quota: "Basic Usage $20/mo + 10 parallel tasks",
      },
    },
  },
  {
    vendorSlug: "qoder",
    planSlug: "qodo-teams",
    planName: "Qodo Teams",
    billingModel: "per_seat_subscription",
    currency: "USD",
    sourceUrl: "https://www.qodo.ai/pricing",
    pricingJsonb: {
      billing_model: "per_seat_subscription",
      data: {
        monthly_per_seat: 30,
        currency: "USD",
        included_quota: "2,500 credits/user/mo",
      },
    },
  },
];

async function main() {
  const allVendors = await db.select().from(vendors);
  const allProducts = await db.select().from(products);

  const productByVendorSlug = new Map<string, (typeof allProducts)[0]>();
  for (const p of allProducts) {
    const v = allVendors.find((v) => v.id === p.vendorId);
    if (v) productByVendorSlug.set(v.slug, p);
  }

  let inserted = 0;
  const today = new Date().toISOString().slice(0, 10);

  for (const item of SEED) {
    const product = productByVendorSlug.get(item.vendorSlug);
    if (!product) {
      console.warn(`Skip: no product for vendor "${item.vendorSlug}"`);
      continue;
    }

    const [plan] = await db
      .insert(pricingPlans)
      .values({
        productId: product.id,
        slug: item.planSlug,
        name: item.planName,
        billingModel: item.billingModel,
        pricingJsonb: item.pricingJsonb as never,
        currency: item.currency,
        effectiveFrom: today,
        isCurrent: true,
        source: "manual",
        sourceUrl: item.sourceUrl,
        approvalStatus: "auto_approved",
      })
      .returning();

    await db.insert(pricePoints).values({
      pricingPlanId: plan.id,
      pricingJsonb: item.pricingJsonb as never,
      diffFromPrev: {},
    });

    inserted++;
    console.log(`Inserted ${item.vendorSlug} / ${item.planSlug}`);
  }

  console.log(`\nTotal: ${inserted} pricing plans inserted`);
  await sql.end();
}

main().catch(async (e) => {
  console.error(e);
  await sql.end().catch(() => {});
  process.exit(1);
});
