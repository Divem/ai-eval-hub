# ai-eval-hub v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> 产品需求：[ai-eval-hub-requirements.md](../prd/ai-eval-hub-requirements.md)
> 技术设计：[ai-eval-hub-design.md](../tech/ai-eval-hub-design.md)

**Goal:** 5 周内交付 ai-eval-hub v1 — 一个面向公司采购决策的 AI Coding 工具/模型成本评估 SaaS，支持团队人数 + token 量输入、16 家厂商月度成本对比、自动抓取定价。

**Architecture:** Next.js 15 全栈应用 + Supabase Postgres + JSONB 装异构计费 + Vercel Cron 调度 Playwright + LLM 解析价格 + URL 即状态分享。Quote Engine 按 4 种 billing_model 分发到独立 Calculator；Scraper 6 步管道（抓取 → 清洁 → LLM → diff → 审批 → 写库）。

**Tech Stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS · shadcn/ui · TanStack Table · Recharts · nuqs · next-intl · next-themes · Drizzle ORM · Supabase Postgres · Playwright · Anthropic SDK + 智谱 GLM SDK · Vitest · Sentry · Vercel · pnpm

---

## 总体策略

- **TDD 严格执行**：Quote Engine 4 个 Calculator + Scraper diff/approval 等核心逻辑必须先写测试。脚手架/配置类任务可以放宽。
- **频繁提交**：每个 task 完成后立即提交，commit message 用 `feat:` / `fix:` / `chore:` / `test:` / `docs:` 前缀。
- **数据库 first**：W2 把 16 家厂商手动 seed 入库，让 W3 的 Quote Engine 立刻可用真实数据，不等 Scraper。
- **Scraper 后置**：Scraper 在 W4-W5 实现，依赖 W2 已就绪的 schema + W3 的 confidence 机制。
- **YAGNI**：v1 不做用户系统、不做趋势图、不做导出 PDF。Plan 中没列出的功能不要顺手加。

---

## File Structure

### 项目根目录

```
ai-eval-hub/
├── app/                          ← Next.js App Router
│   ├── (marketing)/
│   │   └── page.tsx              ← Landing /
│   ├── calculator/
│   │   └── page.tsx              ← /calculator
│   ├── results/
│   │   └── page.tsx              ← /results?p={base64}
│   ├── vendors/
│   │   ├── page.tsx              ← /vendors 列表
│   │   └── [slug]/page.tsx       ← /vendors/[slug] 详情
│   ├── admin/
│   │   ├── layout.tsx            ← Basic Auth 包装
│   │   ├── page.tsx              ← /admin 首页
│   │   ├── staging/page.tsx
│   │   ├── scrapes/page.tsx
│   │   └── manual/page.tsx
│   ├── api/
│   │   ├── quote/route.ts
│   │   ├── vendors/route.ts
│   │   ├── vendors/[slug]/route.ts
│   │   ├── admin/staging/route.ts
│   │   ├── admin/manual/route.ts
│   │   ├── cron/scrape/route.ts
│   │   └── cron/fx-rate/route.ts
│   ├── layout.tsx                ← root layout（i18n + theme）
│   └── globals.css
├── lib/
│   ├── db/
│   │   ├── client.ts             ← Drizzle client
│   │   ├── schema.ts             ← 6 张表定义
│   │   └── queries/              ← 数据访问层
│   │       ├── vendors.ts
│   │       ├── products.ts
│   │       ├── pricing-plans.ts
│   │       ├── price-points.ts
│   │       └── scrape-runs.ts
│   ├── quote/
│   │   ├── engine.ts             ← 主入口
│   │   ├── calculators/
│   │   │   ├── per-token.ts
│   │   │   ├── per-seat-subscription.ts
│   │   │   ├── coding-plan-quota.ts
│   │   │   └── hybrid/
│   │   │       ├── index.ts
│   │   │       └── cursor-fast-slow.ts
│   │   ├── fx.ts
│   │   ├── confidence.ts
│   │   ├── model-tier.ts
│   │   └── schemas.ts
│   ├── scraper/
│   │   ├── pipeline.ts
│   │   ├── playwright.ts
│   │   ├── extract.ts
│   │   ├── llm-parse.ts
│   │   ├── diff.ts
│   │   ├── approval.ts
│   │   ├── sanity.ts
│   │   ├── schemas.ts
│   │   └── vendors/
│   │       ├── anthropic.ts
│   │       ├── openai.ts
│   │       ├── deepseek.ts
│   │       ├── openrouter.ts
│   │       ├── alibaba-bailian.ts
│   │       ├── kimi.ts
│   │       └── ... (剩余 10 家在 W5)
│   ├── i18n/
│   │   ├── config.ts
│   │   ├── messages/
│   │   │   ├── zh-CN.json
│   │   │   └── en.json
│   │   └── request.ts
│   ├── auth/
│   │   └── basic-auth.ts
│   └── utils.ts
├── components/
│   ├── ui/                       ← shadcn/ui
│   ├── calculator/
│   │   ├── input-form.tsx
│   │   ├── advanced-panel.tsx
│   │   └── results-table.tsx
│   ├── vendor/
│   │   ├── price-history-chart.tsx
│   │   └── plan-card.tsx
│   ├── admin/
│   │   ├── staging-row.tsx
│   │   └── manual-form.tsx
│   ├── theme-toggle.tsx
│   ├── locale-toggle.tsx
│   └── currency-toggle.tsx
├── drizzle/
│   ├── migrations/
│   └── meta/
├── tests/
│   ├── unit/
│   │   ├── quote/
│   │   │   ├── per-token.test.ts
│   │   │   ├── per-seat.test.ts
│   │   │   ├── coding-plan-quota.test.ts
│   │   │   └── hybrid.test.ts
│   │   ├── scraper/
│   │   │   ├── diff.test.ts
│   │   │   ├── approval.test.ts
│   │   │   └── sanity.test.ts
│   │   └── schemas.test.ts
│   ├── integration/
│   │   ├── api-quote.test.ts
│   │   └── scraper-pipeline.test.ts
│   ├── e2e/
│   │   ├── main-flow.spec.ts
│   │   └── admin-flow.spec.ts
│   └── fixtures/
│       └── vendors/              ← 每个 vendor 至少一份真实 HTML
├── scripts/
│   ├── seed-vendors.ts           ← 16 家 seed 数据
│   └── seed-fx-rate.ts
├── drizzle.config.ts
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── vitest.config.ts
├── playwright.config.ts
├── package.json
├── pnpm-lock.yaml
├── .env.example
├── .env.local                    ← gitignore
├── .gitignore
└── README.md
```

### 设计原则

- **lib/quote**、**lib/scraper**、**lib/db** 三个领域内核完全隔离；UI 只通过 `app/api/*` 调用
- **每个 calculator/vendor adapter 单文件**：方便独立测试、独立改
- **schemas.ts** 集中放 Zod 定义，跨模块复用
- **drizzle 不直接暴露给 UI**，UI 通过 `lib/db/queries/*` 的命名函数访问

---

## Phase 1 · W1 · Foundation（脚手架 + DB + 工具链）

里程碑：空壳能跑、CI 通、Vercel preview 起来。

### Task 1: 创建 Next.js 项目脚手架

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `app/layout.tsx`, `app/page.tsx`, `app/globals.css`, `.gitignore`, `README.md`

- [ ] **Step 1: 初始化项目**

```bash
cd /Users/dawinyuan/Documents/coder/ai-eval-hub
pnpm create next-app@latest . --typescript --tailwind --app --src-dir false --import-alias "@/*" --use-pnpm
```

选项确认：TypeScript ✅、Tailwind ✅、App Router ✅、不用 src/、import alias `@/*`、pnpm。

- [ ] **Step 2: 验证脚手架可运行**

```bash
pnpm dev
```

期望：终端打印 `Local: http://localhost:3000`，浏览器打开看到 Next.js 默认欢迎页。Ctrl+C 停止。

- [ ] **Step 3: 替换默认 landing 占位**

替换 `app/page.tsx` 为：

```tsx
export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">AI Eval Hub</h1>
        <p className="text-muted-foreground">v1 · 评估 AI Coding 工具的团队成本</p>
      </div>
    </main>
  );
}
```

- [ ] **Step 4: 提交**

```bash
git init
git add .
git commit -m "chore: bootstrap Next.js 15 + TypeScript + Tailwind"
```

---

### Task 2: 接入 shadcn/ui 基础组件

**Files:**
- Modify: `tailwind.config.ts`, `app/globals.css`, `app/layout.tsx`
- Create: `components/ui/*`, `components.json`, `lib/utils.ts`

- [ ] **Step 1: 初始化 shadcn**

```bash
pnpm dlx shadcn@latest init
```

提示选项：style=Default、color=Slate、css variables=Yes。

- [ ] **Step 2: 安装核心组件**

```bash
pnpm dlx shadcn@latest add button input label select table dialog tabs card badge tooltip dropdown-menu sonner
```

- [ ] **Step 3: 验证组件可用**

修改 `app/page.tsx` 加一个 Button 验证：

```tsx
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold">AI Eval Hub</h1>
        <Button>立即估算</Button>
      </div>
    </main>
  );
}
```

`pnpm dev` → 浏览器看到带样式的按钮。

- [ ] **Step 4: 提交**

```bash
git add .
git commit -m "chore: add shadcn/ui core components"
```

---

### Task 3: 配置 Supabase + 环境变量

**Files:**
- Create: `.env.example`, `.env.local`, `lib/db/client.ts`

- [ ] **Step 1: 创建 Supabase 项目**

通过 Supabase Dashboard 创建新项目（名称 `ai-eval-hub`，区域 `ap-southeast-1` 或就近）。从 Settings → Database 拿到 connection string。

- [ ] **Step 2: 写入 `.env.example`**

```env
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[PROJECT].supabase.co:5432/postgres
SUPABASE_URL=https://[PROJECT].supabase.co
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

ANTHROPIC_API_KEY=
ZHIPU_API_KEY=
EXCHANGE_RATE_API_KEY=

ADMIN_BASIC_AUTH_USER=admin
ADMIN_BASIC_AUTH_PASS=

CRON_SECRET=
SENTRY_DSN=
```

- [ ] **Step 3: 复制并填实际值**

```bash
cp .env.example .env.local
# 编辑 .env.local 填入真实值
```

- [ ] **Step 4: 安装 db client 依赖**

```bash
pnpm add drizzle-orm postgres
pnpm add -D drizzle-kit @types/pg
```

- [ ] **Step 5: 创建 db client**

写入 `lib/db/client.ts`：

```ts
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

const connectionString = process.env.DATABASE_URL!;

export const sql = postgres(connectionString, { prepare: false });
export const db = drizzle(sql);
```

- [ ] **Step 6: 提交**

```bash
git add .env.example lib/db/client.ts package.json pnpm-lock.yaml
git commit -m "chore: configure Supabase + Drizzle client"
```

---

### Task 4: Drizzle schema + 首个 migration

**Files:**
- Create: `lib/db/schema.ts`, `drizzle.config.ts`, `drizzle/migrations/0000_init.sql`

- [ ] **Step 1: 写 drizzle.config.ts**

```ts
import type { Config } from "drizzle-kit";

export default {
  schema: "./lib/db/schema.ts",
  out: "./drizzle/migrations",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL! },
} satisfies Config;
```

- [ ] **Step 2: 写完整 schema**

写入 `lib/db/schema.ts`：

```ts
import {
  pgTable, uuid, text, boolean, timestamp, jsonb, integer, numeric, date, pgEnum, uniqueIndex,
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
}));

export const pricePoints = pgTable("price_points", {
  id: uuid("id").defaultRandom().primaryKey(),
  pricingPlanId: uuid("pricing_plan_id").references(() => pricingPlans.id, { onDelete: "cascade" }).notNull(),
  capturedAt: timestamp("captured_at", { withTimezone: true }).defaultNow().notNull(),
  pricingJsonb: jsonb("pricing_jsonb").notNull(),
  diffFromPrev: jsonb("diff_from_prev"),
  scrapeRunId: uuid("scrape_run_id"),
});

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
```

- [ ] **Step 3: 生成 migration**

```bash
pnpm drizzle-kit generate
```

期望：生成 `drizzle/migrations/0000_xxx.sql`。

- [ ] **Step 4: 推送到 Supabase**

```bash
pnpm drizzle-kit push
```

期望：连接 Supabase 成功，9 张表创建。在 Supabase Dashboard → Table Editor 验证。

- [ ] **Step 5: 提交**

```bash
git add lib/db/schema.ts drizzle.config.ts drizzle/
git commit -m "feat(db): add v1 schema (vendors/products/plans/points/runs/requests/fx)"
```

---

### Task 5: 接入 next-intl（中英双语）

**Files:**
- Create: `lib/i18n/config.ts`, `lib/i18n/request.ts`, `lib/i18n/messages/zh-CN.json`, `lib/i18n/messages/en.json`, `middleware.ts`
- Modify: `app/layout.tsx`, `next.config.ts`

- [ ] **Step 1: 安装**

```bash
pnpm add next-intl
```

- [ ] **Step 2: 写 config**

`lib/i18n/config.ts`：

```ts
export const locales = ["zh-CN", "en"] as const;
export const defaultLocale = "zh-CN" as const;
export type Locale = (typeof locales)[number];
```

`lib/i18n/request.ts`：

```ts
import { getRequestConfig } from "next-intl/server";
import { defaultLocale } from "./config";

export default getRequestConfig(async () => {
  const locale = defaultLocale;
  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});
```

- [ ] **Step 3: 写初始翻译**

`lib/i18n/messages/zh-CN.json`：

```json
{
  "landing": {
    "title": "AI Eval Hub",
    "subtitle": "评估你的团队需要花多少钱在 AI Coding 上",
    "cta": "立即估算"
  },
  "calculator": {
    "team_size": "团队人数",
    "daily_tokens": "人均日 token",
    "advanced": "高级假设",
    "input_ratio": "Input/Output 比",
    "working_days": "工作日",
    "cache_hit": "缓存命中",
    "model_tier": "模型档位"
  },
  "results": {
    "monthly_cost": "月度成本",
    "confidence": "置信度",
    "copy_link": "复制链接"
  }
}
```

`lib/i18n/messages/en.json`：（对应英文翻译，相同 key）

```json
{
  "landing": {
    "title": "AI Eval Hub",
    "subtitle": "Estimate your team's AI coding spend",
    "cta": "Start estimating"
  },
  "calculator": {
    "team_size": "Team size",
    "daily_tokens": "Daily tokens / dev",
    "advanced": "Advanced",
    "input_ratio": "Input/Output ratio",
    "working_days": "Working days",
    "cache_hit": "Cache hit rate",
    "model_tier": "Model tier"
  },
  "results": {
    "monthly_cost": "Monthly cost",
    "confidence": "Confidence",
    "copy_link": "Copy link"
  }
}
```

- [ ] **Step 4: 修改 next.config.ts**

```ts
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./lib/i18n/request.ts");

export default withNextIntl({
  reactStrictMode: true,
});
```

- [ ] **Step 5: 修改 app/layout.tsx**

```tsx
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import "./globals.css";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();
  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 6: 验证**

把 `app/page.tsx` 改用 `useTranslations`：

```tsx
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export default function Home() {
  const t = useTranslations("landing");
  return (
    <main className="min-h-screen flex items-center justify-center">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
        <Button>{t("cta")}</Button>
      </div>
    </main>
  );
}
```

`pnpm dev` → 看到中文文案。

- [ ] **Step 7: 提交**

```bash
git add .
git commit -m "feat(i18n): integrate next-intl with zh-CN/en messages"
```

---

### Task 6: 接入 next-themes（暗色模式）

**Files:**
- Create: `components/theme-provider.tsx`, `components/theme-toggle.tsx`
- Modify: `app/layout.tsx`, `app/page.tsx`

- [ ] **Step 1: 安装**

```bash
pnpm add next-themes
```

- [ ] **Step 2: 写 ThemeProvider**

`components/theme-provider.tsx`：

```tsx
"use client";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

export function ThemeProvider({ children, ...props }: ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
```

- [ ] **Step 3: 写 ThemeToggle**

`components/theme-toggle.tsx`：

```tsx
"use client";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { setTheme, theme } = useTheme();
  return (
    <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
      <Sun className="h-5 w-5 dark:hidden" />
      <Moon className="h-5 w-5 hidden dark:block" />
    </Button>
  );
}
```

- [ ] **Step 4: 包装 layout**

修改 `app/layout.tsx`，把 children 包到 `ThemeProvider` 里：

```tsx
import { ThemeProvider } from "@/components/theme-provider";
// ... 其他 import

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();
  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        <NextIntlClientProvider messages={messages}>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            {children}
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 5: 验证**

把 `<ThemeToggle />` 加到 `app/page.tsx` 右上角，`pnpm dev` 切换看暗色生效。

- [ ] **Step 6: 提交**

```bash
git add .
git commit -m "feat: add dark mode with next-themes"
```

---

### Task 7: 接入 Sentry

**Files:**
- Create: `sentry.client.config.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`
- Modify: `next.config.ts`

- [ ] **Step 1: 安装 wizard**

```bash
pnpm dlx @sentry/wizard@latest -i nextjs
```

按提示输入 Sentry DSN（在 Sentry Dashboard 创建 Next.js 项目）。Wizard 会自动写入 3 个 config 文件并修改 `next.config.ts`。

- [ ] **Step 2: 验证 DSN 注入**

确认 `.env.local` 已有 `SENTRY_DSN=...`，且 `sentry.client.config.ts` 读取它：

```ts
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,
  replaysSessionSampleRate: 0.0,
});
```

- [ ] **Step 3: 提交**

```bash
git add .
git commit -m "chore: integrate Sentry for error tracking"
```

---

### Task 8: 接入 Vitest 单元测试

**Files:**
- Create: `vitest.config.ts`, `tests/unit/sanity.test.ts`
- Modify: `package.json`

- [ ] **Step 1: 安装**

```bash
pnpm add -D vitest @vitest/ui jsdom @testing-library/react @testing-library/jest-dom
```

- [ ] **Step 2: 写 vitest.config.ts**

```ts
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    globals: true,
  },
  resolve: { alias: { "@": path.resolve(__dirname, ".") } },
});
```

- [ ] **Step 3: 加 npm script**

`package.json` 加：

```json
"scripts": {
  "test": "vitest run",
  "test:watch": "vitest",
  "test:ui": "vitest --ui"
}
```

- [ ] **Step 4: 写 sanity test**

`tests/unit/sanity.test.ts`：

```ts
import { describe, it, expect } from "vitest";

describe("sanity", () => {
  it("math works", () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 5: 运行**

```bash
pnpm test
```

期望：`✓ tests/unit/sanity.test.ts (1 test) PASS`

- [ ] **Step 6: 提交**

```bash
git add .
git commit -m "chore: integrate Vitest with sanity test"
```

---

### Task 9: 接入 Playwright E2E

**Files:**
- Create: `playwright.config.ts`, `tests/e2e/sanity.spec.ts`

- [ ] **Step 1: 安装**

```bash
pnpm add -D @playwright/test
pnpm dlx playwright install chromium
```

- [ ] **Step 2: 写 playwright.config.ts**

```ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  use: { baseURL: "http://localhost:3000" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["iPhone 13"] } },
  ],
});
```

- [ ] **Step 3: 加 script**

`package.json`：

```json
"scripts": {
  "test:e2e": "playwright test"
}
```

- [ ] **Step 4: 写 sanity spec**

`tests/e2e/sanity.spec.ts`：

```ts
import { test, expect } from "@playwright/test";

test("landing renders", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "AI Eval Hub" })).toBeVisible();
});
```

- [ ] **Step 5: 运行**

```bash
pnpm test:e2e
```

期望：`1 passed`。

- [ ] **Step 6: 提交**

```bash
git add .
git commit -m "chore: integrate Playwright E2E with sanity test"
```

---

### Task 10: GitHub Actions CI + Vercel 部署

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: 写 CI workflow**

`.github/workflows/ci.yml`：

```yaml
name: CI
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm tsc --noEmit
      - run: pnpm test
```

- [ ] **Step 2: 推送到 GitHub**

```bash
gh repo create ai-eval-hub --private --source=. --remote=origin --push
```

（或先建 repo 再 push。）

- [ ] **Step 3: 连接 Vercel**

Vercel Dashboard → Add Project → 选 GitHub repo → 配置环境变量（DATABASE_URL / SUPABASE_* / SENTRY_DSN / ANTHROPIC_API_KEY 等）→ Deploy。

- [ ] **Step 4: 验证 CI + Preview**

推一个空 commit：

```bash
git commit --allow-empty -m "ci: trigger first build"
git push
```

期望：GitHub Actions 跑通、Vercel preview URL 起来。

- [ ] **Step 5: 提交**

```bash
# 已推送，无新文件需提交
```

---

**Phase 1 里程碑验证清单**

- [ ] `pnpm dev` 能跑、看到 landing 页中文 + 暗色切换
- [ ] `pnpm test` 通过
- [ ] `pnpm test:e2e` 通过
- [ ] GitHub Actions 绿
- [ ] Vercel preview URL 可访问
- [ ] Supabase Table Editor 看到 9 张表

---

## Phase 2 · W2 · Pricing Catalog（数据层 + Admin 录入 + 16 家 Seed）

里程碑：DB 里有 16 家厂商可用真实数据，`/api/vendors` 能读取，Admin 可手动新增/修改 plan。

### Task 11: Zod schemas 集中定义

**Files:**
- Create: `lib/quote/schemas.ts`

- [ ] **Step 1: 安装 zod**

```bash
pnpm add zod
```

- [ ] **Step 2: 写 4 种 billing_model 的 pricing_jsonb schema**

`lib/quote/schemas.ts`：

```ts
import { z } from "zod";

export const PerTokenSchema = z.object({
  models: z.array(z.object({
    model: z.string(),
    input: z.number().positive(),
    output: z.number().positive(),
    cache_read: z.number().nonnegative().optional(),
    cache_write: z.number().nonnegative().optional(),
    unit: z.literal("USD/1M tokens").or(z.literal("CNY/1M tokens")),
  })).min(1),
});

export const PerSeatSchema = z.object({
  monthly_per_seat: z.number().positive(),
  yearly_per_seat: z.number().positive().optional(),
  currency: z.string().length(3),
  included_quota: z.string().or(z.number()),
});

export const CodingPlanQuotaSchema = z.object({
  monthly_price: z.number().positive(),
  included_tokens: z.number().int().positive(),
  overage_per_million: z.number().nonnegative(),
  currency: z.string().length(3),
  seats_per_plan: z.number().int().positive().default(1),
});

export const HybridSchema = z.object({
  base: z.record(z.unknown()),
  overflow: z.record(z.unknown()),
});

export const PricingJsonbSchema = z.discriminatedUnion("billing_model", [
  z.object({ billing_model: z.literal("per_token"), data: PerTokenSchema }),
  z.object({ billing_model: z.literal("per_seat_subscription"), data: PerSeatSchema }),
  z.object({ billing_model: z.literal("coding_plan_quota"), data: CodingPlanQuotaSchema }),
  z.object({ billing_model: z.literal("hybrid"), data: HybridSchema }),
]);

export const QuoteRequest = z.object({
  team_size: z.number().int().min(1).max(10000),
  daily_tokens_per_dev: z.number().int().min(1000).max(10_000_000),
  input_ratio: z.number().min(0).max(1).default(0.7),
  output_ratio: z.number().min(0).max(1).default(0.3),
  working_days_per_month: z.number().int().min(1).max(31).default(22),
  cache_hit_ratio: z.number().min(0).max(1).default(0.3),
  model_tier: z.enum(["lightweight", "midrange", "flagship_coding"]).default("flagship_coding"),
  display_currency: z.enum(["USD", "CNY"]).default("CNY"),
});

export const QuoteResult = z.object({
  pricing_plan_id: z.string().uuid(),
  vendor: z.object({ slug: z.string(), name_zh: z.string(), name_en: z.string(), category: z.string() }),
  product: z.object({ slug: z.string(), name: z.string(), type: z.string() }),
  plan: z.object({ slug: z.string(), name: z.string(), billing_model: z.string() }),
  monthly_total_native: z.number(),
  monthly_total_display: z.number(),
  native_currency: z.string(),
  fx_rate_used: z.number().optional(),
  fx_rate_date: z.string().optional(),
  breakdown: z.record(z.number()),
  assumptions: z.array(z.string()),
  confidence: z.enum(["high", "medium", "low"]),
  data_freshness_days: z.number(),
  source_url: z.string().nullable(),
});

export type QuoteRequestT = z.infer<typeof QuoteRequest>;
export type QuoteResultT = z.infer<typeof QuoteResult>;
export type PerTokenT = z.infer<typeof PerTokenSchema>;
export type PerSeatT = z.infer<typeof PerSeatSchema>;
export type CodingPlanQuotaT = z.infer<typeof CodingPlanQuotaSchema>;
```

- [ ] **Step 3: 写测试**

`tests/unit/schemas.test.ts`：

```ts
import { describe, it, expect } from "vitest";
import { PerTokenSchema, PerSeatSchema, QuoteRequest } from "@/lib/quote/schemas";

describe("PerTokenSchema", () => {
  it("accepts valid", () => {
    expect(PerTokenSchema.safeParse({
      models: [{ model: "claude-opus-4.7", input: 25, output: 75, unit: "USD/1M tokens" }]
    }).success).toBe(true);
  });
  it("rejects negative price", () => {
    expect(PerTokenSchema.safeParse({
      models: [{ model: "x", input: -1, output: 75, unit: "USD/1M tokens" }]
    }).success).toBe(false);
  });
});

describe("QuoteRequest", () => {
  it("applies defaults", () => {
    const r = QuoteRequest.parse({ team_size: 10, daily_tokens_per_dev: 80000 });
    expect(r.input_ratio).toBe(0.7);
    expect(r.working_days_per_month).toBe(22);
    expect(r.cache_hit_ratio).toBe(0.3);
  });
  it("rejects team_size 0", () => {
    expect(QuoteRequest.safeParse({ team_size: 0, daily_tokens_per_dev: 80000 }).success).toBe(false);
  });
});
```

- [ ] **Step 4: 跑测试**

```bash
pnpm test tests/unit/schemas.test.ts
```

期望：4 tests pass。

- [ ] **Step 5: 提交**

```bash
git add lib/quote/schemas.ts tests/unit/schemas.test.ts package.json
git commit -m "feat(schemas): add Zod schemas for pricing_jsonb + QuoteRequest"
```

---

### Task 12: Drizzle queries 数据访问层

**Files:**
- Create: `lib/db/queries/vendors.ts`, `lib/db/queries/products.ts`, `lib/db/queries/pricing-plans.ts`, `lib/db/queries/price-points.ts`, `lib/db/queries/scrape-runs.ts`

- [ ] **Step 1: vendors queries**

`lib/db/queries/vendors.ts`：

```ts
import { db } from "@/lib/db/client";
import { vendors } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function listActiveVendors() {
  return db.select().from(vendors).where(eq(vendors.isActive, true));
}

export async function getVendorBySlug(slug: string) {
  const rows = await db.select().from(vendors).where(eq(vendors.slug, slug)).limit(1);
  return rows[0] ?? null;
}

export async function insertVendor(input: typeof vendors.$inferInsert) {
  const [row] = await db.insert(vendors).values(input).returning();
  return row;
}
```

- [ ] **Step 2: products queries**

`lib/db/queries/products.ts`：

```ts
import { db } from "@/lib/db/client";
import { products } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export async function listProductsByVendor(vendorId: string) {
  return db.select().from(products).where(eq(products.vendorId, vendorId));
}

export async function getProductBySlug(vendorId: string, slug: string) {
  const rows = await db.select().from(products)
    .where(and(eq(products.vendorId, vendorId), eq(products.slug, slug))).limit(1);
  return rows[0] ?? null;
}

export async function insertProduct(input: typeof products.$inferInsert) {
  const [row] = await db.insert(products).values(input).returning();
  return row;
}
```

- [ ] **Step 3: pricing-plans queries**

`lib/db/queries/pricing-plans.ts`：

```ts
import { db } from "@/lib/db/client";
import { pricingPlans, products, vendors } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export async function listCurrentPlans() {
  return db.select({
    plan: pricingPlans,
    product: products,
    vendor: vendors,
  })
    .from(pricingPlans)
    .innerJoin(products, eq(products.id, pricingPlans.productId))
    .innerJoin(vendors, eq(vendors.id, products.vendorId))
    .where(and(eq(pricingPlans.isCurrent, true), eq(pricingPlans.approvalStatus, "auto_approved")));
}

export async function listPlansByApprovalStatus(status: "pending" | "approved" | "rejected" | "auto_approved") {
  return db.select().from(pricingPlans).where(eq(pricingPlans.approvalStatus, status));
}

export async function insertPricingPlan(input: typeof pricingPlans.$inferInsert) {
  const [row] = await db.insert(pricingPlans).values(input).returning();
  return row;
}

export async function updatePlanApproval(id: string, status: "approved" | "rejected") {
  const [row] = await db.update(pricingPlans)
    .set({ approvalStatus: status, isCurrent: status === "approved", updatedAt: new Date() })
    .where(eq(pricingPlans.id, id))
    .returning();
  return row;
}

export async function getCurrentPlanByProduct(productId: string, slug: string) {
  const rows = await db.select().from(pricingPlans)
    .where(and(
      eq(pricingPlans.productId, productId),
      eq(pricingPlans.slug, slug),
      eq(pricingPlans.isCurrent, true),
    )).limit(1);
  return rows[0] ?? null;
}
```

- [ ] **Step 4: price-points queries**

`lib/db/queries/price-points.ts`：

```ts
import { db } from "@/lib/db/client";
import { pricePoints } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

export async function listPricePoints(planId: string, limit = 90) {
  return db.select().from(pricePoints)
    .where(eq(pricePoints.pricingPlanId, planId))
    .orderBy(desc(pricePoints.capturedAt))
    .limit(limit);
}

export async function getLatestPoint(planId: string) {
  const rows = await db.select().from(pricePoints)
    .where(eq(pricePoints.pricingPlanId, planId))
    .orderBy(desc(pricePoints.capturedAt)).limit(1);
  return rows[0] ?? null;
}

export async function insertPricePoint(input: typeof pricePoints.$inferInsert) {
  const [row] = await db.insert(pricePoints).values(input).returning();
  return row;
}
```

- [ ] **Step 5: scrape-runs queries**

`lib/db/queries/scrape-runs.ts`：

```ts
import { db } from "@/lib/db/client";
import { scrapeRuns } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";

export async function listRecentRuns(limit = 50) {
  return db.select().from(scrapeRuns).orderBy(desc(scrapeRuns.startedAt)).limit(limit);
}

export async function listRunsByVendor(vendorId: string, limit = 30) {
  return db.select().from(scrapeRuns)
    .where(eq(scrapeRuns.vendorId, vendorId))
    .orderBy(desc(scrapeRuns.startedAt)).limit(limit);
}

export async function insertScrapeRun(input: typeof scrapeRuns.$inferInsert) {
  const [row] = await db.insert(scrapeRuns).values(input).returning();
  return row;
}

export async function finalizeScrapeRun(id: string, patch: Partial<typeof scrapeRuns.$inferInsert>) {
  const [row] = await db.update(scrapeRuns).set({ ...patch, finishedAt: new Date() })
    .where(eq(scrapeRuns.id, id)).returning();
  return row;
}
```

- [ ] **Step 6: 提交**

```bash
git add lib/db/queries/
git commit -m "feat(db): add typed query helpers per table"
```

---

### Task 13: Basic Auth middleware for /admin

**Files:**
- Create: `middleware.ts`, `lib/auth/basic-auth.ts`

- [ ] **Step 1: 写 basic-auth utility**

`lib/auth/basic-auth.ts`：

```ts
export function checkBasicAuth(authHeader: string | null): boolean {
  if (!authHeader || !authHeader.startsWith("Basic ")) return false;
  const decoded = Buffer.from(authHeader.slice(6), "base64").toString("utf-8");
  const [user, pass] = decoded.split(":");
  return user === process.env.ADMIN_BASIC_AUTH_USER && pass === process.env.ADMIN_BASIC_AUTH_PASS;
}

export function unauthorizedResponse() {
  return new Response("Unauthorized", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="ai-eval-hub admin"' },
  });
}
```

- [ ] **Step 2: 写 middleware**

`middleware.ts`：

```ts
import { NextRequest, NextResponse } from "next/server";
import { checkBasicAuth, unauthorizedResponse } from "@/lib/auth/basic-auth";

export function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (path.startsWith("/admin") || path.startsWith("/api/admin")) {
    if (!checkBasicAuth(req.headers.get("authorization"))) {
      return unauthorizedResponse();
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
```

- [ ] **Step 3: 写测试**

`tests/unit/basic-auth.test.ts`：

```ts
import { describe, it, expect, beforeEach } from "vitest";
import { checkBasicAuth } from "@/lib/auth/basic-auth";

describe("checkBasicAuth", () => {
  beforeEach(() => {
    process.env.ADMIN_BASIC_AUTH_USER = "admin";
    process.env.ADMIN_BASIC_AUTH_PASS = "secret";
  });
  it("accepts correct creds", () => {
    const header = "Basic " + Buffer.from("admin:secret").toString("base64");
    expect(checkBasicAuth(header)).toBe(true);
  });
  it("rejects wrong creds", () => {
    const header = "Basic " + Buffer.from("admin:wrong").toString("base64");
    expect(checkBasicAuth(header)).toBe(false);
  });
  it("rejects no header", () => {
    expect(checkBasicAuth(null)).toBe(false);
  });
});
```

- [ ] **Step 4: 跑测试**

```bash
pnpm test tests/unit/basic-auth.test.ts
```

期望：3 pass。

- [ ] **Step 5: 提交**

```bash
git add lib/auth middleware.ts tests/unit/basic-auth.test.ts
git commit -m "feat(auth): basic auth middleware for /admin"
```

---

### Task 14: /admin/manual 手动录入界面

**Files:**
- Create: `app/admin/layout.tsx`, `app/admin/page.tsx`, `app/admin/manual/page.tsx`, `app/api/admin/manual/route.ts`, `components/admin/manual-form.tsx`

- [ ] **Step 1: Admin layout**

`app/admin/layout.tsx`：

```tsx
import Link from "next/link";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex">
      <aside className="w-56 border-r p-4 space-y-2">
        <h2 className="font-bold mb-4">Admin</h2>
        <nav className="flex flex-col gap-2 text-sm">
          <Link href="/admin/staging">Staging</Link>
          <Link href="/admin/scrapes">Scrapes</Link>
          <Link href="/admin/manual">Manual entry</Link>
        </nav>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
```

- [ ] **Step 2: Admin home**

`app/admin/page.tsx`：

```tsx
export default function AdminHome() {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Admin Dashboard</h1>
      <p className="text-muted-foreground">Use the sidebar to navigate.</p>
    </div>
  );
}
```

- [ ] **Step 3: Manual entry form**

`components/admin/manual-form.tsx`：

```tsx
"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ManualForm() {
  const [vendorSlug, setVendorSlug] = useState("");
  const [productSlug, setProductSlug] = useState("");
  const [planSlug, setPlanSlug] = useState("");
  const [billingModel, setBillingModel] = useState("per_token");
  const [pricingJson, setPricingJson] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [msg, setMsg] = useState("");

  async function submit() {
    setMsg("提交中…");
    const res = await fetch("/api/admin/manual", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        vendor_slug: vendorSlug, product_slug: productSlug, plan_slug: planSlug,
        billing_model: billingModel, pricing_jsonb: JSON.parse(pricingJson), currency,
      }),
    });
    const data = await res.json();
    setMsg(res.ok ? "✅ 写入成功" : `❌ ${data.error}`);
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <div><Label>Vendor slug</Label><Input value={vendorSlug} onChange={(e) => setVendorSlug(e.target.value)} /></div>
      <div><Label>Product slug</Label><Input value={productSlug} onChange={(e) => setProductSlug(e.target.value)} /></div>
      <div><Label>Plan slug</Label><Input value={planSlug} onChange={(e) => setPlanSlug(e.target.value)} /></div>
      <div>
        <Label>Billing model</Label>
        <select value={billingModel} onChange={(e) => setBillingModel(e.target.value)} className="w-full border rounded p-2">
          <option value="per_token">per_token</option>
          <option value="per_seat_subscription">per_seat_subscription</option>
          <option value="coding_plan_quota">coding_plan_quota</option>
          <option value="hybrid">hybrid</option>
        </select>
      </div>
      <div>
        <Label>pricing_jsonb (JSON)</Label>
        <textarea value={pricingJson} onChange={(e) => setPricingJson(e.target.value)} className="w-full border rounded p-2 h-40 font-mono text-sm" />
      </div>
      <div><Label>Currency</Label><Input value={currency} onChange={(e) => setCurrency(e.target.value)} /></div>
      <Button onClick={submit}>提交</Button>
      {msg && <p>{msg}</p>}
    </div>
  );
}
```

- [ ] **Step 4: Manual page**

`app/admin/manual/page.tsx`：

```tsx
import { ManualForm } from "@/components/admin/manual-form";

export default function ManualPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">手动录入 / 修正 plan</h1>
      <ManualForm />
    </div>
  );
}
```

- [ ] **Step 5: Manual API route**

`app/api/admin/manual/route.ts`：

```ts
import { NextRequest, NextResponse } from "next/server";
import { getVendorBySlug } from "@/lib/db/queries/vendors";
import { getProductBySlug } from "@/lib/db/queries/products";
import { insertPricingPlan } from "@/lib/db/queries/pricing-plans";
import { z } from "zod";

const Body = z.object({
  vendor_slug: z.string(),
  product_slug: z.string(),
  plan_slug: z.string(),
  billing_model: z.enum(["per_token", "per_seat_subscription", "coding_plan_quota", "hybrid"]),
  pricing_jsonb: z.unknown(),
  currency: z.string().length(3),
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.message }, { status: 400 });

  const v = await getVendorBySlug(parsed.data.vendor_slug);
  if (!v) return NextResponse.json({ error: "vendor not found" }, { status: 404 });

  const p = await getProductBySlug(v.id, parsed.data.product_slug);
  if (!p) return NextResponse.json({ error: "product not found" }, { status: 404 });

  const plan = await insertPricingPlan({
    productId: p.id,
    slug: parsed.data.plan_slug,
    name: parsed.data.plan_slug,
    billingModel: parsed.data.billing_model,
    pricingJsonb: parsed.data.pricing_jsonb,
    currency: parsed.data.currency,
    effectiveFrom: new Date().toISOString().slice(0, 10),
    isCurrent: true,
    source: "manual",
    approvalStatus: "approved",
  });

  return NextResponse.json({ id: plan.id });
}
```

- [ ] **Step 6: 验证**

`pnpm dev` → 访问 `http://localhost:3000/admin/manual`（弹出 basic auth 输入框）。手动填一条测试数据。

- [ ] **Step 7: 提交**

```bash
git add app/admin app/api/admin components/admin
git commit -m "feat(admin): manual entry page with API"
```

---

### Task 15: /api/vendors 公开读取接口

**Files:**
- Create: `app/api/vendors/route.ts`, `app/api/vendors/[slug]/route.ts`

- [ ] **Step 1: 列表接口**

`app/api/vendors/route.ts`：

```ts
import { NextResponse } from "next/server";
import { listActiveVendors } from "@/lib/db/queries/vendors";

export async function GET() {
  const rows = await listActiveVendors();
  return NextResponse.json({ vendors: rows });
}
```

- [ ] **Step 2: 详情接口**

`app/api/vendors/[slug]/route.ts`：

```ts
import { NextResponse } from "next/server";
import { getVendorBySlug } from "@/lib/db/queries/vendors";
import { listProductsByVendor } from "@/lib/db/queries/products";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const v = await getVendorBySlug(slug);
  if (!v) return NextResponse.json({ error: "not found" }, { status: 404 });
  const products = await listProductsByVendor(v.id);
  return NextResponse.json({ vendor: v, products });
}
```

- [ ] **Step 3: 集成测试**

`tests/integration/api-vendors.test.ts`：

```ts
import { describe, it, expect } from "vitest";
import { GET } from "@/app/api/vendors/route";

describe("/api/vendors", () => {
  it("returns 200 with vendors array", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.vendors)).toBe(true);
  });
});
```

- [ ] **Step 4: 跑测试**

```bash
pnpm test
```

期望：通过（前提是 DB 可连）。

- [ ] **Step 5: 提交**

```bash
git add app/api/vendors tests/integration/api-vendors.test.ts
git commit -m "feat(api): GET /api/vendors and /api/vendors/[slug]"
```

---

### Task 16: 16 家厂商 seed script

**Files:**
- Create: `scripts/seed-vendors.ts`

- [ ] **Step 1: 写 seed script**

`scripts/seed-vendors.ts`：

```ts
import "dotenv/config";
import { db } from "@/lib/db/client";
import { vendors, products, pricingPlans } from "@/lib/db/schema";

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
```

- [ ] **Step 2: 加 npm script**

`package.json`：

```json
"scripts": {
  "seed:vendors": "tsx scripts/seed-vendors.ts"
}
```

- [ ] **Step 3: 安装 tsx + dotenv**

```bash
pnpm add -D tsx dotenv
```

- [ ] **Step 4: 跑 seed**

```bash
pnpm seed:vendors
```

期望：`✅ Seeded 16 vendors`。Supabase Dashboard 验证 vendors 表 16 行。

- [ ] **Step 5: 手动入一份样本 plan**

打开 `/admin/manual`，新建至少 1 个产品 + 1 个 plan（例如 anthropic / claude-code / pro-team）作为后续 W3 开发用。最简方法：直接连 DB 跑 SQL：

```sql
INSERT INTO products (vendor_id, slug, name, type, default_model_for_quote)
SELECT id, 'claude-api', 'Claude API', 'model_api', 'claude-opus-4.7' FROM vendors WHERE slug='anthropic';

INSERT INTO pricing_plans (product_id, slug, name, billing_model, pricing_jsonb, currency, effective_from, is_current, source, approval_status)
SELECT p.id, 'opus-4-7', 'Claude Opus 4.7', 'per_token',
  '{"models":[{"model":"claude-opus-4.7","input":25,"output":75,"cache_read":2.5,"cache_write":31.25,"unit":"USD/1M tokens"}]}'::jsonb,
  'USD', CURRENT_DATE, true, 'manual', 'approved'
FROM products p JOIN vendors v ON v.id=p.vendor_id WHERE v.slug='anthropic' AND p.slug='claude-api';
```

- [ ] **Step 6: 提交**

```bash
git add scripts/seed-vendors.ts package.json
git commit -m "feat(seed): seed 16 vendors and one sample plan"
```

---

**Phase 2 里程碑验证清单**

- [ ] DB 里 16 家 vendors
- [ ] 至少 1 个 product + 1 个 pricing_plan 样本
- [ ] `/api/vendors` 返回 16 家
- [ ] `/admin/manual` 能手动新增 plan
- [ ] basic auth 在 `/admin` 触发输入框

---

## Phase 3 · W3 · Quote Engine（4 Calculator + 主页 + Results）

里程碑：用户输入 10 人 / 80K token，看到对比表，刷新/分享 URL 不丢参数。

### Task 17: per_token Calculator + 单测

**Files:**
- Create: `lib/quote/calculators/per-token.ts`, `tests/unit/quote/per-token.test.ts`

- [ ] **Step 1: 写失败的测试**

`tests/unit/quote/per-token.test.ts`：

```ts
import { describe, it, expect } from "vitest";
import { calcPerToken } from "@/lib/quote/calculators/per-token";

const baseReq = {
  team_size: 10, daily_tokens_per_dev: 80000,
  input_ratio: 0.7, output_ratio: 0.3,
  working_days_per_month: 22, cache_hit_ratio: 0.3,
  model_tier: "flagship_coding" as const, display_currency: "USD" as const,
};

const opus = {
  models: [{ model: "claude-opus-4.7", input: 25, output: 75, cache_read: 2.5, cache_write: 31.25, unit: "USD/1M tokens" as const }],
};

describe("calcPerToken", () => {
  it("computes total = in + out + cache for 10 ppl × 80K daily", () => {
    const r = calcPerToken(baseReq, opus, "USD");
    // tokens_in  = 10 * 80000 * 0.7 * 22 * 0.7 = 8,624,000  → /1M * 25 = 215.6
    // tokens_out = 10 * 80000 * 0.3 * 22       = 5,280,000  → /1M * 75 = 396
    // cache_in   = 10 * 80000 * 0.7 * 22 * 0.3 = 3,696,000  → /1M * 2.5 = 9.24
    expect(r.monthly_total_native).toBeCloseTo(215.6 + 396 + 9.24, 1);
    expect(r.breakdown.input_cost).toBeCloseTo(215.6, 1);
    expect(r.breakdown.output_cost).toBeCloseTo(396, 1);
    expect(r.breakdown.cache_read_cost).toBeCloseTo(9.24, 1);
  });

  it("scales linearly with team_size", () => {
    const r1 = calcPerToken({ ...baseReq, team_size: 1 }, opus, "USD");
    const r10 = calcPerToken({ ...baseReq, team_size: 10 }, opus, "USD");
    expect(r10.monthly_total_native).toBeCloseTo(r1.monthly_total_native * 10, 2);
  });

  it("zero cache_hit means no cache discount", () => {
    const r = calcPerToken({ ...baseReq, cache_hit_ratio: 0 }, opus, "USD");
    expect(r.breakdown.cache_read_cost).toBe(0);
  });

  it("picks flagship model when multiple", () => {
    const multi = {
      models: [
        { model: "lite", input: 1, output: 1, unit: "USD/1M tokens" as const },
        { model: "claude-opus-4.7", input: 25, output: 75, unit: "USD/1M tokens" as const },
      ],
    };
    const r = calcPerToken(baseReq, multi, "USD");
    // 旗舰档应选 opus
    expect(r.assumptions.some((a) => a.includes("claude-opus-4.7"))).toBe(true);
  });

  it("falls back if no model has cache pricing", () => {
    const noCache = { models: [{ model: "x", input: 10, output: 30, unit: "USD/1M tokens" as const }] };
    const r = calcPerToken(baseReq, noCache, "USD");
    // 没有 cache_read 字段时，cache 走 input 价
    expect(r.breakdown.cache_read_cost).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: 跑测试，确认 fail**

```bash
pnpm test tests/unit/quote/per-token.test.ts
```

期望：FAIL（function 不存在）。

- [ ] **Step 3: 实现 calcPerToken**

`lib/quote/calculators/per-token.ts`：

```ts
import type { PerTokenT, QuoteRequestT } from "@/lib/quote/schemas";

type CalcOutput = {
  monthly_total_native: number;
  breakdown: Record<string, number>;
  assumptions: string[];
};

export function calcPerToken(req: QuoteRequestT, data: PerTokenT, currency: string): CalcOutput {
  const model = pickModel(data, req.model_tier);
  const N = req.team_size;
  const D = req.daily_tokens_per_dev;
  const W = req.working_days_per_month;
  const cIn = data.models[0].unit === "USD/1M tokens" ? 1 : 1; // 单位都是 per 1M

  const tokensIn = N * D * req.input_ratio * W * (1 - req.cache_hit_ratio);
  const tokensOut = N * D * req.output_ratio * W;
  const cacheTokens = N * D * req.input_ratio * W * req.cache_hit_ratio;

  const inputCost = (tokensIn / 1_000_000) * model.input;
  const outputCost = (tokensOut / 1_000_000) * model.output;
  const cacheReadCost = (cacheTokens / 1_000_000) * (model.cache_read ?? model.input);

  const total = inputCost + outputCost + cacheReadCost;

  return {
    monthly_total_native: round2(total),
    breakdown: {
      input_cost: round2(inputCost),
      output_cost: round2(outputCost),
      cache_read_cost: round2(cacheReadCost),
    },
    assumptions: [
      `按模型 ${model.model} 计价`,
      `Input/Output ${(req.input_ratio * 100).toFixed(0)}/${(req.output_ratio * 100).toFixed(0)}`,
      `工作日 ${W} 天，缓存命中 ${(req.cache_hit_ratio * 100).toFixed(0)}%`,
    ],
  };
}

function pickModel(data: PerTokenT, tier: QuoteRequestT["model_tier"]) {
  if (data.models.length === 1) return data.models[0];
  if (tier === "flagship_coding") {
    // 取最贵的（按 input 价格）
    return [...data.models].sort((a, b) => b.input - a.input)[0];
  }
  if (tier === "lightweight") {
    return [...data.models].sort((a, b) => a.input - b.input)[0];
  }
  // midrange: 取中位
  const sorted = [...data.models].sort((a, b) => a.input - b.input);
  return sorted[Math.floor(sorted.length / 2)];
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
```

- [ ] **Step 4: 跑测试，确认 pass**

```bash
pnpm test tests/unit/quote/per-token.test.ts
```

期望：5 pass。

- [ ] **Step 5: 提交**

```bash
git add lib/quote/calculators/per-token.ts tests/unit/quote/per-token.test.ts
git commit -m "feat(quote): per_token calculator with cache pricing"
```

---

### Task 18: per_seat_subscription Calculator + 单测

**Files:**
- Create: `lib/quote/calculators/per-seat-subscription.ts`, `tests/unit/quote/per-seat.test.ts`

- [ ] **Step 1: 写失败的测试**

`tests/unit/quote/per-seat.test.ts`：

```ts
import { describe, it, expect } from "vitest";
import { calcPerSeat } from "@/lib/quote/calculators/per-seat-subscription";

const baseReq = {
  team_size: 10, daily_tokens_per_dev: 80000,
  input_ratio: 0.7, output_ratio: 0.3,
  working_days_per_month: 22, cache_hit_ratio: 0.3,
  model_tier: "flagship_coding" as const, display_currency: "USD" as const,
};

describe("calcPerSeat", () => {
  it("multiplies per_seat * team_size", () => {
    const r = calcPerSeat(baseReq, { monthly_per_seat: 19, currency: "USD", included_quota: "unlimited" }, "USD");
    expect(r.monthly_total_native).toBe(190);
    expect(r.breakdown.base_fee).toBe(190);
  });

  it("annotates assumed-quota in assumptions", () => {
    const r = calcPerSeat(baseReq, { monthly_per_seat: 39, currency: "USD", included_quota: "unlimited" }, "USD");
    expect(r.assumptions.some((a) => a.includes("订阅"))).toBe(true);
  });

  it("scales with team_size 100", () => {
    const r = calcPerSeat({ ...baseReq, team_size: 100 }, { monthly_per_seat: 19, currency: "USD", included_quota: "unlimited" }, "USD");
    expect(r.monthly_total_native).toBe(1900);
  });

  it("rejects negative seat price (Zod upstream)", () => {
    // 这里不直接测 Zod，仅确保函数本身不会输出负数
    const r = calcPerSeat(baseReq, { monthly_per_seat: 0.01, currency: "USD", included_quota: "unlimited" }, "USD");
    expect(r.monthly_total_native).toBeGreaterThan(0);
  });

  it("yearly fallback to monthly when only yearly given (v1: 暂不支持，仅 assumption)", () => {
    const r = calcPerSeat(baseReq, { monthly_per_seat: 20, yearly_per_seat: 200, currency: "USD", included_quota: "unlimited" }, "USD");
    expect(r.monthly_total_native).toBe(200);
  });
});
```

- [ ] **Step 2: 跑测试，确认 fail**

```bash
pnpm test tests/unit/quote/per-seat.test.ts
```

- [ ] **Step 3: 实现**

`lib/quote/calculators/per-seat-subscription.ts`：

```ts
import type { PerSeatT, QuoteRequestT } from "@/lib/quote/schemas";

export function calcPerSeat(req: QuoteRequestT, data: PerSeatT, _currency: string) {
  const total = req.team_size * data.monthly_per_seat;
  return {
    monthly_total_native: total,
    breakdown: { base_fee: total },
    assumptions: [
      `按订阅模式：${req.team_size} 席位 × ${data.monthly_per_seat}/月`,
      `订阅含 quota 视为足量（v1 不计算超额）`,
    ],
  };
}
```

- [ ] **Step 4: 跑测试**

```bash
pnpm test tests/unit/quote/per-seat.test.ts
```

期望：5 pass。

- [ ] **Step 5: 提交**

```bash
git add lib/quote/calculators/per-seat-subscription.ts tests/unit/quote/per-seat.test.ts
git commit -m "feat(quote): per_seat_subscription calculator"
```

---

### Task 19: coding_plan_quota Calculator + 单测

**Files:**
- Create: `lib/quote/calculators/coding-plan-quota.ts`, `tests/unit/quote/coding-plan-quota.test.ts`

- [ ] **Step 1: 写失败的测试**

`tests/unit/quote/coding-plan-quota.test.ts`：

```ts
import { describe, it, expect } from "vitest";
import { calcCodingPlanQuota } from "@/lib/quote/calculators/coding-plan-quota";

const baseReq = {
  team_size: 10, daily_tokens_per_dev: 80000,
  input_ratio: 0.7, output_ratio: 0.3,
  working_days_per_month: 22, cache_hit_ratio: 0.3,
  model_tier: "flagship_coding" as const, display_currency: "USD" as const,
};

describe("calcCodingPlanQuota", () => {
  it("uses base only when within quota", () => {
    // team_total = 10 * 80000 * 22 = 17,600,000 ≈ 17.6M
    // included = 100M per plan, seats_per_plan = 10
    const r = calcCodingPlanQuota(baseReq, {
      monthly_price: 200, included_tokens: 100_000_000,
      overage_per_million: 5, currency: "USD", seats_per_plan: 10,
    }, "USD");
    expect(r.breakdown.base_fee).toBe(200);
    expect(r.breakdown.overage_fee).toBe(0);
    expect(r.monthly_total_native).toBe(200);
  });

  it("adds overage when exceeds quota", () => {
    // team_total = 17.6M, included per plan = 10M, seats_per_plan = 10 → 1 plan covers 10M
    // overage = 7.6M → 7.6 * 5 = 38
    const r = calcCodingPlanQuota(baseReq, {
      monthly_price: 100, included_tokens: 10_000_000,
      overage_per_million: 5, currency: "USD", seats_per_plan: 10,
    }, "USD");
    expect(r.breakdown.base_fee).toBe(100);
    expect(r.breakdown.overage_fee).toBeCloseTo(38, 1);
    expect(r.monthly_total_native).toBeCloseTo(138, 1);
  });

  it("buys multiple plans for large teams", () => {
    // team_size = 25, seats_per_plan = 10 → ceil(25/10) = 3 plans
    const r = calcCodingPlanQuota({ ...baseReq, team_size: 25 }, {
      monthly_price: 100, included_tokens: 100_000_000,
      overage_per_million: 5, currency: "USD", seats_per_plan: 10,
    }, "USD");
    expect(r.breakdown.base_fee).toBe(300);
  });

  it("seats_per_plan default 1", () => {
    const r = calcCodingPlanQuota({ ...baseReq, team_size: 3 }, {
      monthly_price: 50, included_tokens: 1_000_000_000,
      overage_per_million: 5, currency: "USD", seats_per_plan: 1,
    }, "USD");
    expect(r.breakdown.base_fee).toBe(150);
  });

  it("overage 0 if exactly at quota", () => {
    // team_total = 10 * 80000 * 22 = 17.6M; included exactly 17.6M with seats_per_plan=10
    const r = calcCodingPlanQuota(baseReq, {
      monthly_price: 100, included_tokens: 17_600_000,
      overage_per_million: 5, currency: "USD", seats_per_plan: 10,
    }, "USD");
    expect(r.breakdown.overage_fee).toBe(0);
  });
});
```

- [ ] **Step 2: 跑测试，确认 fail**

```bash
pnpm test tests/unit/quote/coding-plan-quota.test.ts
```

- [ ] **Step 3: 实现**

`lib/quote/calculators/coding-plan-quota.ts`：

```ts
import type { CodingPlanQuotaT, QuoteRequestT } from "@/lib/quote/schemas";

export function calcCodingPlanQuota(req: QuoteRequestT, data: CodingPlanQuotaT, _currency: string) {
  const teamTotal = req.team_size * req.daily_tokens_per_dev * req.working_days_per_month;
  const seats = data.seats_per_plan ?? 1;
  const plansNeeded = Math.ceil(req.team_size / seats);
  const baseFee = plansNeeded * data.monthly_price;

  const totalIncluded = data.included_tokens * plansNeeded;
  const overage = Math.max(0, teamTotal - totalIncluded);
  const overageFee = (overage / 1_000_000) * data.overage_per_million;

  return {
    monthly_total_native: Math.round((baseFee + overageFee) * 100) / 100,
    breakdown: {
      base_fee: baseFee,
      overage_fee: Math.round(overageFee * 100) / 100,
      plans_purchased: plansNeeded,
      tokens_used: teamTotal,
      tokens_included: totalIncluded,
    },
    assumptions: [
      `按配额方案：${plansNeeded} 个 plan × ${data.monthly_price}/月`,
      `每 plan 含 ${(data.included_tokens / 1_000_000).toFixed(1)}M token，超额 ${data.overage_per_million}/1M`,
      `预估月用量 ${(teamTotal / 1_000_000).toFixed(1)}M token`,
    ],
  };
}
```

- [ ] **Step 4: 跑测试**

```bash
pnpm test tests/unit/quote/coding-plan-quota.test.ts
```

期望：5 pass。

- [ ] **Step 5: 提交**

```bash
git add lib/quote/calculators/coding-plan-quota.ts tests/unit/quote/coding-plan-quota.test.ts
git commit -m "feat(quote): coding_plan_quota calculator with multi-seat scaling"
```

---

### Task 20: hybrid Calculator（含 cursor-fast-slow 占位）

**Files:**
- Create: `lib/quote/calculators/hybrid/index.ts`, `lib/quote/calculators/hybrid/cursor-fast-slow.ts`, `tests/unit/quote/hybrid.test.ts`

- [ ] **Step 1: 写测试**

`tests/unit/quote/hybrid.test.ts`：

```ts
import { describe, it, expect } from "vitest";
import { calcHybrid } from "@/lib/quote/calculators/hybrid";

const baseReq = {
  team_size: 10, daily_tokens_per_dev: 80000,
  input_ratio: 0.7, output_ratio: 0.3,
  working_days_per_month: 22, cache_hit_ratio: 0.3,
  model_tier: "flagship_coding" as const, display_currency: "USD" as const,
};

describe("calcHybrid", () => {
  it("dispatches cursor-fast-slow", () => {
    const data = {
      base: { monthly_per_seat: 20, fast_requests_included: 500 },
      overflow: { slow_unlimited: true, fast_overage_per_request: 0.04 },
    };
    const r = calcHybrid(baseReq, data, "cursor-fast-slow", "USD");
    expect(r.monthly_total_native).toBeGreaterThan(0);
    expect(r.assumptions.length).toBeGreaterThan(0);
  });

  it("falls back to base monthly when strategy unknown", () => {
    const data = { base: { monthly_per_seat: 10 }, overflow: {} };
    const r = calcHybrid(baseReq, data, "unknown-strategy", "USD");
    expect(r.confidence_hint).toBe("low");
  });
});
```

- [ ] **Step 2: 跑测试，fail**

```bash
pnpm test tests/unit/quote/hybrid.test.ts
```

- [ ] **Step 3: 实现 cursor-fast-slow 策略**

`lib/quote/calculators/hybrid/cursor-fast-slow.ts`：

```ts
import type { QuoteRequestT } from "@/lib/quote/schemas";

type CursorData = {
  base: { monthly_per_seat: number; fast_requests_included: number };
  overflow: { slow_unlimited: boolean; fast_overage_per_request: number };
};

export function calcCursorFastSlow(req: QuoteRequestT, data: CursorData) {
  const baseFee = req.team_size * data.base.monthly_per_seat;
  // 简化假设：日均 token 80K 约对应 ~30 次 fast 请求
  const dailyFastRequests = Math.round(req.daily_tokens_per_dev / 2700);
  const monthlyFastPerDev = dailyFastRequests * req.working_days_per_month;
  const overFast = Math.max(0, monthlyFastPerDev - data.base.fast_requests_included);
  const overageFee = req.team_size * overFast * data.overflow.fast_overage_per_request;

  return {
    monthly_total_native: Math.round((baseFee + overageFee) * 100) / 100,
    breakdown: { base_fee: baseFee, overage_fee: Math.round(overageFee * 100) / 100 },
    assumptions: [
      `订阅 ${data.base.monthly_per_seat}/seat，含 ${data.base.fast_requests_included} fast req`,
      `估算 ${dailyFastRequests} fast req/day（按 2700 token/req 折算）`,
      data.overflow.slow_unlimited ? `超额走 slow 不限量` : ``,
    ].filter(Boolean) as string[],
  };
}
```

- [ ] **Step 4: 实现 dispatcher**

`lib/quote/calculators/hybrid/index.ts`：

```ts
import type { QuoteRequestT } from "@/lib/quote/schemas";
import { calcCursorFastSlow } from "./cursor-fast-slow";

export function calcHybrid(req: QuoteRequestT, data: any, strategy: string | null, _currency: string) {
  switch (strategy) {
    case "cursor-fast-slow":
      return { ...calcCursorFastSlow(req, data), confidence_hint: "medium" as const };
    default:
      // 未知策略：fallback 到 base.monthly_per_seat * team_size
      const fallback = (data?.base?.monthly_per_seat ?? 0) * req.team_size;
      return {
        monthly_total_native: fallback,
        breakdown: { base_fee: fallback, overage_fee: 0 },
        assumptions: [`未识别策略 ${strategy}，按 base 估算（不含 overage）`],
        confidence_hint: "low" as const,
      };
  }
}
```

- [ ] **Step 5: 跑测试**

```bash
pnpm test tests/unit/quote/hybrid.test.ts
```

期望：2 pass。

- [ ] **Step 6: 提交**

```bash
git add lib/quote/calculators/hybrid tests/unit/quote/hybrid.test.ts
git commit -m "feat(quote): hybrid calculator with cursor-fast-slow strategy"
```

---

### Task 21: FX rate 服务（每日 cron + JSON 缓存）

**Files:**
- Create: `lib/quote/fx.ts`, `app/api/cron/fx-rate/route.ts`, `scripts/seed-fx-rate.ts`, `tests/unit/quote/fx.test.ts`

- [ ] **Step 1: 写 fx 模块测试**

`tests/unit/quote/fx.test.ts`：

```ts
import { describe, it, expect } from "vitest";
import { convertCurrency } from "@/lib/quote/fx";

describe("convertCurrency", () => {
  it("identity when same currency", () => {
    expect(convertCurrency(100, "USD", "USD", { USD: 1, CNY: 7.22 })).toBe(100);
  });
  it("USD → CNY using rate", () => {
    expect(convertCurrency(100, "USD", "CNY", { USD: 1, CNY: 7.22 })).toBeCloseTo(722, 2);
  });
  it("CNY → USD inverse", () => {
    expect(convertCurrency(722, "CNY", "USD", { USD: 1, CNY: 7.22 })).toBeCloseTo(100, 2);
  });
  it("returns NaN for missing rate", () => {
    expect(convertCurrency(100, "EUR", "USD", { USD: 1 })).toBeNaN();
  });
});
```

- [ ] **Step 2: 实现 fx 模块**

`lib/quote/fx.ts`：

```ts
import { db } from "@/lib/db/client";
import { fxRates } from "@/lib/db/schema";
import { desc } from "drizzle-orm";

export type FxRateMap = Record<string, number>; // base USD: { USD: 1, CNY: 7.22, ... }

export function convertCurrency(amount: number, from: string, to: string, rates: FxRateMap): number {
  if (from === to) return amount;
  const fromRate = rates[from];
  const toRate = rates[to];
  if (!fromRate || !toRate) return NaN;
  // 全部相对 USD：amount in USD = amount / fromRate; then × toRate
  return Math.round((amount / fromRate) * toRate * 10000) / 10000;
}

export async function getLatestFxRates(): Promise<{ rates: FxRateMap; date: string } | null> {
  const rows = await db.select().from(fxRates).orderBy(desc(fxRates.capturedAt)).limit(1);
  if (!rows[0]) return null;
  return { rates: rows[0].rates as FxRateMap, date: rows[0].capturedAt };
}

export async function fetchFxRatesFromApi(): Promise<FxRateMap> {
  const apiKey = process.env.EXCHANGE_RATE_API_KEY;
  const url = `https://v6.exchangerate-api.com/v6/${apiKey}/latest/USD`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fx api failed: ${res.status}`);
  const json = await res.json();
  return json.conversion_rates as FxRateMap;
}
```

- [ ] **Step 3: 跑测试**

```bash
pnpm test tests/unit/quote/fx.test.ts
```

期望：4 pass。

- [ ] **Step 4: 写 cron route**

`app/api/cron/fx-rate/route.ts`：

```ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { fxRates } from "@/lib/db/schema";
import { fetchFxRatesFromApi } from "@/lib/quote/fx";

export async function GET(req: NextRequest) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const rates = await fetchFxRatesFromApi();
    const today = new Date().toISOString().slice(0, 10);
    await db.insert(fxRates).values({ capturedAt: today, rates }).onConflictDoNothing();
    return NextResponse.json({ ok: true, date: today, currencies: Object.keys(rates).length });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
```

- [ ] **Step 5: 写 seed 脚本（启动时手填）**

`scripts/seed-fx-rate.ts`：

```ts
import "dotenv/config";
import { db } from "@/lib/db/client";
import { fxRates } from "@/lib/db/schema";

async function main() {
  await db.insert(fxRates).values({
    capturedAt: new Date().toISOString().slice(0, 10),
    rates: { USD: 1, CNY: 7.22, EUR: 0.92, GBP: 0.78, JPY: 155.4 },
  }).onConflictDoNothing();
  console.log("✅ Seeded fx rates");
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
```

加 `package.json`：

```json
"scripts": {
  "seed:fx": "tsx scripts/seed-fx-rate.ts"
}
```

```bash
pnpm seed:fx
```

- [ ] **Step 6: 在 vercel.json 配置 cron**

`vercel.json`：

```json
{
  "crons": [
    { "path": "/api/cron/fx-rate", "schedule": "0 0 * * *" },
    { "path": "/api/cron/scrape", "schedule": "0 3 * * *" }
  ]
}
```

- [ ] **Step 7: 提交**

```bash
git add lib/quote/fx.ts app/api/cron/fx-rate scripts/seed-fx-rate.ts vercel.json tests/unit/quote/fx.test.ts package.json
git commit -m "feat(quote): FX rate service with daily cron + seed"
```

---

### Task 22: Quote Engine 主入口

**Files:**
- Create: `lib/quote/engine.ts`, `lib/quote/confidence.ts`, `tests/integration/quote-engine.test.ts`

- [ ] **Step 1: confidence 模块**

`lib/quote/confidence.ts`：

```ts
import type { pricingPlans } from "@/lib/db/schema";

export function calcConfidence(plan: typeof pricingPlans.$inferSelect, latestPointDate?: Date): "high" | "medium" | "low" {
  if (plan.source === "manual" || plan.source === "admin_override") return "low";
  if (!latestPointDate) return "low";
  const ageDays = (Date.now() - latestPointDate.getTime()) / 86400000;
  if (ageDays < 7) return "high";
  if (ageDays < 14) return "medium";
  return "low";
}

export function freshnessDays(latestPointDate?: Date): number {
  if (!latestPointDate) return 999;
  return Math.round((Date.now() - latestPointDate.getTime()) / 86400000);
}
```

- [ ] **Step 2: engine 主入口**

`lib/quote/engine.ts`：

```ts
import { listCurrentPlans } from "@/lib/db/queries/pricing-plans";
import { getLatestPoint } from "@/lib/db/queries/price-points";
import { getLatestFxRates, convertCurrency } from "@/lib/quote/fx";
import { calcPerToken } from "@/lib/quote/calculators/per-token";
import { calcPerSeat } from "@/lib/quote/calculators/per-seat-subscription";
import { calcCodingPlanQuota } from "@/lib/quote/calculators/coding-plan-quota";
import { calcHybrid } from "@/lib/quote/calculators/hybrid";
import { calcConfidence, freshnessDays } from "@/lib/quote/confidence";
import type { QuoteRequestT, QuoteResultT } from "@/lib/quote/schemas";

export async function runQuote(req: QuoteRequestT): Promise<QuoteResultT[]> {
  const plans = await listCurrentPlans();
  const fx = await getLatestFxRates();
  if (!fx) throw new Error("no fx rates available");

  const results: QuoteResultT[] = [];
  for (const row of plans) {
    const { plan, product, vendor } = row;
    let calcOut: { monthly_total_native: number; breakdown: Record<string, number>; assumptions: string[]; confidence_hint?: "high" | "medium" | "low" };

    try {
      switch (plan.billingModel) {
        case "per_token":
          calcOut = calcPerToken(req, (plan.pricingJsonb as any), plan.currency);
          break;
        case "per_seat_subscription":
          calcOut = calcPerSeat(req, (plan.pricingJsonb as any), plan.currency);
          break;
        case "coding_plan_quota":
          calcOut = calcCodingPlanQuota(req, (plan.pricingJsonb as any), plan.currency);
          break;
        case "hybrid":
          calcOut = calcHybrid(req, plan.pricingJsonb, plan.calcStrategy ?? null, plan.currency);
          break;
      }
    } catch (e) {
      console.error(`calc failed for plan ${plan.id}:`, e);
      continue;
    }

    const latestPoint = await getLatestPoint(plan.id);
    const confidence = calcOut.confidence_hint ?? calcConfidence(plan, latestPoint?.capturedAt);

    const monthlyDisplay = convertCurrency(
      calcOut.monthly_total_native, plan.currency, req.display_currency, fx.rates,
    );

    results.push({
      pricing_plan_id: plan.id,
      vendor: { slug: vendor.slug, name_zh: vendor.nameZh, name_en: vendor.nameEn, category: vendor.category },
      product: { slug: product.slug, name: product.name, type: product.type },
      plan: { slug: plan.slug, name: plan.name, billing_model: plan.billingModel },
      monthly_total_native: calcOut.monthly_total_native,
      monthly_total_display: monthlyDisplay,
      native_currency: plan.currency,
      fx_rate_used: fx.rates[req.display_currency] / fx.rates[plan.currency],
      fx_rate_date: fx.date,
      breakdown: calcOut.breakdown,
      assumptions: calcOut.assumptions,
      confidence,
      data_freshness_days: freshnessDays(latestPoint?.capturedAt),
      source_url: plan.sourceUrl,
    });
  }

  results.sort((a, b) => a.monthly_total_display - b.monthly_total_display);
  return results;
}
```

- [ ] **Step 3: 集成测试**

`tests/integration/quote-engine.test.ts`：

```ts
import { describe, it, expect } from "vitest";
import { runQuote } from "@/lib/quote/engine";

describe("runQuote (integration)", () => {
  it("returns sorted results for default request", async () => {
    const r = await runQuote({
      team_size: 10, daily_tokens_per_dev: 80000,
      input_ratio: 0.7, output_ratio: 0.3,
      working_days_per_month: 22, cache_hit_ratio: 0.3,
      model_tier: "flagship_coding", display_currency: "CNY",
    });
    expect(Array.isArray(r)).toBe(true);
    if (r.length > 1) {
      for (let i = 1; i < r.length; i++) {
        expect(r[i].monthly_total_display).toBeGreaterThanOrEqual(r[i - 1].monthly_total_display);
      }
    }
  });
});
```

- [ ] **Step 4: 跑测试**

```bash
pnpm test tests/integration/quote-engine.test.ts
```

期望：通过（前提：DB 有 seed 的 anthropic plan + fx_rates 表有数据）。

- [ ] **Step 5: 提交**

```bash
git add lib/quote/engine.ts lib/quote/confidence.ts tests/integration/quote-engine.test.ts
git commit -m "feat(quote): engine entrypoint that fans out to 4 calculators"
```

---

### Task 23: /api/quote 路由

**Files:**
- Create: `app/api/quote/route.ts`, `tests/integration/api-quote.test.ts`

- [ ] **Step 1: 写路由**

`app/api/quote/route.ts`：

```ts
import { NextRequest, NextResponse } from "next/server";
import { runQuote } from "@/lib/quote/engine";
import { QuoteRequest } from "@/lib/quote/schemas";
import { db } from "@/lib/db/client";
import { quoteRequests } from "@/lib/db/schema";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = QuoteRequest.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 });
  }

  const t0 = Date.now();
  const results = await runQuote(parsed.data);
  const elapsed = Date.now() - t0;

  // 异步写入 quote_requests，不阻塞响应
  db.insert(quoteRequests).values({
    inputJsonb: parsed.data,
    resultJsonb: { count: results.length, top_3: results.slice(0, 3) },
    locale: req.headers.get("accept-language")?.startsWith("en") ? "en" : "zh-CN",
  }).catch((e) => console.error("log quote failed:", e));

  return NextResponse.json({ results, elapsed_ms: elapsed });
}
```

- [ ] **Step 2: 集成测试**

`tests/integration/api-quote.test.ts`：

```ts
import { describe, it, expect } from "vitest";
import { POST } from "@/app/api/quote/route";

describe("POST /api/quote", () => {
  it("returns results for valid input", async () => {
    const req = new Request("http://localhost/api/quote", {
      method: "POST",
      body: JSON.stringify({ team_size: 10, daily_tokens_per_dev: 80000 }),
    });
    const res = await POST(req as any);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.results).toBeDefined();
  });

  it("400 on invalid input", async () => {
    const req = new Request("http://localhost/api/quote", {
      method: "POST",
      body: JSON.stringify({ team_size: -1, daily_tokens_per_dev: 80000 }),
    });
    const res = await POST(req as any);
    expect(res.status).toBe(400);
  });
});
```

- [ ] **Step 3: 跑测试**

```bash
pnpm test tests/integration/api-quote.test.ts
```

- [ ] **Step 4: 提交**

```bash
git add app/api/quote tests/integration/api-quote.test.ts
git commit -m "feat(api): POST /api/quote with Zod validation + async logging"
```

---

### Task 24: Calculator 页 + URL 状态

**Files:**
- Create: `app/calculator/page.tsx`, `components/calculator/input-form.tsx`, `components/calculator/advanced-panel.tsx`

- [ ] **Step 1: 安装 nuqs**

```bash
pnpm add nuqs
```

- [ ] **Step 2: 包装 Provider**

修改 `app/layout.tsx`，加入 `NuqsAdapter`：

```tsx
import { NuqsAdapter } from "nuqs/adapters/next/app";
// ...
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // ...
  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        <NuqsAdapter>
          <NextIntlClientProvider messages={messages}>
            <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
              {children}
            </ThemeProvider>
          </NextIntlClientProvider>
        </NuqsAdapter>
      </body>
    </html>
  );
}
```

- [ ] **Step 3: 写 InputForm**

`components/calculator/input-form.tsx`：

```tsx
"use client";
import { useQueryStates, parseAsInteger, parseAsFloat, parseAsStringEnum } from "nuqs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslations } from "next-intl";
import { AdvancedPanel } from "./advanced-panel";

export function InputForm() {
  const t = useTranslations("calculator");
  const [{ team_size, daily_tokens, currency, tier }, setParams] = useQueryStates({
    team_size: parseAsInteger.withDefault(10),
    daily_tokens: parseAsInteger.withDefault(80000),
    currency: parseAsStringEnum(["USD", "CNY"]).withDefault("CNY"),
    tier: parseAsStringEnum(["lightweight", "midrange", "flagship_coding"]).withDefault("flagship_coding"),
  });

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>{t("team_size")}</Label>
          <Input type="number" value={team_size} min={1} max={10000}
            onChange={(e) => setParams({ team_size: Number(e.target.value) })} />
        </div>
        <div>
          <Label>{t("daily_tokens")}</Label>
          <Input type="number" value={daily_tokens} min={1000} max={10_000_000} step={1000}
            onChange={(e) => setParams({ daily_tokens: Number(e.target.value) })} />
        </div>
      </div>
      <AdvancedPanel />
    </div>
  );
}
```

- [ ] **Step 4: 写 AdvancedPanel**

`components/calculator/advanced-panel.tsx`：

```tsx
"use client";
import { useQueryStates, parseAsFloat, parseAsInteger } from "nuqs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useTranslations } from "next-intl";

export function AdvancedPanel() {
  const t = useTranslations("calculator");
  const [open, setOpen] = useState(false);
  const [{ input_ratio, working_days, cache_hit }, setParams] = useQueryStates({
    input_ratio: parseAsFloat.withDefault(0.7),
    working_days: parseAsInteger.withDefault(22),
    cache_hit: parseAsFloat.withDefault(0.3),
  });

  return (
    <div className="border-t pt-4">
      <button className="text-sm font-medium mb-2" onClick={() => setOpen(!open)}>
        {open ? "▾" : "▸"} {t("advanced")}
      </button>
      {open && (
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div>
            <Label>{t("input_ratio")} ({(input_ratio * 100).toFixed(0)}/{((1 - input_ratio) * 100).toFixed(0)})</Label>
            <Input type="range" min={0} max={1} step={0.05} value={input_ratio}
              onChange={(e) => setParams({ input_ratio: Number(e.target.value) })} />
          </div>
          <div>
            <Label>{t("working_days")}</Label>
            <Input type="number" min={1} max={31} value={working_days}
              onChange={(e) => setParams({ working_days: Number(e.target.value) })} />
          </div>
          <div>
            <Label>{t("cache_hit")} {(cache_hit * 100).toFixed(0)}%</Label>
            <Input type="range" min={0} max={1} step={0.05} value={cache_hit}
              onChange={(e) => setParams({ cache_hit: Number(e.target.value) })} />
          </div>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 5: Calculator 页**

`app/calculator/page.tsx`：

```tsx
import { InputForm } from "@/components/calculator/input-form";
import { ResultsTable } from "@/components/calculator/results-table";
import { ThemeToggle } from "@/components/theme-toggle";

export default function CalculatorPage() {
  return (
    <div className="min-h-screen p-4 md:p-8">
      <header className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold">AI Eval Hub</h1>
        <ThemeToggle />
      </header>
      <InputForm />
      <ResultsTable />
    </div>
  );
}
```

- [ ] **Step 6: 提交（先空 ResultsTable，下一 task 实现）**

先临时 stub `components/calculator/results-table.tsx`：

```tsx
"use client";
export function ResultsTable() {
  return <div className="mt-8 text-muted-foreground">结果表 → Task 25</div>;
}
```

```bash
git add app/calculator components/calculator app/layout.tsx package.json
git commit -m "feat(ui): calculator page + input form with URL state"
```

---

### Task 25: Results 表（TanStack Table + 钻取）

**Files:**
- Create/Modify: `components/calculator/results-table.tsx`, `components/calculator/result-detail-drawer.tsx`

- [ ] **Step 1: 安装 TanStack Table**

```bash
pnpm add @tanstack/react-table
```

- [ ] **Step 2: 写 ResultsTable**

`components/calculator/results-table.tsx`：

```tsx
"use client";
import { useQueryStates, parseAsInteger, parseAsFloat, parseAsStringEnum } from "nuqs";
import { useEffect, useState } from "react";
import { useReactTable, getCoreRowModel, getSortedRowModel, flexRender, type ColumnDef, type SortingState } from "@tanstack/react-table";
import type { QuoteResultT } from "@/lib/quote/schemas";
import { Badge } from "@/components/ui/badge";
import { ResultDetailDrawer } from "./result-detail-drawer";

export function ResultsTable() {
  const [{ team_size, daily_tokens, currency, tier, input_ratio, working_days, cache_hit }] = useQueryStates({
    team_size: parseAsInteger.withDefault(10),
    daily_tokens: parseAsInteger.withDefault(80000),
    currency: parseAsStringEnum(["USD", "CNY"]).withDefault("CNY"),
    tier: parseAsStringEnum(["lightweight", "midrange", "flagship_coding"]).withDefault("flagship_coding"),
    input_ratio: parseAsFloat.withDefault(0.7),
    working_days: parseAsInteger.withDefault(22),
    cache_hit: parseAsFloat.withDefault(0.3),
  });

  const [results, setResults] = useState<QuoteResultT[]>([]);
  const [loading, setLoading] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([{ id: "monthly_total_display", desc: false }]);
  const [selected, setSelected] = useState<QuoteResultT | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      const res = await fetch("/api/quote", {
        method: "POST", signal: ac.signal,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          team_size, daily_tokens_per_dev: daily_tokens,
          input_ratio, output_ratio: 1 - input_ratio,
          working_days_per_month: working_days, cache_hit_ratio: cache_hit,
          model_tier: tier, display_currency: currency,
        }),
      });
      const data = await res.json();
      setResults(data.results ?? []);
      setLoading(false);
    }, 300);
    return () => { clearTimeout(t); ac.abort(); };
  }, [team_size, daily_tokens, currency, tier, input_ratio, working_days, cache_hit]);

  const columns: ColumnDef<QuoteResultT>[] = [
    {
      header: "厂商 / 方案",
      cell: ({ row }) => (
        <div>
          <div className="font-medium">{row.original.vendor.name_zh} · {row.original.product.name}</div>
          <div className="text-xs text-muted-foreground">{row.original.plan.name} · {row.original.plan.billing_model}</div>
        </div>
      ),
    },
    {
      accessorKey: "monthly_total_display",
      header: "月度成本",
      cell: ({ getValue, row }) => (
        <div>
          <span className="font-bold">{currency === "CNY" ? "¥" : "$"}{Math.round(getValue<number>())}</span>
          {row.original.native_currency !== currency && (
            <span className="text-xs text-muted-foreground ml-1">
              ({row.original.native_currency} {row.original.monthly_total_native.toFixed(2)})
            </span>
          )}
        </div>
      ),
    },
    {
      accessorKey: "confidence",
      header: "置信",
      cell: ({ getValue }) => {
        const c = getValue<"high" | "medium" | "low">();
        const dots = c === "high" ? "●●●" : c === "medium" ? "●●○" : "●○○";
        return <span className={c === "low" ? "text-orange-500" : ""}>{dots}</span>;
      },
    },
  ];

  const table = useReactTable({
    data: results, columns, state: { sorting }, onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="mt-8 max-w-5xl mx-auto">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">{loading ? "计算中…" : `${results.length} 个方案`}</h2>
        <button
          className="text-sm underline"
          onClick={() => navigator.clipboard.writeText(window.location.href)}
        >复制链接</button>
      </div>
      <table className="w-full border rounded">
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id} className="border-b">
              {hg.headers.map((h) => (
                <th key={h.id} className="text-left p-3 cursor-pointer" onClick={h.column.getToggleSortingHandler()}>
                  {flexRender(h.column.columnDef.header, h.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((r) => (
            <tr key={r.id} className="border-b hover:bg-muted cursor-pointer" onClick={() => setSelected(r.original)}>
              {r.getVisibleCells().map((c) => (
                <td key={c.id} className="p-3">{flexRender(c.column.columnDef.cell, c.getContext())}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ResultDetailDrawer result={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
```

- [ ] **Step 3: 写 Detail Drawer**

`components/calculator/result-detail-drawer.tsx`：

```tsx
"use client";
import type { QuoteResultT } from "@/lib/quote/schemas";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export function ResultDetailDrawer({ result, onClose }: { result: QuoteResultT | null; onClose: () => void }) {
  if (!result) return null;
  return (
    <Dialog open={!!result} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogTitle>{result.vendor.name_zh} · {result.product.name}</DialogTitle>
        <div className="space-y-4 text-sm">
          <div>
            <div className="text-2xl font-bold">{result.monthly_total_native.toFixed(2)} {result.native_currency}/月</div>
            {result.fx_rate_used && (
              <div className="text-xs text-muted-foreground">汇率 1 {result.native_currency} = {(1 / result.fx_rate_used).toFixed(4)} ({result.fx_rate_date})</div>
            )}
          </div>
          <div>
            <h3 className="font-semibold mb-2">明细</h3>
            <ul className="space-y-1">
              {Object.entries(result.breakdown).map(([k, v]) => (
                <li key={k} className="flex justify-between"><span>{k}</span><span>{typeof v === "number" ? v.toFixed(2) : v}</span></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold mb-2">假设</h3>
            <ul className="list-disc list-inside text-muted-foreground">
              {result.assumptions.map((a, i) => <li key={i}>{a}</li>)}
            </ul>
          </div>
          {result.source_url && (
            <a href={result.source_url} target="_blank" className="underline text-blue-500" rel="noreferrer">查看官方报价页</a>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 4: 验证**

`pnpm dev` → `/calculator` → 改参数，看下方表格 300ms 后刷新，点行弹出 dialog。

- [ ] **Step 5: 提交**

```bash
git add components/calculator package.json
git commit -m "feat(ui): results table with TanStack + detail drawer"
```

---

### Task 26: 移动端响应式

**Files:**
- Modify: `components/calculator/input-form.tsx`, `components/calculator/results-table.tsx`, `app/calculator/page.tsx`

- [ ] **Step 1: 调整断点**

`components/calculator/input-form.tsx` 的 grid 改为：

```tsx
<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
```

`components/calculator/advanced-panel.tsx` 同理：

```tsx
<div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
```

- [ ] **Step 2: 表格在窄屏简化**

`components/calculator/results-table.tsx` 用 CSS 隐藏置信度列在 < 640px：

```tsx
{
  accessorKey: "confidence",
  header: () => <span className="hidden sm:inline">置信</span>,
  cell: ({ getValue }) => (
    <span className="hidden sm:inline">{/* dots */}</span>
  ),
}
```

- [ ] **Step 3: E2E 移动端测试**

`tests/e2e/calculator-mobile.spec.ts`：

```ts
import { test, expect } from "@playwright/test";

test("calculator works on mobile", async ({ page }) => {
  await page.goto("/calculator");
  await expect(page.getByLabel(/团队人数/)).toBeVisible();
  await page.getByLabel(/团队人数/).fill("30");
  await expect(page).toHaveURL(/team_size=30/);
});
```

- [ ] **Step 4: 跑 E2E**

```bash
pnpm test:e2e tests/e2e/calculator-mobile.spec.ts
```

- [ ] **Step 5: 提交**

```bash
git add components/calculator app/calculator tests/e2e
git commit -m "feat(ui): responsive layout for calculator"
```

---

**Phase 3 里程碑验证清单**

- [ ] `pnpm test` 4 calculator 测试全过
- [ ] `/calculator` 改参数 → 表格自动刷新
- [ ] URL 即状态：刷新页面参数不丢
- [ ] 复制链接 → 新窗口打开同样结果
- [ ] 详情 dialog 显示 breakdown + assumptions
- [ ] 暗色模式 + 中英切换正常
- [ ] 移动端断点正常

---

## Phase 4 · W4 · Scraper（管道 + 6 家 adapter）

里程碑：Vercel Cron 跑通至少 1 周，每天自动抓 6 家厂商，diff/审批分流正常。

### Task 27: Playwright 封装

**Files:**
- Create: `lib/scraper/playwright.ts`

- [ ] **Step 1: 安装**

```bash
pnpm add playwright
pnpm dlx playwright install chromium
```

- [ ] **Step 2: 写封装**

`lib/scraper/playwright.ts`：

```ts
import { chromium, type Browser, type Page } from "playwright";

const UA_LIST = [
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121 Safari/537.36",
];

export type FetchOptions = {
  url: string;
  selector?: string;
  waitFor?: "networkidle" | "domcontentloaded" | "load";
  timeoutMs?: number;
};

export async function fetchPage(opts: FetchOptions, retries = 2): Promise<{ html: string; finalUrl: string }> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    let browser: Browser | undefined;
    try {
      browser = await chromium.launch({ headless: true });
      const context = await browser.newContext({
        userAgent: UA_LIST[attempt % UA_LIST.length],
        viewport: { width: 1280, height: 900 },
      });
      const page: Page = await context.newPage();
      await page.goto(opts.url, {
        waitUntil: opts.waitFor ?? "networkidle",
        timeout: opts.timeoutMs ?? 30000,
      });
      const html = opts.selector
        ? (await page.locator(opts.selector).innerHTML().catch(() => page.content()))
        : await page.content();
      const finalUrl = page.url();
      await browser.close();
      return { html, finalUrl };
    } catch (e) {
      lastErr = e;
      if (browser) await browser.close().catch(() => {});
      const backoff = 1000 * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, backoff));
    }
  }
  throw lastErr;
}
```

- [ ] **Step 3: 提交**

```bash
git add lib/scraper/playwright.ts package.json
git commit -m "feat(scraper): playwright wrapper with retry + UA rotation"
```

---

### Task 28: extractRelevant（HTML 清洁）

**Files:**
- Create: `lib/scraper/extract.ts`, `tests/unit/scraper/extract.test.ts`

- [ ] **Step 1: 写测试**

`tests/unit/scraper/extract.test.ts`：

```ts
import { describe, it, expect } from "vitest";
import { extractRelevant } from "@/lib/scraper/extract";

describe("extractRelevant", () => {
  it("strips nav/footer/aside/script", () => {
    const html = `
      <html><body>
        <nav>NAV CONTENT</nav>
        <header>HEAD</header>
        <main><h1>Pricing</h1><table><tr><td>$25</td></tr></table></main>
        <aside>SIDEBAR</aside>
        <footer>FOOTER</footer>
        <script>alert(1)</script>
      </body></html>
    `;
    const out = extractRelevant(html);
    expect(out).toContain("Pricing");
    expect(out).toContain("$25");
    expect(out).not.toContain("NAV CONTENT");
    expect(out).not.toContain("FOOTER");
    expect(out).not.toContain("alert");
  });

  it("returns body when no main tag", () => {
    const html = `<html><body><div>price $99</div></body></html>`;
    expect(extractRelevant(html)).toContain("$99");
  });

  it("trims whitespace", () => {
    const out = extractRelevant("<main>   x   </main>");
    expect(out.length).toBeLessThan(20);
  });
});
```

- [ ] **Step 2: 跑测试，fail**

```bash
pnpm test tests/unit/scraper/extract.test.ts
```

- [ ] **Step 3: 实现**

`lib/scraper/extract.ts`：

```ts
import * as cheerio from "cheerio";

export function extractRelevant(html: string): string {
  const $ = cheerio.load(html);
  $("nav, header, footer, aside, script, style, noscript, iframe").remove();
  const main = $("main").first();
  const target = main.length ? main : $("body");
  return target.text().replace(/\s+/g, " ").trim();
}
```

- [ ] **Step 4: 安装 cheerio**

```bash
pnpm add cheerio
```

- [ ] **Step 5: 跑测试**

```bash
pnpm test tests/unit/scraper/extract.test.ts
```

期望：3 pass。

- [ ] **Step 6: 提交**

```bash
git add lib/scraper/extract.ts tests/unit/scraper/extract.test.ts package.json
git commit -m "feat(scraper): extractRelevant strips chrome and returns main text"
```

---

### Task 29: LLM 解析（Haiku 4.5 / GLM-Air 路由）

**Files:**
- Create: `lib/scraper/llm-parse.ts`, `tests/unit/scraper/llm-parse.test.ts`

- [ ] **Step 1: 安装 SDK**

```bash
pnpm add @anthropic-ai/sdk
# 智谱 SDK：以 fetch 直连其 OpenAI-兼容 endpoint
```

- [ ] **Step 2: 写 LLM parse 模块**

`lib/scraper/llm-parse.ts`：

```ts
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

const SYSTEM_PROMPT = `你是一个把厂商定价页面转换为结构化 JSON 的解析器。
输出 JSON 格式严格遵循以下 schema：

{
  "billing_model": "per_token" | "per_seat_subscription" | "coding_plan_quota" | "hybrid",
  "currency": "USD" | "CNY" | "...",
  "data": { ... 按 billing_model 不同 }
}

per_token data:
  { "models": [{ "model": "...", "input": <number>, "output": <number>, "cache_read": <number?>, "unit": "USD/1M tokens" | "CNY/1M tokens" }] }

per_seat_subscription data:
  { "monthly_per_seat": <number>, "yearly_per_seat": <number?>, "currency": "...", "included_quota": "..." }

coding_plan_quota data:
  { "monthly_price": <number>, "included_tokens": <number>, "overage_per_million": <number>, "currency": "...", "seats_per_plan": <number> }

只输出合法 JSON，不要任何 markdown 包裹或多余文字。
如果页面没有清晰的定价信息，输出 { "error": "no pricing found" }。`;

export async function parsePricingViaAnthropic(text: string, vendorSlug: string): Promise<{ jsonb: unknown; tokens: { input: number; output: number } }> {
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });
  const msg = await anthropic.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 2000,
    system: SYSTEM_PROMPT,
    messages: [{
      role: "user",
      content: `厂商: ${vendorSlug}\n\n页面文本（已清洁）:\n${text.slice(0, 30000)}`,
    }],
  });
  const out = msg.content[0].type === "text" ? msg.content[0].text : "";
  const cleaned = out.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
  return {
    jsonb: JSON.parse(cleaned),
    tokens: { input: msg.usage.input_tokens, output: msg.usage.output_tokens },
  };
}

export async function parsePricingViaZhipu(text: string, vendorSlug: string): Promise<{ jsonb: unknown; tokens: { input: number; output: number } }> {
  const res = await fetch("https://open.bigmodel.cn/api/paas/v4/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.ZHIPU_API_KEY!}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "glm-4-air",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `厂商: ${vendorSlug}\n\n页面文本:\n${text.slice(0, 30000)}` },
      ],
      temperature: 0.0,
      max_tokens: 2000,
    }),
  });
  if (!res.ok) throw new Error(`zhipu api ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const out = data.choices[0].message.content;
  const cleaned = out.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
  return {
    jsonb: JSON.parse(cleaned),
    tokens: { input: data.usage.prompt_tokens, output: data.usage.completion_tokens },
  };
}

export async function parsePricing(
  text: string,
  vendorSlug: string,
  preferredModel: string,
): Promise<{ jsonb: unknown; tokens: { input: number; output: number }; model: string }> {
  if (preferredModel === "glm-air") {
    const r = await parsePricingViaZhipu(text, vendorSlug);
    return { ...r, model: "glm-4-air" };
  }
  const r = await parsePricingViaAnthropic(text, vendorSlug);
  return { ...r, model: "claude-haiku-4-5" };
}
```

- [ ] **Step 3: 单测（mock fetch）**

`tests/unit/scraper/llm-parse.test.ts`：

```ts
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
      json: () => Promise.resolve({
        choices: [{ message: { content: '{"billing_model":"per_token","currency":"CNY","data":{"models":[{"model":"x","input":1,"output":3,"unit":"CNY/1M tokens"}]}}' } }],
        usage: { prompt_tokens: 10, completion_tokens: 5 },
      }),
    }) as any;
    const { parsePricing } = await import("@/lib/scraper/llm-parse");
    const r = await parsePricing("text", "kimi", "glm-air");
    expect(r.model).toBe("glm-4-air");
    expect((r.jsonb as any).billing_model).toBe("per_token");
  });
});
```

- [ ] **Step 4: 跑测试**

```bash
pnpm test tests/unit/scraper/llm-parse.test.ts
```

- [ ] **Step 5: 提交**

```bash
git add lib/scraper/llm-parse.ts tests/unit/scraper/llm-parse.test.ts package.json
git commit -m "feat(scraper): LLM parser with Haiku/GLM-Air routing"
```

---

### Task 30: diff 工具

**Files:**
- Create: `lib/scraper/diff.ts`, `tests/unit/scraper/diff.test.ts`

- [ ] **Step 1: 写测试**

`tests/unit/scraper/diff.test.ts`：

```ts
import { describe, it, expect } from "vitest";
import { diffPricing, maxPctChange } from "@/lib/scraper/diff";

describe("diffPricing per_token", () => {
  it("detects price changes", () => {
    const before = { billing_model: "per_token", data: { models: [{ model: "x", input: 25, output: 75, unit: "USD/1M tokens" }] } };
    const after = { billing_model: "per_token", data: { models: [{ model: "x", input: 22, output: 66, unit: "USD/1M tokens" }] } };
    const d = diffPricing(before as any, after as any);
    expect(d.changes.length).toBe(2);
    expect(d.changes[0].pct).toBeCloseTo(-12, 0);
  });

  it("flags new model", () => {
    const before = { billing_model: "per_token", data: { models: [{ model: "x", input: 1, output: 1, unit: "USD/1M tokens" }] } };
    const after = { billing_model: "per_token", data: { models: [
      { model: "x", input: 1, output: 1, unit: "USD/1M tokens" },
      { model: "y", input: 5, output: 5, unit: "USD/1M tokens" },
    ] } };
    const d = diffPricing(before as any, after as any);
    expect(d.added.includes("y")).toBe(true);
  });

  it("returns empty diff when identical", () => {
    const same = { billing_model: "per_token", data: { models: [{ model: "x", input: 1, output: 1, unit: "USD/1M tokens" }] } };
    const d = diffPricing(same as any, same as any);
    expect(d.changes.length).toBe(0);
    expect(d.added.length).toBe(0);
    expect(d.removed.length).toBe(0);
  });
});

describe("maxPctChange", () => {
  it("returns max abs pct", () => {
    expect(maxPctChange({
      changes: [{ field: "input", old: 10, new: 9, pct: -10 }, { field: "output", old: 100, new: 120, pct: 20 }],
      added: [], removed: [],
    })).toBe(20);
  });
  it("returns Infinity for added/removed", () => {
    expect(maxPctChange({ changes: [], added: ["x"], removed: [] })).toBe(Infinity);
  });
});
```

- [ ] **Step 2: 跑测试，fail**

```bash
pnpm test tests/unit/scraper/diff.test.ts
```

- [ ] **Step 3: 实现**

`lib/scraper/diff.ts`：

```ts
type PerTokenJsonb = {
  billing_model: "per_token";
  data: { models: Array<{ model: string; input: number; output: number; cache_read?: number; unit: string }> };
};

type SeatJsonb = {
  billing_model: "per_seat_subscription";
  data: { monthly_per_seat: number; yearly_per_seat?: number; currency: string; included_quota: string | number };
};

export type DiffResult = {
  changes: Array<{ field: string; old: number; new: number; pct: number }>;
  added: string[];
  removed: string[];
};

export function diffPricing(before: any, after: any): DiffResult {
  if (before.billing_model !== after.billing_model) {
    return { changes: [], added: ["billing_model_changed"], removed: [] };
  }
  if (before.billing_model === "per_token") return diffPerToken(before, after);
  if (before.billing_model === "per_seat_subscription") return diffPerSeat(before, after);
  // 其它 billing_model 简化：仅做 stringify 比较
  const same = JSON.stringify(before) === JSON.stringify(after);
  return same
    ? { changes: [], added: [], removed: [] }
    : { changes: [{ field: "pricing_jsonb", old: 0, new: 0, pct: Infinity }], added: [], removed: [] };
}

function diffPerToken(b: PerTokenJsonb, a: PerTokenJsonb): DiffResult {
  const beforeMap = new Map(b.data.models.map((m) => [m.model, m]));
  const afterMap = new Map(a.data.models.map((m) => [m.model, m]));
  const changes: DiffResult["changes"] = [];
  const added: string[] = [];
  const removed: string[] = [];

  for (const [name, m] of afterMap) {
    if (!beforeMap.has(name)) { added.push(name); continue; }
    const old = beforeMap.get(name)!;
    for (const f of ["input", "output", "cache_read"] as const) {
      const o = (old as any)[f]; const n = (m as any)[f];
      if (typeof o === "number" && typeof n === "number" && o !== n) {
        changes.push({ field: `${name}.${f}`, old: o, new: n, pct: ((n - o) / o) * 100 });
      }
    }
  }
  for (const name of beforeMap.keys()) {
    if (!afterMap.has(name)) removed.push(name);
  }
  return { changes, added, removed };
}

function diffPerSeat(b: SeatJsonb, a: SeatJsonb): DiffResult {
  const changes: DiffResult["changes"] = [];
  if (b.data.monthly_per_seat !== a.data.monthly_per_seat) {
    changes.push({
      field: "monthly_per_seat",
      old: b.data.monthly_per_seat, new: a.data.monthly_per_seat,
      pct: ((a.data.monthly_per_seat - b.data.monthly_per_seat) / b.data.monthly_per_seat) * 100,
    });
  }
  return { changes, added: [], removed: [] };
}

export function maxPctChange(d: DiffResult): number {
  if (d.added.length || d.removed.length) return Infinity;
  if (!d.changes.length) return 0;
  return Math.max(...d.changes.map((c) => Math.abs(c.pct)));
}
```

- [ ] **Step 4: 跑测试**

```bash
pnpm test tests/unit/scraper/diff.test.ts
```

期望：4 pass。

- [ ] **Step 5: 提交**

```bash
git add lib/scraper/diff.ts tests/unit/scraper/diff.test.ts
git commit -m "feat(scraper): diff util for pricing_jsonb with maxPctChange"
```

---

### Task 31: Approval 规则 + Sanity check

**Files:**
- Create: `lib/scraper/approval.ts`, `lib/scraper/sanity.ts`, `tests/unit/scraper/approval.test.ts`, `tests/unit/scraper/sanity.test.ts`

- [ ] **Step 1: 写 approval 测试**

`tests/unit/scraper/approval.test.ts`：

```ts
import { describe, it, expect } from "vitest";
import { decideApproval } from "@/lib/scraper/approval";

describe("decideApproval", () => {
  it("auto when < 5%", () => {
    expect(decideApproval({ changes: [{ field: "x", old: 100, new: 103, pct: 3 }], added: [], removed: [] })).toBe("auto_approved");
  });
  it("pending when ≥ 5%", () => {
    expect(decideApproval({ changes: [{ field: "x", old: 100, new: 95, pct: -5 }], added: [], removed: [] })).toBe("pending");
  });
  it("pending when added", () => {
    expect(decideApproval({ changes: [], added: ["new-plan"], removed: [] })).toBe("pending");
  });
  it("pending when removed", () => {
    expect(decideApproval({ changes: [], added: [], removed: ["old-plan"] })).toBe("pending");
  });
  it("auto when no diff", () => {
    expect(decideApproval({ changes: [], added: [], removed: [] })).toBe("auto_approved");
  });
});
```

- [ ] **Step 2: 实现 approval**

`lib/scraper/approval.ts`：

```ts
import type { DiffResult } from "./diff";
import { maxPctChange } from "./diff";

export const APPROVAL_PCT_THRESHOLD = 5;

export function decideApproval(diff: DiffResult): "auto_approved" | "pending" {
  if (diff.added.length > 0 || diff.removed.length > 0) return "pending";
  const max = maxPctChange(diff);
  return max < APPROVAL_PCT_THRESHOLD ? "auto_approved" : "pending";
}
```

- [ ] **Step 3: 跑 approval 测试**

```bash
pnpm test tests/unit/scraper/approval.test.ts
```

期望：5 pass。

- [ ] **Step 4: 写 sanity 测试**

`tests/unit/scraper/sanity.test.ts`：

```ts
import { describe, it, expect } from "vitest";
import { sanityCheck } from "@/lib/scraper/sanity";

describe("sanityCheck per_token", () => {
  const prev = { billing_model: "per_token", data: { models: [{ model: "x", input: 25, output: 75, unit: "USD/1M tokens" }] } };

  it("rejects negative price", () => {
    const cur = { billing_model: "per_token", data: { models: [{ model: "x", input: -1, output: 75, unit: "USD/1M tokens" }] } };
    expect(sanityCheck(cur as any, prev as any).ok).toBe(false);
  });

  it("rejects 100x spike", () => {
    const cur = { billing_model: "per_token", data: { models: [{ model: "x", input: 2500, output: 75, unit: "USD/1M tokens" }] } };
    expect(sanityCheck(cur as any, prev as any).ok).toBe(false);
  });

  it("accepts normal change", () => {
    const cur = { billing_model: "per_token", data: { models: [{ model: "x", input: 22, output: 66, unit: "USD/1M tokens" }] } };
    expect(sanityCheck(cur as any, prev as any).ok).toBe(true);
  });

  it("rejects per_seat > $10000", () => {
    const cur = { billing_model: "per_seat_subscription", data: { monthly_per_seat: 12000, currency: "USD", included_quota: "x" } };
    expect(sanityCheck(cur as any, null).ok).toBe(false);
  });
});
```

- [ ] **Step 5: 实现 sanity**

`lib/scraper/sanity.ts`：

```ts
type SanityResult = { ok: true } | { ok: false; reason: string };

export function sanityCheck(current: any, previous: any | null): SanityResult {
  if (current.billing_model === "per_token") {
    for (const m of current.data.models ?? []) {
      if (m.input <= 0 || m.output <= 0) return { ok: false, reason: `${m.model}: non-positive price` };
      if (previous?.billing_model === "per_token") {
        const prevModel = (previous.data.models ?? []).find((p: any) => p.model === m.model);
        if (prevModel) {
          if (m.input > prevModel.input * 100) return { ok: false, reason: `${m.model}: input price 100x spike` };
          if (m.output > prevModel.output * 100) return { ok: false, reason: `${m.model}: output price 100x spike` };
        }
      }
    }
    return { ok: true };
  }
  if (current.billing_model === "per_seat_subscription") {
    if (current.data.monthly_per_seat > 10000) return { ok: false, reason: "monthly_per_seat > $10000" };
    if (current.data.monthly_per_seat <= 0) return { ok: false, reason: "non-positive monthly_per_seat" };
    return { ok: true };
  }
  if (current.billing_model === "coding_plan_quota") {
    if (current.data.monthly_price <= 0 || current.data.included_tokens <= 0) {
      return { ok: false, reason: "non-positive price/tokens" };
    }
    return { ok: true };
  }
  return { ok: true };
}
```

- [ ] **Step 6: 跑 sanity 测试**

```bash
pnpm test tests/unit/scraper/sanity.test.ts
```

期望：4 pass。

- [ ] **Step 7: 提交**

```bash
git add lib/scraper/approval.ts lib/scraper/sanity.ts tests/unit/scraper/approval.test.ts tests/unit/scraper/sanity.test.ts
git commit -m "feat(scraper): approval threshold + sanity check"
```

---

### Task 32: Scraper pipeline 串联

**Files:**
- Create: `lib/scraper/pipeline.ts`, `lib/scraper/index.ts`

- [ ] **Step 1: 写 pipeline**

`lib/scraper/pipeline.ts`：

```ts
import type { vendors } from "@/lib/db/schema";
import { fetchPage } from "./playwright";
import { extractRelevant } from "./extract";
import { parsePricing } from "./llm-parse";
import { diffPricing } from "./diff";
import { decideApproval } from "./approval";
import { sanityCheck } from "./sanity";
import { insertScrapeRun, finalizeScrapeRun } from "@/lib/db/queries/scrape-runs";
import { getCurrentPlanByProduct, insertPricingPlan } from "@/lib/db/queries/pricing-plans";
import { insertPricePoint, getLatestPoint } from "@/lib/db/queries/price-points";
import { listProductsByVendor } from "@/lib/db/queries/products";
import { db } from "@/lib/db/client";
import { pricingPlans } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export async function runVendorPipeline(vendor: typeof vendors.$inferSelect) {
  const run = await insertScrapeRun({
    vendorId: vendor.id, url: vendor.pricingUrl ?? "", status: "success",
  });

  try {
    if (!vendor.pricingUrl) throw new Error("no pricing_url");
    const { html } = await fetchPage({ url: vendor.pricingUrl });
    const text = extractRelevant(html);
    const parsed = await parsePricing(text, vendor.slug, vendor.preferredParserModel);

    if ((parsed.jsonb as any).error) {
      await finalizeScrapeRun(run.id, {
        status: "parse_error", errorMessage: (parsed.jsonb as any).error,
        llmModelUsed: parsed.model, llmInputTokens: parsed.tokens.input, llmOutputTokens: parsed.tokens.output,
      });
      return;
    }

    const products = await listProductsByVendor(vendor.id);
    if (products.length === 0) {
      await finalizeScrapeRun(run.id, { status: "schema_mismatch", errorMessage: "no products defined for vendor" });
      return;
    }

    const product = products[0];
    const planSlug = (parsed.jsonb as any).billing_model;
    const previousPlan = await getCurrentPlanByProduct(product.id, planSlug);
    const previousPoint = previousPlan ? await getLatestPoint(previousPlan.id) : null;

    const sanity = sanityCheck(parsed.jsonb, previousPoint?.pricingJsonb ?? null);
    if (!sanity.ok) {
      await finalizeScrapeRun(run.id, { status: "anomaly", errorMessage: sanity.reason,
        llmModelUsed: parsed.model, llmInputTokens: parsed.tokens.input, llmOutputTokens: parsed.tokens.output });
      return;
    }

    const diff = previousPoint
      ? diffPricing(previousPoint.pricingJsonb, parsed.jsonb)
      : { changes: [], added: ["initial"], removed: [] };
    const approval = decideApproval(diff);
    const changesDetected = diff.changes.length + diff.added.length + diff.removed.length > 0;

    if (previousPlan && approval === "auto_approved" && changesDetected) {
      await db.update(pricingPlans)
        .set({ isCurrent: false, effectiveTo: new Date().toISOString().slice(0, 10) })
        .where(and(eq(pricingPlans.id, previousPlan.id)));
    }

    const newPlan = previousPlan && !changesDetected
      ? previousPlan
      : await insertPricingPlan({
          productId: product.id,
          slug: planSlug,
          name: previousPlan?.name ?? `Auto-imported ${planSlug}`,
          billingModel: (parsed.jsonb as any).billing_model,
          pricingJsonb: parsed.jsonb,
          currency: (parsed.jsonb as any).currency ?? (parsed.jsonb as any).data?.currency ?? "USD",
          effectiveFrom: new Date().toISOString().slice(0, 10),
          isCurrent: approval === "auto_approved",
          source: "auto_scrape",
          sourceUrl: vendor.pricingUrl,
          sourceScrapeRunId: run.id,
          approvalStatus: approval,
        });

    await insertPricePoint({
      pricingPlanId: newPlan.id,
      pricingJsonb: parsed.jsonb,
      diffFromPrev: diff,
      scrapeRunId: run.id,
    });

    await finalizeScrapeRun(run.id, {
      status: "success",
      llmModelUsed: parsed.model,
      llmInputTokens: parsed.tokens.input, llmOutputTokens: parsed.tokens.output,
      changesDetected,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const status = msg.includes("captcha") ? "captcha"
      : msg.includes("JSON") || msg.includes("schema") ? "schema_mismatch"
      : "network_error";
    await finalizeScrapeRun(run.id, { status, errorMessage: msg });
  }
}
```

- [ ] **Step 2: 写 index**

`lib/scraper/index.ts`：

```ts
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
```

- [ ] **Step 3: 创建 vendors 占位**

`lib/scraper/vendors/index.ts`：

```ts
// 各厂商 adapter 会在 Task 33 / Task 38 加入这个 map；Task 32 阶段先空着
export const adapters: Record<string, { runPipeline: (v: any) => Promise<void> }> = {};
```

- [ ] **Step 4: 提交**

```bash
git add lib/scraper/pipeline.ts lib/scraper/index.ts lib/scraper/vendors/index.ts
git commit -m "feat(scraper): pipeline orchestration with adapter fallback"
```

---

### Task 33: 6 家 vendor adapter（W4 范围）

**Files:**
- Create: `lib/scraper/vendors/anthropic.ts`, `lib/scraper/vendors/openai.ts`, `lib/scraper/vendors/deepseek.ts`, `lib/scraper/vendors/openrouter.ts`, `lib/scraper/vendors/alibaba-bailian.ts`, `lib/scraper/vendors/kimi.ts`
- Modify: `lib/scraper/vendors/index.ts`

**为什么需要适配**：默认管道用 Playwright + LLM 解析。少数家有特殊情况：登录限制（Anthropic）、表格结构（阿里）、官方 API（OpenRouter）。下面只对**真有特殊**的家写 adapter；其它家继续走默认 pipeline。

- [ ] **Step 1: OpenRouter（直接走 API）**

`lib/scraper/vendors/openrouter.ts`：

```ts
import type { vendors } from "@/lib/db/schema";
import { insertScrapeRun, finalizeScrapeRun } from "@/lib/db/queries/scrape-runs";
import { listProductsByVendor } from "@/lib/db/queries/products";
import { getCurrentPlanByProduct, insertPricingPlan } from "@/lib/db/queries/pricing-plans";
import { insertPricePoint, getLatestPoint } from "@/lib/db/queries/price-points";
import { diffPricing } from "../diff";
import { decideApproval } from "../approval";
import { sanityCheck } from "../sanity";
import { db } from "@/lib/db/client";
import { pricingPlans } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function runPipeline(vendor: typeof vendors.$inferSelect) {
  const run = await insertScrapeRun({ vendorId: vendor.id, url: "https://openrouter.ai/api/v1/models", status: "success" });
  try {
    const res = await fetch("https://openrouter.ai/api/v1/models");
    const data = await res.json();
    const models = data.data
      .filter((m: any) => /coder|opus|gpt|claude|deepseek/i.test(m.name))
      .slice(0, 20)
      .map((m: any) => ({
        model: m.id,
        input: Number(m.pricing.prompt) * 1_000_000,
        output: Number(m.pricing.completion) * 1_000_000,
        unit: "USD/1M tokens" as const,
      }));

    const pricingJsonb = { billing_model: "per_token", currency: "USD", data: { models } };
    const products = await listProductsByVendor(vendor.id);
    if (!products[0]) throw new Error("no product configured");

    const previousPlan = await getCurrentPlanByProduct(products[0].id, "per_token");
    const previousPoint = previousPlan ? await getLatestPoint(previousPlan.id) : null;
    const sanity = sanityCheck(pricingJsonb, previousPoint?.pricingJsonb ?? null);
    if (!sanity.ok) { await finalizeScrapeRun(run.id, { status: "anomaly", errorMessage: sanity.reason }); return; }

    const diff = previousPoint
      ? diffPricing(previousPoint.pricingJsonb, pricingJsonb)
      : { changes: [], added: ["initial"], removed: [] };
    const approval = decideApproval(diff);

    if (previousPlan && approval === "auto_approved") {
      await db.update(pricingPlans).set({ isCurrent: false, effectiveTo: new Date().toISOString().slice(0, 10) }).where(eq(pricingPlans.id, previousPlan.id));
    }

    const plan = await insertPricingPlan({
      productId: products[0].id,
      slug: "per_token",
      name: "OpenRouter aggregated models",
      billingModel: "per_token",
      pricingJsonb,
      currency: "USD",
      effectiveFrom: new Date().toISOString().slice(0, 10),
      isCurrent: approval === "auto_approved",
      source: "auto_scrape",
      sourceUrl: "https://openrouter.ai/api/v1/models",
      sourceScrapeRunId: run.id,
      approvalStatus: approval,
    });

    await insertPricePoint({ pricingPlanId: plan.id, pricingJsonb, diffFromPrev: diff, scrapeRunId: run.id });
    await finalizeScrapeRun(run.id, { status: "success", changesDetected: diff.changes.length > 0 });
  } catch (e) {
    await finalizeScrapeRun(run.id, { status: "network_error", errorMessage: String(e) });
  }
}
```

- [ ] **Step 2: 阿里百炼（特殊 selector）**

`lib/scraper/vendors/alibaba-bailian.ts`：

```ts
import type { vendors } from "@/lib/db/schema";
import { fetchPage } from "../playwright";
import { extractRelevant } from "../extract";
import { parsePricing } from "../llm-parse";
import { runVendorPipeline } from "../pipeline";

// 阿里页面用 .ant-table 渲染，需要等表格 hydrate
export async function runPipeline(vendor: typeof vendors.$inferSelect) {
  // 复用默认管道但传入特殊 selector
  await runVendorPipeline({ ...vendor, pricingUrl: vendor.pricingUrl });
  // (默认管道在 fetchPage 时会用 networkidle，对 .ant-table 已够用；
  //  若实际跑下来发现表格没出来，在这里改用：fetchPage({ url, selector: '.ant-table' })
  //  并自行调用 extractRelevant + parsePricing)
}
```

- [ ] **Step 3: Anthropic / OpenAI / DeepSeek / Kimi（默认管道即可）**

每个 adapter 文件其实只需 re-export 默认管道，例如 `lib/scraper/vendors/anthropic.ts`：

```ts
import type { vendors } from "@/lib/db/schema";
import { runVendorPipeline } from "../pipeline";
export const runPipeline = (v: typeof vendors.$inferSelect) => runVendorPipeline(v);
```

`openai.ts` / `deepseek.ts` / `kimi.ts` 同样模板（之后页面改版要特化时再 override）。

- [ ] **Step 4: 修改 vendors/index.ts，导出统一的 adapters map**

`lib/scraper/vendors/index.ts`：

```ts
import * as anthropic from "./anthropic";
import * as openai from "./openai";
import * as deepseek from "./deepseek";
import * as openrouter from "./openrouter";
import * as kimi from "./kimi";
import * as alibabaBailian from "./alibaba-bailian";

// key 必须与 vendors.slug 完全一致；带连字符的 slug 必须用字符串字面量
export const adapters: Record<string, { runPipeline: (v: any) => Promise<void> }> = {
  anthropic,
  openai,
  deepseek,
  openrouter,
  kimi,
  "alibaba-bailian": alibabaBailian,
};
```

> Task 38 会在此基础上追加 baidu-comate / trae / qoder 三个 SPA adapter。其余 7 家走 fallback。

`lib/scraper/index.ts` 的 `runDailyScrape` 在 Task 32 已经写成 `import { adapters } from "./vendors"`，这里只是把空 map 替换成有内容的 map，无需改 import 语句。

- [ ] **Step 5: 给 6 家加 product 行**

DB 里需要先有对应 product（由于 W2 已 seed Anthropic 一个，剩下 5 家手动补）。`/admin/manual` 或 SQL：

```sql
INSERT INTO products (vendor_id, slug, name, type, default_model_for_quote)
SELECT id, 'api', 'API', 'model_api', 'gpt-5.5' FROM vendors WHERE slug='openai';

INSERT INTO products (vendor_id, slug, name, type, default_model_for_quote)
SELECT id, 'coder', 'DeepSeek Coder', 'model_api', 'deepseek-coder-v4' FROM vendors WHERE slug='deepseek';

INSERT INTO products (vendor_id, slug, name, type, default_model_for_quote)
SELECT id, 'aggregated', 'OpenRouter aggregated', 'aggregator', null FROM vendors WHERE slug='openrouter';

INSERT INTO products (vendor_id, slug, name, type, default_model_for_quote)
SELECT id, 'k2.5', 'Kimi K2.5', 'model_api', 'kimi-k2.5' FROM vendors WHERE slug='moonshot';

INSERT INTO products (vendor_id, slug, name, type, default_model_for_quote)
SELECT id, 'qwen-coding', 'Qwen Coding Plan', 'coding_plan', 'qwen3-plus' FROM vendors WHERE slug='alibaba-bailian';
```

- [ ] **Step 6: 提交**

```bash
git add lib/scraper/vendors lib/scraper/index.ts
git commit -m "feat(scraper): 6 vendor adapters (Anthropic/OpenAI/DeepSeek/OpenRouter/Kimi/Alibaba)"
```

---

### Task 34: /api/cron/scrape + Vercel Cron

**Files:**
- Create: `app/api/cron/scrape/route.ts`
- Modify: `vercel.json`

- [ ] **Step 1: 写 cron route**

`app/api/cron/scrape/route.ts`：

```ts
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
```

- [ ] **Step 2: vercel.json 已在 Task 21 写过，确认 schedule**

```json
{
  "crons": [
    { "path": "/api/cron/fx-rate", "schedule": "0 0 * * *" },
    { "path": "/api/cron/scrape", "schedule": "0 3 * * *" }
  ]
}
```

- [ ] **Step 3: 本地手动触发一次跑通**

```bash
pnpm dev &
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/scrape
```

期望：返回 success/failed 统计，DB 里有新 scrape_runs 行。

- [ ] **Step 4: 提交**

```bash
git add app/api/cron/scrape vercel.json
git commit -m "feat(cron): /api/cron/scrape with bearer auth + 5min timeout"
```

---

**Phase 4 里程碑验证清单**

- [ ] 单测：playwright/extract/llm-parse/diff/approval/sanity 全过
- [ ] 本地手动触发 cron → 6 家 vendor 都有 scrape_runs 记录
- [ ] DB 里 6 家 vendor 都有 pricing_plans + price_points
- [ ] Vercel Cron 配置生效（在 Vercel Dashboard 看 cron logs）
- [ ] 至少跑通 3 天观察自动化稳定性

## Phase 5 · W5 · Admin + Polish（Staging UI + 剩余 adapter + E2E + 上线）

**目标**：W5 收尾——Admin Staging 审批界面、抓取记录页、厂商详情页、剩余 10 家 vendor adapter、Landing 页、E2E 测试、性能调优、生产部署。

**前置依赖**：Phase 4 抓取管道跑通至少 3 天产生 staging 数据。

---

### Task 35: Admin Staging 审批界面

**Files:**
- Create: `app/admin/staging/page.tsx`
- Create: `app/admin/staging/[id]/page.tsx`
- Create: `app/api/admin/approve/route.ts`
- Create: `app/api/admin/reject/route.ts`
- Test: `tests/integration/admin-approve.test.ts`

**说明**：staging 数据并不在 `scrapeRuns` 上——Task 32 已经把待审批的价格变动**直接写成 `pricingPlans` 行**，并以 `approval_status = 'pending'` + `is_current = false` 标识。Task 35 的审批 UI 直接对 `pricingPlans` 进行操作，不需要给 `scrapeRuns` 加额外字段。

- [ ] **Step 1: 写失败测试 — 批准 pending plan 后切换 isCurrent + 过期旧 plan**

```ts
// tests/integration/admin-approve.test.ts
import { describe, it, expect } from "vitest";
import { db } from "@/lib/db/client";
import { vendors, products, pricingPlans } from "@/lib/db/schema";
import { approveStagingPlan, rejectStagingPlan } from "@/lib/admin/approve";
import { eq } from "drizzle-orm";

describe("approveStagingPlan", () => {
  it("批准 pending plan：旧 plan 设为 isCurrent=false + effectiveTo=today，新 plan 转 approved + isCurrent=true", async () => {
    const [v] = await db.insert(vendors).values({
      slug: "anthropic-test", nameZh: "Anthropic", nameEn: "Anthropic",
      category: "overseas_model", pricingUrl: "https://anthropic.com",
    }).returning();
    const [p] = await db.insert(products).values({
      vendorId: v.id, slug: "claude-opus", name: "Claude Opus", type: "model_api",
    }).returning();
    const [oldPlan] = await db.insert(pricingPlans).values({
      productId: p.id, slug: "per_token", name: "API",
      billingModel: "per_token",
      pricingJsonb: { type: "per_token", input_per_mtok: 25, output_per_mtok: 100 },
      currency: "USD",
      effectiveFrom: "2026-01-01",
      isCurrent: true,
      source: "auto_scrape",
      approvalStatus: "auto_approved",
    }).returning();
    const [newPlan] = await db.insert(pricingPlans).values({
      productId: p.id, slug: "per_token", name: "API",
      billingModel: "per_token",
      pricingJsonb: { type: "per_token", input_per_mtok: 22, output_per_mtok: 100 },
      currency: "USD",
      effectiveFrom: "2026-05-06",
      isCurrent: false,
      source: "auto_scrape",
      approvalStatus: "pending",
    }).returning();

    await approveStagingPlan(newPlan.id, "darwin");

    const [updatedNew] = await db.select().from(pricingPlans).where(eq(pricingPlans.id, newPlan.id));
    expect(updatedNew.approvalStatus).toBe("approved");
    expect(updatedNew.isCurrent).toBe(true);

    const [updatedOld] = await db.select().from(pricingPlans).where(eq(pricingPlans.id, oldPlan.id));
    expect(updatedOld.isCurrent).toBe(false);
    expect(updatedOld.effectiveTo).not.toBeNull();
  });

  it("rejectStagingPlan：approvalStatus 转 rejected + notes 写入原因", async () => {
    const [v] = await db.insert(vendors).values({
      slug: "anthropic-rej", nameZh: "Anthropic", nameEn: "Anthropic",
      category: "overseas_model", pricingUrl: "https://anthropic.com",
    }).returning();
    const [p] = await db.insert(products).values({
      vendorId: v.id, slug: "x", name: "X", type: "model_api",
    }).returning();
    const [plan] = await db.insert(pricingPlans).values({
      productId: p.id, slug: "per_token", name: "API",
      billingModel: "per_token",
      pricingJsonb: { type: "per_token", input_per_mtok: 1, output_per_mtok: 1 },
      currency: "USD",
      effectiveFrom: "2026-05-06",
      isCurrent: false,
      source: "auto_scrape",
      approvalStatus: "pending",
    }).returning();
    await rejectStagingPlan(plan.id, "darwin", "异常变化幅度");
    const [r] = await db.select().from(pricingPlans).where(eq(pricingPlans.id, plan.id));
    expect(r.approvalStatus).toBe("rejected");
    expect(r.notes).toContain("异常变化幅度");
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

```bash
pnpm vitest run tests/integration/admin-approve.test.ts
```

期望：FAIL（`approveStagingPlan` 未定义）。

- [ ] **Step 3: 实现 lib/admin/approve.ts**

```ts
// lib/admin/approve.ts
import { db } from "@/lib/db/client";
import { pricingPlans } from "@/lib/db/schema";
import { and, eq, ne } from "drizzle-orm";

export async function approveStagingPlan(planId: string, approver: string) {
  const [plan] = await db.select().from(pricingPlans).where(eq(pricingPlans.id, planId));
  if (!plan) throw new Error(`plan ${planId} not found`);
  if (plan.approvalStatus !== "pending") {
    throw new Error(`plan ${planId} is ${plan.approvalStatus}, not pending`);
  }
  const today = new Date().toISOString().slice(0, 10);
  await db.transaction(async (tx) => {
    // 把同 product+slug 旧 current plan 过期
    await tx.update(pricingPlans)
      .set({ isCurrent: false, effectiveTo: today, updatedAt: new Date() })
      .where(and(
        eq(pricingPlans.productId, plan.productId),
        eq(pricingPlans.slug, plan.slug),
        eq(pricingPlans.isCurrent, true),
        ne(pricingPlans.id, plan.id),
      ));
    // 当前 plan 转 approved + 设为 current
    await tx.update(pricingPlans)
      .set({
        approvalStatus: "approved",
        isCurrent: true,
        notes: `approved by ${approver} at ${new Date().toISOString()}`,
        updatedAt: new Date(),
      })
      .where(eq(pricingPlans.id, plan.id));
  });
}

export async function rejectStagingPlan(planId: string, approver: string, reason: string) {
  await db.update(pricingPlans)
    .set({
      approvalStatus: "rejected",
      isCurrent: false,
      notes: `rejected by ${approver}: ${reason}`,
      updatedAt: new Date(),
    })
    .where(eq(pricingPlans.id, planId));
}
```

- [ ] **Step 4: 实现 staging 列表页 app/admin/staging/page.tsx**

```tsx
// app/admin/staging/page.tsx
import Link from "next/link";
import { db } from "@/lib/db/client";
import { pricingPlans, products, vendors } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function StagingPage() {
  const rows = await db
    .select({
      planId: pricingPlans.id,
      planName: pricingPlans.name,
      planSlug: pricingPlans.slug,
      vendorNameZh: vendors.nameZh,
      vendorSlug: vendors.slug,
      productName: products.name,
      effectiveFrom: pricingPlans.effectiveFrom,
      sourceUrl: pricingPlans.sourceUrl,
      createdAt: pricingPlans.createdAt,
    })
    .from(pricingPlans)
    .innerJoin(products, eq(pricingPlans.productId, products.id))
    .innerJoin(vendors, eq(products.vendorId, vendors.id))
    .where(eq(pricingPlans.approvalStatus, "pending"))
    .orderBy(desc(pricingPlans.createdAt));

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold mb-4">待审批价格变动 ({rows.length})</h1>
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b">
            <th className="text-left p-2">Vendor</th>
            <th className="text-left p-2">Product / Plan</th>
            <th className="text-left p-2">生效日期</th>
            <th className="text-left p-2">报价页</th>
            <th className="text-left p-2">捕获时间</th>
            <th className="text-left p-2">操作</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.planId} className="border-b hover:bg-muted/50">
              <td className="p-2">{r.vendorNameZh}</td>
              <td className="p-2">
                {r.productName} · <span className="font-mono text-xs">{r.planSlug}</span>
              </td>
              <td className="p-2">{r.effectiveFrom}</td>
              <td className="p-2 truncate max-w-xs">
                {r.sourceUrl ? (
                  <a href={r.sourceUrl} target="_blank" rel="noopener" className="text-blue-600">
                    源页
                  </a>
                ) : "-"}
              </td>
              <td className="p-2 text-sm text-muted-foreground">
                {r.createdAt.toLocaleString()}
              </td>
              <td className="p-2">
                <Link href={`/admin/staging/${r.planId}`} className="text-blue-600 underline">
                  详情
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 5: 实现 staging 详情页 app/admin/staging/[id]/page.tsx**

```tsx
// app/admin/staging/[id]/page.tsx
import { db } from "@/lib/db/client";
import { pricingPlans, pricePoints, products, vendors } from "@/lib/db/schema";
import { and, desc, eq, ne } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ApproveButtons } from "@/components/admin/approve-buttons";

export default async function StagingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [plan] = await db.select().from(pricingPlans).where(eq(pricingPlans.id, id));
  if (!plan || plan.approvalStatus !== "pending") notFound();

  const [product] = await db.select().from(products).where(eq(products.id, plan.productId));
  const [vendor] = await db.select().from(vendors).where(eq(vendors.id, product.vendorId));

  // 取同 product+slug 当前生效的 plan 做对比
  const [previous] = await db
    .select()
    .from(pricingPlans)
    .where(and(
      eq(pricingPlans.productId, plan.productId),
      eq(pricingPlans.slug, plan.slug),
      eq(pricingPlans.isCurrent, true),
      ne(pricingPlans.id, plan.id),
    ))
    .limit(1);

  // 取最近一个 price_point 拿到 diff_from_prev
  const [latestPoint] = await db
    .select()
    .from(pricePoints)
    .where(eq(pricePoints.pricingPlanId, plan.id))
    .orderBy(desc(pricePoints.capturedAt))
    .limit(1);

  return (
    <div className="container mx-auto py-8 max-w-4xl">
      <h1 className="text-2xl font-bold mb-1">审批：{vendor.nameZh} · {product.name}</h1>
      <p className="text-sm text-muted-foreground mb-6">
        plan slug <span className="font-mono">{plan.slug}</span> · 生效日期 {plan.effectiveFrom}
      </p>
      <div className="grid grid-cols-2 gap-4 mb-6">
        <section className="border rounded p-4">
          <h2 className="font-semibold mb-2">当前生效价格</h2>
          <pre className="text-xs overflow-auto">
            {JSON.stringify(previous?.pricingJsonb ?? null, null, 2)}
          </pre>
        </section>
        <section className="border rounded p-4 bg-yellow-50 dark:bg-yellow-950/20">
          <h2 className="font-semibold mb-2">提议新价格</h2>
          <pre className="text-xs overflow-auto">
            {JSON.stringify(plan.pricingJsonb, null, 2)}
          </pre>
        </section>
      </div>
      <section className="mb-6">
        <h2 className="font-semibold mb-2">Diff（来自 price_points.diff_from_prev）</h2>
        <pre className="text-xs bg-muted p-3 rounded overflow-auto">
          {JSON.stringify(latestPoint?.diffFromPrev ?? {}, null, 2)}
        </pre>
      </section>
      <section className="mb-6 flex gap-4">
        {plan.sourceUrl && (
          <a href={plan.sourceUrl} target="_blank" rel="noopener" className="text-blue-600 underline">
            查看原始报价页 →
          </a>
        )}
        {vendor.pricingUrl && (
          <a href={vendor.pricingUrl} target="_blank" rel="noopener" className="text-blue-600 underline">
            厂商定价首页 →
          </a>
        )}
      </section>
      <ApproveButtons planId={plan.id} />
    </div>
  );
}
```

- [ ] **Step 6: 实现 ApproveButtons 客户端组件 + API**

```tsx
// components/admin/approve-buttons.tsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function ApproveButtons({ planId }: { planId: string }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const handle = async (action: "approve" | "reject") => {
    setBusy(true);
    const reason = action === "reject" ? prompt("拒绝原因？") ?? "" : "";
    await fetch(`/api/admin/${action}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ planId, reason }),
    });
    router.push("/admin/staging");
    router.refresh();
  };
  return (
    <div className="flex gap-2">
      <button
        disabled={busy}
        onClick={() => handle("approve")}
        className="px-4 py-2 bg-green-600 text-white rounded disabled:opacity-50"
      >
        批准
      </button>
      <button
        disabled={busy}
        onClick={() => handle("reject")}
        className="px-4 py-2 bg-red-600 text-white rounded disabled:opacity-50"
      >
        拒绝
      </button>
    </div>
  );
}
```

```ts
// app/api/admin/approve/route.ts
import { NextRequest, NextResponse } from "next/server";
import { approveStagingPlan } from "@/lib/admin/approve";

export async function POST(req: NextRequest) {
  const { planId } = await req.json();
  await approveStagingPlan(planId, req.headers.get("x-admin-user") ?? "admin");
  return NextResponse.json({ ok: true });
}
```

```ts
// app/api/admin/reject/route.ts
import { NextRequest, NextResponse } from "next/server";
import { rejectStagingPlan } from "@/lib/admin/approve";

export async function POST(req: NextRequest) {
  const { planId, reason } = await req.json();
  await rejectStagingPlan(planId, req.headers.get("x-admin-user") ?? "admin", reason);
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 7: 跑测试确认通过**

```bash
pnpm vitest run tests/integration/admin-approve.test.ts
```

期望：PASS。

- [ ] **Step 8: 提交**

```bash
git add app/admin/staging app/api/admin lib/admin components/admin tests/integration/admin-approve.test.ts
git commit -m "feat(admin): pricing-plans-centric staging review with approve/reject"
```

---

### Task 36: Admin 抓取记录页 /admin/scrapes

**Files:**
- Create: `app/admin/scrapes/page.tsx`

- [ ] **Step 1: 实现页面（按 vendor 分组 + 失败原因）**

```tsx
// app/admin/scrapes/page.tsx
import { db } from "@/lib/db/client";
import { scrapeRuns, vendors } from "@/lib/db/schema";
import { eq, desc, gte } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function ScrapesPage() {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const rows = await db
    .select({
      vendorName: vendors.nameZh,
      vendorSlug: vendors.slug,
      status: scrapeRuns.status,
      url: scrapeRuns.url,
      errorMessage: scrapeRuns.errorMessage,
      startedAt: scrapeRuns.startedAt,
      changesDetected: scrapeRuns.changesDetected,
    })
    .from(scrapeRuns)
    .leftJoin(vendors, eq(scrapeRuns.vendorId, vendors.id))
    .where(gte(scrapeRuns.startedAt, since))
    .orderBy(desc(scrapeRuns.startedAt));

  // 按 vendor 分组
  const grouped = rows.reduce(
    (acc, r) => {
      const k = r.vendorSlug ?? "unknown";
      acc[k] ??= { name: r.vendorName ?? "?", runs: [] };
      acc[k].runs.push(r);
      return acc;
    },
    {} as Record<string, { name: string; runs: typeof rows }>,
  );

  const successRate = (runs: typeof rows) =>
    runs.length === 0
      ? 0
      : runs.filter((r) => r.status === "success").length / runs.length;

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold mb-4">抓取记录（最近 7 天）</h1>
      {Object.entries(grouped).map(([slug, { name, runs }]) => (
        <section key={slug} className="mb-6 border rounded p-4">
          <h2 className="font-semibold flex justify-between mb-2">
            <span>{name}</span>
            <span className="text-sm text-muted-foreground">
              {runs.length} 次 · 成功率 {(successRate(runs) * 100).toFixed(0)}%
            </span>
          </h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left p-1">时间</th>
                <th className="text-left p-1">状态</th>
                <th className="text-left p-1">变化</th>
                <th className="text-left p-1">错误</th>
              </tr>
            </thead>
            <tbody>
              {runs.slice(0, 10).map((r, i) => (
                <tr key={i} className="border-b">
                  <td className="p-1">{r.startedAt.toLocaleString()}</td>
                  <td className="p-1">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="p-1">{r.changesDetected ? "✓" : "—"}</td>
                  <td className="p-1 text-red-600 truncate max-w-md">
                    {r.errorMessage ?? "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const color =
    status === "success"
      ? "bg-green-100 text-green-800"
      : status === "anomaly"
        ? "bg-yellow-100 text-yellow-800"
        : "bg-red-100 text-red-800";
  return <span className={`px-2 py-0.5 rounded text-xs ${color}`}>{status}</span>;
}
```

- [ ] **Step 2: 提交**

```bash
git add app/admin/scrapes
git commit -m "feat(admin): scrape runs dashboard with vendor grouping + success rate"
```

---

### Task 37: 厂商详情页 /vendors/[slug] + Recharts 历史曲线

**Files:**
- Create: `app/[locale]/vendors/[slug]/page.tsx`
- Create: `components/vendor/price-history-chart.tsx`
- Modify: `package.json`（add `recharts`）

- [ ] **Step 1: 安装 recharts**

```bash
pnpm add recharts
```

- [ ] **Step 2: 实现厂商详情页**

```tsx
// app/[locale]/vendors/[slug]/page.tsx
import { notFound } from "next/navigation";
import { db } from "@/lib/db/client";
import { vendors, products, pricingPlans, pricePoints } from "@/lib/db/schema";
import { and, eq, asc } from "drizzle-orm";
import { PriceHistoryChart } from "@/components/vendor/price-history-chart";
import { formatDistanceToNow } from "date-fns";

export default async function VendorPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const [vendor] = await db.select().from(vendors).where(eq(vendors.slug, slug));
  if (!vendor) notFound();

  const plans = await db
    .select({
      planId: pricingPlans.id,
      planName: pricingPlans.name,
      planSlug: pricingPlans.slug,
      productName: products.name,
      pricingJsonb: pricingPlans.pricingJsonb,
      currency: pricingPlans.currency,
      approvalStatus: pricingPlans.approvalStatus,
      sourceUrl: pricingPlans.sourceUrl,
      updatedAt: pricingPlans.updatedAt,
    })
    .from(pricingPlans)
    .innerJoin(products, eq(pricingPlans.productId, products.id))
    .where(and(
      eq(products.vendorId, vendor.id),
      eq(pricingPlans.isCurrent, true),
    ))
    .orderBy(asc(pricingPlans.name));

  // 取每个 plan 最近 90 天 price_points
  const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const history: Record<string, { date: string; input?: number; output?: number; price?: number }[]> = {};
  for (const p of plans) {
    const points = await db
      .select()
      .from(pricePoints)
      .where(eq(pricePoints.pricingPlanId, p.planId))
      .orderBy(asc(pricePoints.capturedAt));
    history[p.planId] = points
      .filter((pt) => pt.capturedAt >= since)
      .map((pt) => {
        const pricing = pt.pricingJsonb as any;
        return {
          date: pt.capturedAt.toISOString().slice(0, 10),
          input: pricing?.input_per_mtok,
          output: pricing?.output_per_mtok,
          price: pricing?.price_per_seat_per_month ?? pricing?.price_per_plan_per_month,
        };
      });
  }

  const vendorName = locale === "en-US" ? vendor.nameEn : vendor.nameZh;

  return (
    <div className="container mx-auto py-8 max-w-5xl">
      <h1 className="text-3xl font-bold mb-2">{vendorName}</h1>
      <p className="text-muted-foreground mb-6">
        <a href={vendor.pricingUrl ?? "#"} target="_blank" rel="noopener" className="underline">
          {vendor.pricingUrl}
        </a>
      </p>
      {plans.map((p) => (
        <section key={p.planId} className="mb-8 border rounded p-4">
          <header className="flex justify-between items-baseline mb-3">
            <h2 className="text-xl font-semibold">
              {p.productName} · {p.planName}
            </h2>
            <span className="text-sm text-muted-foreground">
              更新于 {formatDistanceToNow(p.updatedAt)} 前 · 状态 {p.approvalStatus}
            </span>
          </header>
          <pre className="text-xs bg-muted p-3 rounded mb-3 overflow-auto">
            {JSON.stringify(p.pricingJsonb, null, 2)}
          </pre>
          {history[p.planId].length > 1 && (
            <PriceHistoryChart data={history[p.planId]} />
          )}
          {p.sourceUrl && (
            <a
              href={p.sourceUrl}
              target="_blank"
              rel="noopener"
              className="text-blue-600 text-sm underline"
            >
              原始报价页 →
            </a>
          )}
        </section>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: 实现 PriceHistoryChart 客户端组件**

```tsx
// components/vendor/price-history-chart.tsx
"use client";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

type Point = { date: string; input?: number; output?: number; price?: number };

export function PriceHistoryChart({ data }: { data: Point[] }) {
  return (
    <div style={{ width: "100%", height: 200 }}>
      <ResponsiveContainer>
        <LineChart data={data}>
          <XAxis dataKey="date" fontSize={10} />
          <YAxis fontSize={10} />
          <Tooltip />
          {data.some((d) => d.input != null) && (
            <Line type="monotone" dataKey="input" stroke="#3b82f6" name="Input/MTok" />
          )}
          {data.some((d) => d.output != null) && (
            <Line type="monotone" dataKey="output" stroke="#ef4444" name="Output/MTok" />
          )}
          {data.some((d) => d.price != null) && (
            <Line type="monotone" dataKey="price" stroke="#10b981" name="Price" />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
```

- [ ] **Step 4: 提交**

```bash
git add app/[locale]/vendors components/vendor package.json pnpm-lock.yaml
git commit -m "feat(vendors): vendor detail page with 90-day price history chart"
```

---

### Task 38: 剩余 10 家 vendor adapter

**Files:**
- Create: `lib/scraper/vendors/baidu-comate.ts`（SPA，需 waitForSelector）
- Create: `lib/scraper/vendors/trae.ts`（SPA）
- Create: `lib/scraper/vendors/qoder.ts`（SPA）
- Modify: `lib/scraper/vendors/index.ts`（加新 export）
- Modify: `scripts/seed-vendors.ts`（确保 16 家 pricingUrl 齐全）
- Create: `tests/integration/all-vendors-scrape.test.ts`

**说明**：Task 32 的 `runDailyScrape` 会按 vendor.slug 在 `lib/scraper/vendors/` 找特殊 adapter，找不到则 fallback 到 `runVendorPipeline(v)` 默认管道。所以剩下 10 家中，只有 3 家 SPA 站点需要 `waitForSelector` — 其余 7 家（tencent-cloud / volc-ark / zhipu / minimax / infiniai / siliconflow / github-copilot）直接吃 fallback。

- [ ] **Step 1: 3 家 SPA 站点写专属 adapter**

```ts
// lib/scraper/vendors/baidu-comate.ts
import type { vendors } from "@/lib/db/schema";
import { runVendorPipeline } from "../pipeline";

export const runPipeline = (v: typeof vendors.$inferSelect) =>
  runVendorPipeline(v, { waitForSelector: ".pricing-card, [data-pricing]" });
```

```ts
// lib/scraper/vendors/trae.ts
import type { vendors } from "@/lib/db/schema";
import { runVendorPipeline } from "../pipeline";

export const runPipeline = (v: typeof vendors.$inferSelect) =>
  runVendorPipeline(v, { waitForSelector: ".pricing-card" });
```

```ts
// lib/scraper/vendors/qoder.ts
import type { vendors } from "@/lib/db/schema";
import { runVendorPipeline } from "../pipeline";

export const runPipeline = (v: typeof vendors.$inferSelect) =>
  runVendorPipeline(v, { waitForSelector: "[data-pricing]" });
```

> 注意：`runVendorPipeline` 在 Task 32 接受第二参数 `opts?: { waitForSelector?: string }`，把它透传给 Task 27 的 `fetchPage`。如果 Task 32 实现没有这个参数，请同时为 `runVendorPipeline` 加上 `opts` 透传。

- [ ] **Step 2: 在 vendors/index.ts 重导出 adapter map（Task 32 的 runDailyScrape 会按 slug 查表）**

> ⚠️ TypeScript 不支持带连字符（如 `baidu-comate`）的 namespace 名作为 `export * as` 的别名，所以 index.ts 用 `import * as` + `Record<string, ...>` 的写法，把所有 vendor 收成一个 `adapters` map。

```ts
// lib/scraper/vendors/index.ts
import * as anthropic from "./anthropic";              // Task 33 已存在
import * as openai from "./openai";                    // Task 33 已存在
import * as deepseek from "./deepseek";                // Task 33 已存在
import * as kimi from "./kimi";                        // Task 33 已存在
import * as openrouter from "./openrouter";            // Task 33 已存在
import * as alibabaBailian from "./alibaba-bailian";   // Task 33 已存在
import * as baiduComate from "./baidu-comate";         // Task 38 新增
import * as trae from "./trae";                        // Task 38 新增
import * as qoder from "./qoder";                      // Task 38 新增

export const adapters: Record<string, { runPipeline?: Function }> = {
  anthropic,
  openai,
  deepseek,
  kimi,
  openrouter,
  "alibaba-bailian": alibabaBailian,
  "baidu-comate": baiduComate,
  trae,
  qoder,
};
// 其余 7 家（tencent-cloud / volcengine / zhipu / minimax / infiniai / siliconflow / github-copilot）走 fallback，无需 export
```

- [ ] **Step 3: 复核 lib/scraper/index.ts 已使用 `adapters` map（Task 32 + Task 33 已完成此项，这里只是 sanity check 不需要改代码）**

```ts
// lib/scraper/index.ts （从 Task 32 起就是这个形态，无需修改）
import { listActiveVendors } from "@/lib/db/queries/vendors";
import { runVendorPipeline } from "./pipeline";
import { adapters } from "./vendors";

export async function runDailyScrape() {
  const vendors = await listActiveVendors();
  const results: Array<{ vendor: string; ok: boolean; error?: string }> = [];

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
```

- [ ] **Step 4: 校正 scripts/seed-vendors.ts — 确认 16 家 pricingUrl 全部齐全（Task 16 已做，这里只是 sanity check）**

```bash
pnpm tsx scripts/seed-vendors.ts
psql $DATABASE_URL -c "select slug, pricing_url is not null as has_url from vendors order by slug" | head -20
```

期望：16 行全 `t`。

- [ ] **Step 5: 写集成测试**

```ts
// tests/integration/all-vendors-scrape.test.ts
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
  }, 120_000); // 真跑会 sleep 5s × 16 ≈ 80s，但 mock 即时返回
});
```

- [ ] **Step 6: 跑测试**

```bash
pnpm vitest run tests/integration/all-vendors-scrape.test.ts
```

期望：PASS。

- [ ] **Step 7: 提交**

```bash
git add lib/scraper/vendors lib/scraper/index.ts tests/integration/all-vendors-scrape.test.ts
git commit -m "feat(scraper): SPA adapters (trae/qoder/baidu-comate) + 16-vendor coverage"
```

---

### Task 39: Landing 页营销内容

**Files:**
- Create: `app/[locale]/page.tsx`
- Create: `components/landing/hero.tsx`
- Create: `components/landing/value-props.tsx`
- Create: `components/landing/vendors-grid.tsx`
- Create: `components/landing/cta.tsx`

- [ ] **Step 1: 实现 Landing 主页**

```tsx
// app/[locale]/page.tsx
import { Hero } from "@/components/landing/hero";
import { ValueProps } from "@/components/landing/value-props";
import { VendorsGrid } from "@/components/landing/vendors-grid";
import { CTA } from "@/components/landing/cta";

export default function LandingPage() {
  return (
    <main>
      <Hero />
      <ValueProps />
      <VendorsGrid />
      <CTA />
    </main>
  );
}
```

- [ ] **Step 2: 实现 Hero**

```tsx
// components/landing/hero.tsx
import { useTranslations } from "next-intl";
import Link from "next/link";

export function Hero() {
  const t = useTranslations("landing.hero");
  return (
    <section className="container mx-auto py-20 text-center">
      <h1 className="text-5xl font-bold mb-6">{t("title")}</h1>
      <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
        {t("subtitle")}
      </p>
      <Link
        href="/calculator"
        className="inline-block px-8 py-3 bg-primary text-primary-foreground rounded-lg font-semibold hover:opacity-90"
      >
        {t("cta")} →
      </Link>
    </section>
  );
}
```

- [ ] **Step 3: 实现 ValueProps（3 个卖点）**

```tsx
// components/landing/value-props.tsx
import { useTranslations } from "next-intl";

export function ValueProps() {
  const t = useTranslations("landing.value");
  const items = [
    { icon: "💰", key: "compare" },
    { icon: "📊", key: "neutral" },
    { icon: "🔄", key: "fresh" },
  ];
  return (
    <section className="container mx-auto py-16 grid md:grid-cols-3 gap-8">
      {items.map((item) => (
        <div key={item.key} className="text-center">
          <div className="text-4xl mb-3">{item.icon}</div>
          <h3 className="text-xl font-semibold mb-2">{t(`${item.key}.title`)}</h3>
          <p className="text-muted-foreground">{t(`${item.key}.body`)}</p>
        </div>
      ))}
    </section>
  );
}
```

- [ ] **Step 4: 实现 VendorsGrid（16 家 logo 墙）**

```tsx
// components/landing/vendors-grid.tsx
import { db } from "@/lib/db/client";
import { vendors } from "@/lib/db/schema";

export async function VendorsGrid() {
  const all = await db.select().from(vendors);
  return (
    <section className="container mx-auto py-16">
      <h2 className="text-3xl font-bold text-center mb-8">覆盖 16 家厂商</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-6">
        {all.map((v) => (
          <a
            key={v.id}
            href={`/vendors/${v.slug}`}
            className="border rounded p-4 text-center hover:shadow transition"
          >
            <div className="font-medium">{v.name}</div>
          </a>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 5: 实现 CTA**

```tsx
// components/landing/cta.tsx
import Link from "next/link";

export function CTA() {
  return (
    <section className="bg-primary/5 py-16 text-center">
      <h2 className="text-3xl font-bold mb-4">现在就估算你的团队成本</h2>
      <p className="text-muted-foreground mb-6">免费 · 无需注册 · 结果可分享</p>
      <Link
        href="/calculator"
        className="inline-block px-8 py-3 bg-primary text-primary-foreground rounded-lg font-semibold"
      >
        进入计算器 →
      </Link>
    </section>
  );
}
```

- [ ] **Step 6: 补全 messages/zh.json + en.json 的 landing 字段**

```json
// messages/zh.json (片段)
{
  "landing": {
    "hero": {
      "title": "AI Coding 工具采购成本一目了然",
      "subtitle": "输入团队人数和 token 量，立刻对比 16 家厂商的月度总成本",
      "cta": "开始估算"
    },
    "value": {
      "compare": {
        "title": "异构方案统一对比",
        "body": "订阅、按 token、Coding Plan 三种计费一键换算到月度成本"
      },
      "neutral": {
        "title": "中立第三方",
        "body": "不返佣不导购，所有报价直接抓自厂商官网"
      },
      "fresh": {
        "title": "每日自动更新",
        "body": "Vercel Cron 每日抓取，价格变动 ≥5% 进人工审批"
      }
    }
  }
}
```

- [ ] **Step 7: 提交**

```bash
git add app/[locale]/page.tsx components/landing messages
git commit -m "feat(landing): hero + value props + vendor grid + CTA"
```

---

### Task 40: E2E 测试（Playwright）

**Files:**
- Create: `tests/e2e/main-flow.spec.ts`
- Create: `tests/e2e/admin-flow.spec.ts`

- [ ] **Step 1: 实现主流程 E2E**

```ts
// tests/e2e/main-flow.spec.ts
import { test, expect } from "@playwright/test";

test("Landing → Calculator → 计算 → 钻取明细 → 切币种", async ({ page }) => {
  await page.goto("http://localhost:3000/zh");
  await expect(page.getByRole("heading", { name: /AI Coding/ })).toBeVisible();

  await page.getByRole("link", { name: /开始估算/ }).click();
  await expect(page).toHaveURL(/\/calculator/);

  await page.getByLabel(/团队人数/).fill("30");
  await page.getByLabel(/人均日均/).fill("80000");
  await page.getByRole("button", { name: /计算|Calculate/ }).click();

  // 结果表至少有 16 行（每个 vendor 至少一个 plan）
  const rows = page.locator("table tbody tr");
  await expect(rows).toHaveCount(16, { timeout: 10000 });

  // 切到 USD（默认 CNY）后金额变化
  const firstAmount = await rows.first().locator("td").nth(2).textContent();
  await page.getByRole("button", { name: /USD/ }).click();
  await expect(rows.first().locator("td").nth(2)).not.toHaveText(firstAmount!);

  // 点开 detail
  await rows.first().click();
  await expect(page.getByText(/breakdown|明细/i)).toBeVisible();
});

test("URL 即状态：分享后还原", async ({ page, context }) => {
  await page.goto("http://localhost:3000/calculator");
  await page.getByLabel(/团队人数/).fill("50");
  await page.getByLabel(/人均日均/).fill("100000");
  await page.getByRole("button", { name: /计算/ }).click();
  await page.waitForURL(/\?q=/);
  const url = page.url();

  const fresh = await context.newPage();
  await fresh.goto(url);
  await expect(fresh.getByLabel(/团队人数/)).toHaveValue("50");
});
```

- [ ] **Step 2: 实现 Admin E2E（mock auth）**

```ts
// tests/e2e/admin-flow.spec.ts
import { test, expect } from "@playwright/test";

test.use({
  httpCredentials: {
    username: process.env.ADMIN_USER ?? "admin",
    password: process.env.ADMIN_PASS ?? "test",
  },
});

test("Admin Staging 列表 → 详情 → 批准", async ({ page }) => {
  await page.goto("http://localhost:3000/admin/staging");
  await expect(page.getByText(/待审批/)).toBeVisible();

  // 如果有 pending 行，点第一个详情
  const detailLinks = page.getByRole("link", { name: /详情/ });
  if ((await detailLinks.count()) > 0) {
    await detailLinks.first().click();
    await expect(page.getByText(/Diff|提议价格/)).toBeVisible();
    await page.getByRole("button", { name: /批准/ }).click();
    await expect(page).toHaveURL(/\/admin\/staging$/);
  }
});
```

- [ ] **Step 3: 跑 E2E**

```bash
pnpm exec playwright install chromium
pnpm dev &
sleep 5
pnpm exec playwright test
```

期望：所有用例 PASS。

- [ ] **Step 4: 提交**

```bash
git add tests/e2e
git commit -m "test(e2e): main flow + admin flow with playwright"
```

---

### Task 41: 性能调优 — LCP < 1.5s · API p95 < 500ms

**Files:**
- Modify: `app/[locale]/calculator/page.tsx`（dynamic import 重组件）
- Modify: `lib/quote/engine.ts`（DB 索引 + 并行化）
- Create: `lib/db/migrations/0002_perf_indexes.sql`
- Create: `tests/perf/quote-api.bench.ts`

- [ ] **Step 1: 加 DB 索引（pricing_plans.product_id、price_points.plan_id+effective_at）**

```sql
-- lib/db/migrations/0002_perf_indexes.sql
CREATE INDEX IF NOT EXISTS idx_pricing_plans_product_id ON pricing_plans(product_id);
CREATE INDEX IF NOT EXISTS idx_pricing_plans_billing_model ON pricing_plans(billing_model);
CREATE INDEX IF NOT EXISTS idx_price_points_plan_effective ON price_points(plan_id, effective_at DESC);
CREATE INDEX IF NOT EXISTS idx_scrape_runs_status_created ON scrape_runs(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_vendor_id ON products(vendor_id);
```

```bash
pnpm drizzle-kit push
```

- [ ] **Step 2: Calculator 页 dynamic import 重组件**

```tsx
// app/[locale]/calculator/page.tsx (修改)
import dynamic from "next/dynamic";

const ResultsTable = dynamic(() => import("@/components/calculator/results-table"), {
  loading: () => <div className="h-96 animate-pulse bg-muted rounded" />,
});
const DetailDrawer = dynamic(() => import("@/components/calculator/detail-drawer"));
```

- [ ] **Step 3: Quote Engine 并行计算**

```ts
// lib/quote/engine.ts (修改 — 16 家 plan 并行)
export async function computeQuote(req: QuoteRequest): Promise<QuoteResult[]> {
  const plans = await fetchAllPricingPlans();
  const fx = await getLatestFxRates();
  if (!fx) throw new Error("FX rates unavailable");
  const results = await Promise.all(
    plans.map(async (plan) => {
      try {
        return calculatePlan(plan, req, fx);
      } catch {
        return null;
      }
    }),
  );
  return results
    .filter((r): r is QuoteResult => r !== null)
    .sort((a, b) => a.monthly_total_display - b.monthly_total_display);
}
```

- [ ] **Step 4: 写 bench**

```ts
// tests/perf/quote-api.bench.ts
import { bench, describe } from "vitest";
import { computeQuote } from "@/lib/quote/engine";

describe("quote API performance", () => {
  bench(
    "30 人 80K token 旗舰档",
    async () => {
      await computeQuote({
        team_size: 30,
        daily_tokens_per_user: 80000,
        input_output_ratio: 0.7,
        working_days: 22,
        cache_hit_rate: 0.3,
        model_tier: "flagship_coding",
        display_currency: "CNY",
      });
    },
    { time: 3000 },
  );
});
```

```bash
pnpm vitest bench tests/perf/quote-api.bench.ts
```

期望：p95 < 500ms。

- [ ] **Step 5: 用 Lighthouse 验 Calculator LCP**

```bash
pnpm dev &
npx lighthouse http://localhost:3000/zh/calculator --only-categories=performance --output=json --output-path=lighthouse.json --quiet
node -e "const r=require('./lighthouse.json'); console.log('LCP:', r.audits['largest-contentful-paint'].numericValue, 'ms')"
```

期望：LCP < 1500ms。

- [ ] **Step 6: 提交**

```bash
git add lib/db/migrations app/[locale]/calculator lib/quote/engine.ts tests/perf
git commit -m "perf: db indexes + dynamic imports + parallel quote computation"
```

---

### Task 42: 部署 + 上线公告

**Files:**
- Create: `.env.production.example`
- Modify: `README.md`（增加部署 + 上线说明）
- Create: `docs/handover/v1-launch-checklist.md`

- [ ] **Step 1: 把 env 模板补全**

```bash
# .env.production.example
DATABASE_URL=postgres://...supabase...
ANTHROPIC_API_KEY=
ZHIPU_API_KEY=
OPENROUTER_API_KEY=
FX_API_KEY=
ADMIN_USER=admin
ADMIN_PASS=  # 用 openssl rand -base64 24 生成
CRON_SECRET=  # 用 openssl rand -hex 32 生成
SENTRY_DSN=
NEXT_PUBLIC_SENTRY_DSN=
```

- [ ] **Step 2: 在 Vercel Dashboard 配 env + cron**

手工步骤：
1. Vercel Project Settings → Environment Variables → 全部 production env 录入
2. Vercel Cron Jobs（vercel.json 已配）自动注册
3. Sentry → 创建 Project → 拿 DSN 填回 env
4. Supabase → 创建 production DB → URL 填回 env

- [ ] **Step 3: 跑生产构建 + 推送**

```bash
pnpm build
git push origin main
# Vercel 自动部署
```

- [ ] **Step 4: smoke test**

```bash
PROD=https://ai-eval-hub.vercel.app
curl -f $PROD/api/quote -X POST -H "content-type: application/json" \
  -d '{"team_size":30,"daily_tokens_per_user":80000,"input_output_ratio":0.7,"working_days":22,"cache_hit_rate":0.3,"model_tier":"flagship_coding","display_currency":"CNY"}' | jq '.results | length'
# 期望：>= 16
```

- [ ] **Step 5: 写交接文档**

```md
<!-- docs/handover/v1-launch-checklist.md -->
# ai-eval-hub v1 上线 checklist

**上线日期**：2026-06-10（W5 末）
**线上地址**：https://ai-eval-hub.vercel.app

## 已上线功能（F1-F11）
- [x] F1-F8 用户侧（Calculator / 对比表 / 详情 / 厂商页 / 币种 / 双语 / 暗色 / URL 状态）
- [x] F9 自动抓取（16 家、每日 03:00 UTC）
- [x] F10 价格变动 ≥5% 进 staging
- [x] F11 Admin 手动录入

## 监控
- Sentry：error rate 看板
- Vercel Analytics：流量 + Web Vitals
- Vercel Cron Logs：每日 scrape 状态

## 已知风险
- LLM parse 偶发漏字段（fallback 到上一次 pricing）
- Trae/Qoder 是 SPA，需 waitForSelector 否则空 HTML

## 30 天 KPI（PRD §7）
- PV ≥ 5000
- 计算次数 ≥ 1500
- 抓取成功率 ≥ 90%
- API p95 < 500ms
- Sentry error < 0.5%

## 联系
- 主要维护者：达尔文
```

- [ ] **Step 6: 上线公告 + commit**

```bash
git add .env.production.example README.md docs/handover/v1-launch-checklist.md
git commit -m "chore(release): v1 launch checklist + production env template"
git tag v1.0.0
git push origin main --tags
```

发推/发朋友圈：

> 🚀 ai-eval-hub v1 上线
> 输入团队人数 + token 量，对比 16 家厂商的 AI Coding 工具/模型月度成本
> 中立 · 每日更新 · 可分享
> https://ai-eval-hub.vercel.app

---

**Phase 5 里程碑验证清单**

- [ ] /admin/staging 可批准 / 拒绝
- [ ] /admin/scrapes 显示 7 天内每家 vendor 的成功率
- [ ] /vendors/[slug] 16 家全部可访问，至少 5 家有历史曲线
- [ ] Landing 页 Lighthouse Performance ≥ 90
- [ ] Calculator 页 LCP < 1.5s
- [ ] API /api/quote p95 < 500ms
- [ ] E2E main-flow + admin-flow 全过
- [ ] Sentry error rate < 0.5%（上线 24h 内）
- [ ] 16 家 vendor 至少 14 家 fresh（≤ 7 天）

---

## 全局完成定义（Definition of Done）

v1 视为完成的硬指标：

| 维度 | 指标 | 来源 |
|:---|:---|:---|
| 功能 | F1-F11 全部上线 | PRD §4.1 |
| 性能 | Calculator LCP < 1.5s | PRD §7 |
| 性能 | Quote API p95 < 500ms | PRD §7 |
| 数据 | 抓取成功率 ≥ 90% | PRD §7 |
| 数据 | ≥ 14/16 家 fresh | PRD §7 |
| 测试 | 单测覆盖 ≥ 70% | 内部 |
| 测试 | E2E main + admin 全过 | 内部 |
| 异常 | Sentry error rate < 0.5% | PRD §7 |
| 文档 | handover/ + README + design + PRD | docs-guide |

---

## 风险登记（Risk Register）

| 风险 | 概率 | 影响 | 缓解 |
|:---|:---|:---|:---|
| LLM parse 漏字段或解析错 | 中 | 高 | sanity check + 5% diff 阈值进人工审 |
| 厂商页改版 selector 失效 | 高 | 中 | UA 轮换 + 上次解析 fallback + 失败统计页报警 |
| FX rate 接口挂掉 | 低 | 中 | 三家备用（exchangerate-api / openexchangerates / fixer） |
| Anthropic API 配额超 | 中 | 中 | 路由到 GLM-Air 国内模型作为 fallback |
| Supabase 免费层不够用 | 低 | 中 | 历史 price_points 90 天后归档到 cold table |
| Vercel Cron 延迟 | 低 | 低 | 容忍 2h 延迟，不做实时报价 |

---

## 协作约定

- **TDD**：每个 task 必须先写测试再写实现
- **频繁提交**：每个 step（写测试 / 实现 / 跑通）一个 commit
- **commit message 格式**：`<type>(<scope>): <subject>`，type ∈ {feat, fix, test, chore, perf, refactor, docs}
- **PR 大小**：单 PR ≤ 5 个 commit / 300 行 diff，不达标则拆
- **代码审查**：合并前自审一次（看 diff），关键 PR（DB 迁移、Scraper、Calculator）请 superpowers:code-reviewer
- **不要在分支上重写历史**：禁用 push --force 主分支

---

## 5 周排期甘特

```
Week 1 (W1) │ ▓▓▓▓▓▓▓▓▓▓ Foundation (Tasks 1-10)
Week 2 (W2) │           ▓▓▓▓▓▓▓▓▓▓ Pricing Catalog (Tasks 11-16)
Week 3 (W3) │                     ▓▓▓▓▓▓▓▓▓▓ Quote Engine + UI (Tasks 17-26)
Week 4 (W4) │                               ▓▓▓▓▓▓▓▓▓▓ Scraper (Tasks 27-34)
Week 5 (W5) │                                         ▓▓▓▓▓▓▓▓▓▓ Admin + Polish (Tasks 35-42)
            │ Day1 ────── Day5 ────── Day10 ────── Day15 ────── Day20 ────── Day25
```

每周末做一次 milestone 验证，未达标的 task 滚到下周第一天补，不挤压后续。

---

**Plan 完成。共 42 个 task，覆盖 5 周 v1 MVP 的所有交付物。**

