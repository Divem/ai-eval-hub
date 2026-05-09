import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { and, desc, eq } from "drizzle-orm";
import { INITIAL_FX_RATE, PRICING_PLAN_SEED, PRODUCT_SEED, VENDOR_SEED } from "@/lib/catalog/seed-data";
import type { db as DbT } from "@/lib/db/client";
import type { fxRates as FxRatesT, pricePoints as PricePointsT, pricingPlans as PricingPlansT, products as ProductsT, vendors as VendorsT } from "@/lib/db/schema";

let db: typeof DbT;
let vendors: typeof VendorsT;
let products: typeof ProductsT;
let pricingPlans: typeof PricingPlansT;
let pricePoints: typeof PricePointsT;
let fxRates: typeof FxRatesT;

async function getVendorId(slug: string) {
  const [row] = await db.select().from(vendors).where(eq(vendors.slug, slug)).limit(1);
  if (!row) throw new Error(`vendor missing after seed: ${slug}`);
  return row.id;
}

async function getProductId(vendorId: string, slug: string) {
  const [row] = await db.select().from(products)
    .where(and(eq(products.vendorId, vendorId), eq(products.slug, slug)))
    .limit(1);
  if (!row) throw new Error(`product missing after seed: ${vendorId}:${slug}`);
  return row.id;
}

async function main() {
  const dbModule = await import("@/lib/db/client");
  const schema = await import("@/lib/db/schema");
  db = dbModule.db;
  vendors = schema.vendors;
  products = schema.products;
  pricingPlans = schema.pricingPlans;
  pricePoints = schema.pricePoints;
  fxRates = schema.fxRates;

  for (const vendor of VENDOR_SEED) {
    await db.insert(vendors).values({
      slug: vendor.slug,
      nameZh: vendor.nameZh,
      nameEn: vendor.nameEn,
      category: vendor.category,
      countryCode: vendor.countryCode,
      pricingUrl: vendor.pricingUrl,
      preferredParserModel: vendor.parser,
      isActive: true,
    }).onConflictDoUpdate({
      target: vendors.slug,
      set: {
        nameZh: vendor.nameZh,
        nameEn: vendor.nameEn,
        category: vendor.category,
        countryCode: vendor.countryCode,
        pricingUrl: vendor.pricingUrl,
        preferredParserModel: vendor.parser,
        isActive: true,
        updatedAt: new Date(),
      },
    });
  }

  for (const product of PRODUCT_SEED) {
    const vendorId = await getVendorId(product.vendorSlug);
    await db.insert(products).values({
      vendorId,
      slug: product.slug,
      name: product.name,
      type: product.type,
      description: product.description,
      productUrl: VENDOR_SEED.find((v) => v.slug === product.vendorSlug)?.pricingUrl,
    }).onConflictDoUpdate({
      target: [products.vendorId, products.slug],
      set: {
        name: product.name,
        type: product.type,
        description: product.description,
        productUrl: VENDOR_SEED.find((v) => v.slug === product.vendorSlug)?.pricingUrl,
        updatedAt: new Date(),
      },
    });
  }

  await db.update(pricingPlans)
    .set({ isCurrent: false, effectiveTo: INITIAL_FX_RATE.date, updatedAt: new Date() })
    .where(eq(pricingPlans.notes, "seeded initial v1 catalog"));

  for (const seed of PRICING_PLAN_SEED) {
    const vendorId = await getVendorId(seed.vendorSlug);
    const productId = await getProductId(vendorId, seed.productSlug);
    await db.insert(pricingPlans).values({
      productId,
      slug: seed.slug,
      name: seed.name,
      billingModel: seed.billingModel,
      pricingJsonb: seed.pricingJsonb,
      currency: seed.currency,
      effectiveFrom: seed.effectiveFrom,
      isCurrent: true,
      source: "manual",
      sourceUrl: VENDOR_SEED.find((v) => v.slug === seed.vendorSlug)?.pricingUrl,
      approvalStatus: "auto_approved",
      notes: "seeded initial v1 catalog",
    }).onConflictDoUpdate({
      target: [pricingPlans.productId, pricingPlans.slug, pricingPlans.effectiveFrom],
      set: {
        name: seed.name,
        billingModel: seed.billingModel,
        pricingJsonb: seed.pricingJsonb,
        currency: seed.currency,
        effectiveTo: null,
        isCurrent: true,
        source: "manual",
        sourceUrl: VENDOR_SEED.find((v) => v.slug === seed.vendorSlug)?.pricingUrl,
        approvalStatus: "auto_approved",
        notes: "seeded initial v1 catalog",
        updatedAt: new Date(),
      },
    });

    const [plan] = await db.select().from(pricingPlans)
      .where(and(
        eq(pricingPlans.productId, productId),
        eq(pricingPlans.slug, seed.slug),
        eq(pricingPlans.effectiveFrom, seed.effectiveFrom),
      ))
      .limit(1);
    if (plan) {
      const [existingPoint] = await db.select().from(pricePoints)
        .where(eq(pricePoints.pricingPlanId, plan.id))
        .orderBy(desc(pricePoints.capturedAt))
        .limit(1);
      if (!existingPoint || JSON.stringify(existingPoint.pricingJsonb) !== JSON.stringify(seed.pricingJsonb)) {
        await db.insert(pricePoints).values({
          pricingPlanId: plan.id,
          pricingJsonb: seed.pricingJsonb,
          diffFromPrev: existingPoint
            ? { added: [], removed: [], changes: ["seed-pricing-refresh"] }
            : { added: ["initial"], removed: [], changes: [] },
        });
      }
    }
  }

  await db.insert(fxRates).values({
    capturedAt: INITIAL_FX_RATE.date,
    rates: INITIAL_FX_RATE.rates,
  }).onConflictDoUpdate({
    target: fxRates.capturedAt,
    set: { rates: INITIAL_FX_RATE.rates },
  });

  console.log(`Seeded ${VENDOR_SEED.length} vendors, ${PRODUCT_SEED.length} products, ${PRICING_PLAN_SEED.length} pricing plans, and initial FX rates.`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
