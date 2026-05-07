import {
  pgTable, uuid, text, boolean, timestamp, jsonb, integer, numeric, date, pgEnum, uniqueIndex, index,
} from "drizzle-orm/pg-core";

export const vendorCategoryEnum = pgEnum("vendor_category", [
  "domestic_model", "integrated_tool", "cloud_coding_plan", "aggregator", "overseas_model",
]);

export const productTypeEnum = pgEnum("product_type", [
  "model_api", "saas_subscription", "coding_plan", "hybrid", "aggregator",
]);

export const billingModelEnum = pgEnum("billing_model", [
  "per_token", "per_seat_subscription", "coding_plan_quota", "hybrid",
]);

export const sourceEnum = pgEnum("source", ["auto_scrape", "manual", "admin_override"]);

export const approvalStatusEnum = pgEnum("approval_status", [
  "auto_approved", "pending", "approved", "rejected",
]);

export const scrapeStatusEnum = pgEnum("scrape_status", [
  "success", "network_error", "parse_error", "schema_mismatch", "captcha", "anomaly",
]);

export const vendors = pgTable("vendors", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  nameZh: text("name_zh").notNull(),
  nameEn: text("name_en").notNull(),
  category: vendorCategoryEnum("category").notNull(),
  website: text("website"),
  pricingUrl: text("pricing_url"),
  countryCode: text("country_code"),
  logoUrl: text("logo_url"),
  preferredParserModel: text("preferred_parser_model").default("haiku-4-5").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  vendorId: uuid("vendor_id").references(() => vendors.id, { onDelete: "cascade" }).notNull(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  type: productTypeEnum("type").notNull(),
  description: text("description"),
  defaultModelForQuote: text("default_model_for_quote"),
  productUrl: text("product_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({
  vendorSlugIdx: uniqueIndex("products_vendor_slug_idx").on(t.vendorId, t.slug),
  vendorIdIdx: index("products_vendor_id_idx").on(t.vendorId),
}));

export const pricingPlans = pgTable("pricing_plans", {
  id: uuid("id").defaultRandom().primaryKey(),
  productId: uuid("product_id").references(() => products.id, { onDelete: "cascade" }).notNull(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  billingModel: billingModelEnum("billing_model").notNull(),
  calcStrategy: text("calc_strategy"),
  pricingJsonb: jsonb("pricing_jsonb").notNull(),
  currency: text("currency").notNull(),
  effectiveFrom: date("effective_from").notNull(),
  effectiveTo: date("effective_to"),
  isCurrent: boolean("is_current").default(false).notNull(),
  source: sourceEnum("source").notNull(),
  sourceUrl: text("source_url"),
  sourceScrapeRunId: uuid("source_scrape_run_id"),
  approvalStatus: approvalStatusEnum("approval_status").default("auto_approved").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({
  productSlugFromIdx: uniqueIndex("pricing_plans_product_slug_from_idx")
    .on(t.productId, t.slug, t.effectiveFrom),
  isCurrentStatusIdx: index("pricing_plans_is_current_status_idx").on(t.isCurrent, t.approvalStatus),
  productCurrentIdx: index("pricing_plans_product_current_idx").on(t.productId, t.isCurrent),
}));

export const pricePoints = pgTable("price_points", {
  id: uuid("id").defaultRandom().primaryKey(),
  pricingPlanId: uuid("pricing_plan_id").references(() => pricingPlans.id, { onDelete: "cascade" }).notNull(),
  capturedAt: timestamp("captured_at", { withTimezone: true }).defaultNow().notNull(),
  pricingJsonb: jsonb("pricing_jsonb").notNull(),
  diffFromPrev: jsonb("diff_from_prev"),
  scrapeRunId: uuid("scrape_run_id"),
}, (t) => ({
  planCapturedIdx: index("price_points_plan_captured_idx").on(t.pricingPlanId, t.capturedAt),
}));

export const scrapeRuns = pgTable("scrape_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  vendorId: uuid("vendor_id").references(() => vendors.id, { onDelete: "cascade" }).notNull(),
  url: text("url").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  status: scrapeStatusEnum("status").notNull(),
  rawHtmlUrl: text("raw_html_url"),
  llmModelUsed: text("llm_model_used"),
  llmInputTokens: integer("llm_input_tokens"),
  llmOutputTokens: integer("llm_output_tokens"),
  llmCostUsd: numeric("llm_cost_usd", { precision: 10, scale: 4 }),
  changesDetected: boolean("changes_detected").default(false).notNull(),
  errorMessage: text("error_message"),
});

export const quoteRequests = pgTable("quote_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  sessionId: text("session_id"),
  inputJsonb: jsonb("input_jsonb").notNull(),
  resultJsonb: jsonb("result_jsonb"),
  locale: text("locale").default("zh-CN").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const fxRates = pgTable("fx_rates", {
  id: uuid("id").defaultRandom().primaryKey(),
  capturedAt: date("captured_at").notNull().unique(),
  rates: jsonb("rates").notNull(),
});
