CREATE TYPE "public"."approval_status" AS ENUM('auto_approved', 'pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."billing_model" AS ENUM('per_token', 'per_seat_subscription', 'coding_plan_quota', 'hybrid');--> statement-breakpoint
CREATE TYPE "public"."product_type" AS ENUM('model_api', 'saas_subscription', 'coding_plan', 'hybrid', 'aggregator');--> statement-breakpoint
CREATE TYPE "public"."scrape_status" AS ENUM('success', 'network_error', 'parse_error', 'schema_mismatch', 'captcha', 'anomaly');--> statement-breakpoint
CREATE TYPE "public"."source" AS ENUM('auto_scrape', 'manual', 'admin_override');--> statement-breakpoint
CREATE TYPE "public"."vendor_category" AS ENUM('domestic_model', 'integrated_tool', 'cloud_coding_plan', 'aggregator', 'overseas_model');--> statement-breakpoint
CREATE TABLE "fx_rates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"captured_at" date NOT NULL,
	"rates" jsonb NOT NULL,
	CONSTRAINT "fx_rates_captured_at_unique" UNIQUE("captured_at")
);
--> statement-breakpoint
CREATE TABLE "price_points" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pricing_plan_id" uuid NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL,
	"pricing_jsonb" jsonb NOT NULL,
	"diff_from_prev" jsonb,
	"scrape_run_id" uuid
);
--> statement-breakpoint
CREATE TABLE "pricing_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"billing_model" "billing_model" NOT NULL,
	"calc_strategy" text,
	"pricing_jsonb" jsonb NOT NULL,
	"currency" text NOT NULL,
	"effective_from" date NOT NULL,
	"effective_to" date,
	"is_current" boolean DEFAULT false NOT NULL,
	"source" "source" NOT NULL,
	"source_url" text,
	"source_scrape_run_id" uuid,
	"approval_status" "approval_status" DEFAULT 'auto_approved' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vendor_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"type" "product_type" NOT NULL,
	"description" text,
	"default_model_for_quote" text,
	"product_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quote_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" text,
	"input_jsonb" jsonb NOT NULL,
	"result_jsonb" jsonb,
	"locale" text DEFAULT 'zh-CN' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scrape_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vendor_id" uuid NOT NULL,
	"url" text NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"status" "scrape_status" NOT NULL,
	"raw_html_url" text,
	"llm_model_used" text,
	"llm_input_tokens" integer,
	"llm_output_tokens" integer,
	"llm_cost_usd" numeric(10, 4),
	"changes_detected" boolean DEFAULT false NOT NULL,
	"error_message" text
);
--> statement-breakpoint
CREATE TABLE "vendors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name_zh" text NOT NULL,
	"name_en" text NOT NULL,
	"category" "vendor_category" NOT NULL,
	"website" text,
	"pricing_url" text,
	"country_code" text,
	"logo_url" text,
	"preferred_parser_model" text DEFAULT 'haiku-4-5' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vendors_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "price_points" ADD CONSTRAINT "price_points_pricing_plan_id_pricing_plans_id_fk" FOREIGN KEY ("pricing_plan_id") REFERENCES "public"."pricing_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pricing_plans" ADD CONSTRAINT "pricing_plans_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_vendor_id_vendors_id_fk" FOREIGN KEY ("vendor_id") REFERENCES "public"."vendors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scrape_runs" ADD CONSTRAINT "scrape_runs_vendor_id_vendors_id_fk" FOREIGN KEY ("vendor_id") REFERENCES "public"."vendors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "pricing_plans_product_slug_from_idx" ON "pricing_plans" USING btree ("product_id","slug","effective_from");--> statement-breakpoint
CREATE UNIQUE INDEX "products_vendor_slug_idx" ON "products" USING btree ("vendor_id","slug");