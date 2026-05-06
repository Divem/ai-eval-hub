# ai-eval-hub · 技术设计文档（v1）

> 产品需求见 [ai-eval-hub-requirements.md](../prd/ai-eval-hub-requirements.md)

**最后更新**：2026-05-06
**目标版本**：v1（MVP，5 周）
**作者**：达尔文 + Claude

---

## 1. 概述

`ai-eval-hub` 是一个面向公司采购决策的 AI Coding 工具/模型成本评估 SaaS。本文档描述 v1（MVP）的完整技术设计。

**v1 核心能力**：

1. 用户输入「团队人数 + 人均日均 token」，工具输出 16 家厂商的月度成本对比表
2. 每天自动抓取 16 家定价页，LLM 解析价格，自动审批小变化、人工审批大变化
3. 把订阅、按 token、Coding Plan 配额三种异质计费方式统一换算到「月度成本」口径
4. URL 即状态、可分享、中英双语、暗色模式

---

## 2. 锁定的关键决策（来自 brainstorming）

| 决策 | 结果 | 理由 |
|:---|:---|:---|
| 使用场景 | **D · 对外公开 SaaS 工具** | 长期演进，未来可商业化 |
| 覆盖范围 | **C · 全场景统一对比** | 订阅 + token + 混合 → 同一口径 |
| MVP 能力 | **B · 极简 + 自动抓取报价** | 自动抓取是留客关键 |
| 厂商清单 | **A · 严格 16 家**（按 [raw-source/model-price.md](../raw-source/model-price.md)） | 范围明确，先做扎实 |
| 技术方案 | **A · 全栈 Next.js** | SaaS 默认栈，运维简，未来加用户系统顺手 |

---

## 3. 系统架构

### 3.1 高层架构

```
┌──────────────────────────────────────────────────────────────────┐
│                        浏览器（终端用户）                         │
└────────────────────────┬─────────────────────────────────────────┘
                         │ HTTPS
                         ▼
┌──────────────────────────────────────────────────────────────────┐
│  Next.js 15 App Router (Vercel · Edge + Node runtime)            │
│                                                                  │
│  ┌────────────┐   ┌──────────────┐   ┌────────────────────┐     │
│  │ /(landing) │   │ /calculator  │   │ /vendors  /pricing │     │
│  │  营销页    │   │  计算器入口  │   │   厂商详情页       │     │
│  └────────────┘   └──────┬───────┘   └────────────────────┘     │
│                          │                                       │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  app/api/*  REST + RSC server actions                    │   │
│  │   ├─ /api/quote    计算引擎                              │   │
│  │   ├─ /api/vendors  读取厂商/产品/价格                    │   │
│  │   └─ /api/cron/*   抓取调度（Vercel Cron）               │   │
│  └──────────────────────────────────────────────────────────┘   │
└──────────────┬───────────────────────────┬───────────────────────┘
               │                           │
               ▼                           ▼
   ┌────────────────────┐        ┌────────────────────────┐
   │  PostgreSQL        │        │  Scraper Worker        │
   │  (Supabase)        │◀───────│  · Playwright headless │
   │  · vendors         │  写入  │  · LLM 解析（Haiku4.5/ │
   │  · products        │        │    GLM-Air，按需路由） │
   │  · pricing_plans   │        │  · 跑在 Vercel Functions│
   │  · price_points    │        │    或 Cloudflare Worker │
   │  · scrape_runs     │        └────────────────────────┘
   └────────────────────┘                  │
                                           │ 抓取
                                           ▼
                              16 家厂商定价页（公网）
```

### 3.2 模块划分

| 模块 | 职责 | 依赖 |
|:---|:---|:---|
| **Web UI** | 登陆页、计算器表单、结果对比表、厂商详情 | `/api/quote`, `/api/vendors` |
| **Quote Engine** | 把"团队人数 × 日均 token"换算成各厂商月度成本 | DB 中的 `pricing_plans` |
| **Pricing Catalog** | 厂商 / 产品 / 计费方案 / 价格点 的 CRUD + 读取 API | DB |
| **Scraper** | 每日抓 16 家定价页，LLM 解析成结构化价格，写库 | Playwright、LLM API、DB |
| **Admin / Override** | 人工修正错抓的价格、手动新增厂商；管理员入口 | DB |

每个模块的内部实现可以独立改，只要 API 边界稳定 —— 这样 v2 把 Scraper 拆到独立 worker、把 Quote Engine 提取成独立服务，都不破坏其他部分。

### 3.3 技术栈

| 层 | 选型 | 备注 |
|:---|:---|:---|
| 框架 | Next.js 15（App Router） | RSC + Server Actions |
| 语言 | TypeScript | 严格模式 |
| UI 组件 | shadcn/ui + Tailwind CSS | 可深度定制 |
| 表格 | TanStack Table | 虚拟化 |
| 图表 | Recharts | 柱状/折线/饼图 |
| 状态 | URL 即状态（nuqs / next-router params） | 关键决策：所有结果可分享 |
| i18n | next-intl | 中/英 |
| 主题 | next-themes | 暗色 / 系统跟随 |
| DB | PostgreSQL（Supabase 托管） | JSONB + RLS |
| ORM | Drizzle ORM | 轻、TypeScript 友好 |
| 抓取 | Playwright | headless |
| LLM | Anthropic Haiku 4.5（默认）/ GLM-Air（国内站点） | 解析 HTML→JSON |
| 调度 | Vercel Cron | 每日 03:00 UTC |
| 监控 | Sentry + Vercel Analytics + Supabase logs | error / 业务 / DB |
| 测试 | Vitest + Playwright | 单元 + E2E |
| 部署 | Vercel + Supabase | 零运维 |

---

## 4. 数据模型

### 4.1 ER 关系

```
                  ┌──────────────┐
                  │   vendors    │  (16 家)
                  │ id, slug,    │
                  │ name, category│
                  │ pricing_url  │
                  └──────┬───────┘
                         │ 1:N
                         ▼
                  ┌──────────────┐
                  │   products   │   (一个厂商可有多个产品)
                  │ id, vendor_id │  例：Anthropic = Claude API + Claude Code
                  │ slug, type   │
                  └──────┬───────┘
                         │ 1:N
                         ▼
                  ┌────────────────────────┐
                  │     pricing_plans      │  (一个产品可有多个方案)
                  │ id, product_id          │  例：Pro / Team / Enterprise
                  │ billing_model           │
                  │ pricing_jsonb           │
                  │ currency, is_current    │
                  └──────┬─────────────────┘
                         │ 1:N
                         ▼
                  ┌────────────────────────┐
                  │     price_points       │  (历史快照)
                  │ pricing_plan_id         │
                  │ captured_at             │
                  │ pricing_jsonb (snapshot)│
                  │ diff_from_prev          │
                  └────────────────────────┘

   ┌──────────────────┐         ┌────────────────────┐
   │   scrape_runs    │ ◀─关联─ │  pricing_plans     │
   │ vendor_id, url   │         │  / price_points    │
   │ status, error    │         └────────────────────┘
   │ raw_html_url     │
   └──────────────────┘

   ┌──────────────────┐
   │  quote_requests  │ (匿名查询日志，做产品分析)
   │ input_jsonb      │
   │ result_jsonb     │
   └──────────────────┘
```

### 4.2 表结构

#### vendors

| 字段 | 类型 | 说明 |
|:---|:---|:---|
| id | uuid pk | |
| slug | text unique | URL 友好标识，如 `anthropic` |
| name_zh | text | 中文名 |
| name_en | text | 英文名 |
| category | enum | `domestic_model` / `integrated_tool` / `cloud_coding_plan` / `aggregator` / `overseas_model` |
| website | text | 主站 |
| pricing_url | text | 抓取目标 |
| country_code | text | `CN` / `US` 等 |
| logo_url | text | |
| preferred_parser_model | text | LLM 选型路由：`haiku-4-5` / `glm-air` |
| is_active | boolean | |
| created_at, updated_at | timestamptz | |

#### products

| 字段 | 类型 | 说明 |
|:---|:---|:---|
| id | uuid pk | |
| vendor_id | uuid fk → vendors.id | |
| slug | text | 厂商内唯一，如 `claude-code` |
| name | text | 产品名 |
| type | enum | `model_api` / `saas_subscription` / `coding_plan` / `hybrid` / `aggregator` |
| description | text | |
| default_model_for_quote | text | per_token 时默认计算用哪个模型，如 `claude-opus-4.7` |
| product_url | text | 产品官页 |
| created_at, updated_at | timestamptz | |

唯一约束：`(vendor_id, slug)`

#### pricing_plans

| 字段 | 类型 | 说明 |
|:---|:---|:---|
| id | uuid pk | |
| product_id | uuid fk → products.id | |
| slug | text | 产品内唯一，如 `pro-team` |
| name | text | 方案名 |
| billing_model | enum | `per_token` / `per_seat_subscription` / `coding_plan_quota` / `hybrid` |
| calc_strategy | text | hybrid 时指向具体策略，如 `cursor-fast-slow` |
| pricing_jsonb | jsonb | 见下文形态 |
| currency | text | `USD` / `CNY` 等 ISO 4217 |
| effective_from | date | |
| effective_to | date | nullable，null 表示当前有效 |
| is_current | boolean | true 表示前台展示用 |
| source | enum | `auto_scrape` / `manual` / `admin_override` |
| source_url | text | 报价页原始 URL |
| source_scrape_run_id | uuid fk | nullable |
| approval_status | enum | `auto_approved` / `pending` / `approved` / `rejected` |
| notes | text | |
| created_at, updated_at | timestamptz | |

唯一约束：`(product_id, slug, effective_from)`

**pricing_jsonb 形态（4 种 billing_model）**：

```jsonc
// per_token
{
  "models": [{
    "model": "claude-opus-4.7",
    "input": 25.0, "output": 75.0,
    "cache_read": 2.5, "cache_write": 31.25,
    "unit": "USD/1M tokens"
  }]
}

// per_seat_subscription
{
  "monthly_per_seat": 19,
  "yearly_per_seat": 190,
  "currency": "USD",
  "included_quota": "unlimited"
}

// coding_plan_quota
{
  "monthly_price": 200,
  "included_tokens": 100000000,
  "overage_per_million": 5,
  "currency": "USD"
}

// hybrid（罕见，按 calc_strategy 分支处理）
{
  "base": { ... },
  "overflow": { ... }
}
```

所有 jsonb 都通过 Zod schema 严格校验。

#### price_points（历史快照）

| 字段 | 类型 | 说明 |
|:---|:---|:---|
| id | uuid pk | |
| pricing_plan_id | uuid fk → pricing_plans.id | |
| captured_at | timestamptz | |
| pricing_jsonb | jsonb | 当时的价格 snapshot |
| diff_from_prev | jsonb | 与上次的差异，如 `{"input": {"old": 25, "new": 22, "pct": -12}}` |
| scrape_run_id | uuid fk → scrape_runs.id | |

索引：`(pricing_plan_id, captured_at desc)`

#### scrape_runs

| 字段 | 类型 | 说明 |
|:---|:---|:---|
| id | uuid pk | |
| vendor_id | uuid fk → vendors.id | |
| url | text | 抓取的 URL |
| started_at, finished_at | timestamptz | |
| status | enum | `success` / `network_error` / `parse_error` / `schema_mismatch` / `captcha` / `anomaly` |
| raw_html_url | text | Supabase Storage URL |
| llm_model_used | text | |
| llm_input_tokens, llm_output_tokens | int | |
| llm_cost_usd | numeric(10,4) | |
| changes_detected | boolean | |
| error_message | text | |

索引：`(vendor_id, started_at desc)`

#### quote_requests（产品分析用，可选）

| 字段 | 类型 | 说明 |
|:---|:---|:---|
| id | uuid pk | |
| session_id | text | 匿名 session（cookie） |
| input_jsonb | jsonb | `{ team_size, daily_tokens, working_days, ... }` |
| result_jsonb | jsonb | 各 plan 的月度成本结果 |
| locale | text | `zh-CN` / `en` |
| created_at | timestamptz | |

### 4.3 设计取舍

- **不把 token 价格拆成独立列**：16 家厂商每家有自己的"模型矩阵"，列结构装不下。`pricing_jsonb` 配合 PostgreSQL JSONB 索引 + Zod schema 校验，依然可强类型化查询。
- **历史价格走 `price_points`**：每次抓取写一份快照，`diff_from_prev` 预先算好，前端做趋势图无需重算。
- **`pricing_plans.is_current` + `effective_from/to`**：支持"待生效"和"已过期"的方案共存，时间维度查询友好。

---

## 5. 核心计算模型 Quote Engine

### 5.1 数据流

```
用户输入                      QuoteRequest
─────────                     ───────────
team_size           ─────►   { team_size: 10,
daily_tokens                   daily_tokens: 80_000,
                ─────►        input_ratio: 0.7,
[高级] in/out 比                output_ratio: 0.3,
[高级] 工作日 (默认 22)         working_days: 22,
[高级] 缓存命中 (默认 30%)      cache_hit: 0.3,
[高级] 模型档位                 model_tier: "flagship_coding"
                              }

                                  │
                                  ▼
              ┌────────────────────────────────┐
              │ 取出所有 is_current=true 的    │
              │ pricing_plans （≈30-40 条）    │
              └────────────────────────────────┘
                                  │
                                  ▼
                    按 billing_model 分发到 4 个 Calculator
   ┌──────────────────────┬───────────────────────────┬──────────────────────┐
   ▼                      ▼                           ▼                      ▼
 per_token         per_seat_subscription      coding_plan_quota          hybrid
 Calculator         Calculator                 Calculator                Calculator
   │                      │                           │                      │
   └──────────────────────┴──────────┬────────────────┴──────────────────────┘
                                     ▼
                       QuoteResult[]（每行一个 plan）
                                     │
                                     ▼
                       UI 排序、过滤、展示
```

### 5.2 输入与输出 schema

```typescript
// QuoteRequest（Zod）
const QuoteRequest = z.object({
  team_size: z.number().int().min(1).max(10000),
  daily_tokens_per_dev: z.number().int().min(1000).max(10_000_000),
  input_ratio: z.number().min(0).max(1).default(0.7),
  output_ratio: z.number().min(0).max(1).default(0.3),
  working_days_per_month: z.number().int().min(1).max(31).default(22),
  cache_hit_ratio: z.number().min(0).max(1).default(0.3),
  model_tier: z.enum(['lightweight', 'midrange', 'flagship_coding']).default('flagship_coding'),
  display_currency: z.enum(['USD', 'CNY']).default('CNY'),
});

// QuoteResult
const QuoteResult = z.object({
  pricing_plan_id: z.string().uuid(),
  vendor: z.object({ slug: z.string(), name_zh: z.string(), name_en: z.string(), category: z.string() }),
  product: z.object({ slug: z.string(), name: z.string(), type: z.string() }),
  plan: z.object({ slug: z.string(), name: z.string(), billing_model: z.string() }),
  monthly_total_native: z.number(),     // 原始货币金额
  monthly_total_display: z.number(),    // 折算到 display_currency
  native_currency: z.string(),
  fx_rate_used: z.number().optional(),
  fx_rate_date: z.string().optional(),
  breakdown: z.record(z.number()),       // { input_cost, output_cost, base_fee, overage, ... }
  assumptions: z.array(z.string()),
  confidence: z.enum(['high', 'medium', 'low']),
  data_freshness_days: z.number(),
  source_url: z.string(),
});
```

### 5.3 4 种 Calculator 计算公式

#### per_token

```
team_tokens_in  = N * daily * input_ratio  * working_days * (1 - cache_hit)
team_tokens_out = N * daily * output_ratio * working_days
cache_tokens    = N * daily * input_ratio  * working_days * cache_hit

total = team_tokens_in  / 1M * price_in
      + team_tokens_out / 1M * price_out
      + cache_tokens    / 1M * price_cache_read
```

#### per_seat_subscription

```
total = team_size * monthly_per_seat
（订阅含 quota 视为足量；超额由产品规则决定，
  v1 暂按"够用"处理，assumptions 标注此假设）
```

#### coding_plan_quota

```
team_total_tokens = N * daily * working_days
seats_needed     = ceil(team_size / seats_per_plan_or_1)
base = seats_needed * monthly_price

if team_total_tokens > included_tokens * seats_needed:
    overage = (team_total_tokens - included_tokens * seats_needed)
              / 1M * overage_per_million
total = base + overage
```

#### hybrid

数据里写 `calc_strategy` 标记，逐家适配。v1 不超过 2-3 个特殊适配（如 Cursor 的 fast/slow request）。每个 hybrid 策略在 `app/quote/strategies/` 下单独一个文件实现。

### 5.4 关键产品决策

**① 模型档位的默认值**

per_token 的产品自动选其"主推 coding 模型"（Anthropic→Opus 4.7、OpenAI→GPT-5.5、DeepSeek→Coder-V4 等），由 `products.default_model_for_quote` 配置。用户在高级面板可切换"轻量 / 中端 / 旗舰"档位，规则在产品 metadata 里维护。

**② 跨币种处理**

所有计算先按原始货币算，最后按当日汇率折算到展示币种。汇率每日抓一次（主流来源：免费 API 如 ExchangeRate-API.com），存 `fx_rates` 表（v1 简化为 jsonb 配置文件 + 每日刷新）。报价上注明"基于 X 日汇率"。

**③ 置信度标记**

| confidence | 触发条件 |
|:---|:---|
| `high` | 最近 7 天内成功抓取过、规则清晰 |
| `medium` | 抓过但 LLM 解析有警告、或 7-14 天前 |
| `low` | 人工 override / 用户手动输入 / 长期未抓成功 |

UI 把 low 的结果灰显或带警示。

### 5.5 代码结构

```
app/quote/
├── engine.ts                       主入口：QuoteRequest → QuoteResult[]
├── calculators/
│   ├── per-token.ts
│   ├── per-seat-subscription.ts
│   ├── coding-plan-quota.ts
│   └── hybrid/
│       ├── index.ts                按 calc_strategy 分发
│       ├── cursor-fast-slow.ts     （示例特殊适配）
│       └── ...
├── lib/
│   ├── fx.ts                       汇率换算
│   ├── confidence.ts               置信度判断
│   └── model-tier.ts               档位 → 模型映射
└── schemas.ts                      Zod schema
```

---

## 6. 抓取系统 Scraper

### 6.1 抓取管道（6 步）

```
Vercel Cron · 每日 03:00 UTC
        │
        ▼
/api/cron/scrape  ─────┐ 并发 5、带限流（每 vendor 间隔 5s）
        │              │
        ▼              │
取 vendors[is_active]  │
        │              │
        ▼              ▼
   对每家：vendor → adapter

   1. Playwright headless
      · 等 networkidle
      · 截 main 区域 HTML
      · 失败重试 2 次

   2. extractRelevant(html)
      · 砍 nav/footer/aside
      · vendor adapter 可覆盖

   3. LLM 解析
      · 默认 Haiku 4.5
      · 国内站点 → GLM-Air
      · 输出 pricing_jsonb
      · 走 Zod 严格校验，失败重试 1 次

   4. diff 与上次 price_point 对比
      · 生成 diff_jsonb

   5. 审批分流
      · 变动 < 5%  → 自动发布（approval_status = auto_approved）
      · ≥ 5% 或新增/删除 → staging（pending），邮件通知 Admin

   6. 写入
      · scrape_runs（每次）
      · price_points（每次快照）
      · pricing_plans.is_current 仅审批通过才设
```

### 6.2 代码结构

```
app/scraper/
├── index.ts              ← 被 /api/cron/scrape 调用
├── pipeline.ts           ← 单家厂商的 6 步管道
├── lib/
│   ├── playwright.ts     ← 浏览器封装、重试、超时
│   ├── extract.ts        ← 抽取 main 区域、清洁 HTML
│   ├── llm-parse.ts      ← LLM 调用 + Zod 校验
│   ├── diff.ts           ← 与上次 price_point 对比
│   ├── approval.ts       ← 自动 vs 人工审批规则
│   └── schemas.ts        ← Zod schema (per billing_model)
└── vendors/              ← 仅特殊家需要 override
    ├── anthropic.ts      ← 例：要登录到定价页
    ├── alibaba-bailian.ts← 例：表格用 .ant-table
    └── openrouter.ts     ← 例：API 直接给 JSON，跳过 LLM
```

### 6.3 失败处置

| 失败类型 | 立即处置 | 连续失败 |
|:---|:---|:---|
| `network_error` | 2 次指数退避重试 | 3 天 → 邮件 + UI 标 stale |
| `parse_error`（LLM 拒/超时） | 换备用模型重试 1 次 | 2 次 → 邮件，等 Admin 修 prompt |
| `schema_mismatch` | 存 raw_html 到 Storage | 立即邮件，多半是页面改版 |
| `major_change`（≥ 5%） | staging，不自动发布 | Admin 在管理台 1 键 promote / reject |
| `captcha` / `blocked` | User-Agent 切换 + 1 次重试 | 3 次 → 标记需要人工录入 |

### 6.4 特殊路径

- **OpenRouter / Infiniai 这类聚合站**：直接走它们的官方 API，跳过 LLM 解析。
- **手动输入兜底**：任何抓取失败都不阻塞产品 — Admin 可在 `/admin/manual` 直接写库，`source = manual`。

---

## 7. 用户路径与 UI

### 7.1 主用户流

```
Landing /
   │  CTA: 立即估算
   ▼
Calculator /calculator
   │  填表单 → 实时刷新 → 觉得 OK
   ▼
Results /results?p={base64}     ← 状态全在 URL，刷新/分享不丢
   │  看对比表 / 切币种 / 改假设 / 钻取明细
   ├─→ 厂商详情 /vendors/[slug]   ← 单家所有 plan + 历史
   ├─→ 复制链接（带参数）        ← 老板可直接打开同样结果
   └─→ 导出 PDF / CSV (v1.5)

Admin /admin (Basic Auth)
   │
   ├─→ /admin/staging    待审批的价格变化（≥5%）
   ├─→ /admin/scrapes    抓取记录 + 失败原因
   └─→ /admin/manual     手动新增/修正 plan
```

### 7.2 路由结构

| 路由 | 说明 |
|:---|:---|
| `/` | Landing |
| `/calculator` | 计算器（核心入口） |
| `/results?p={base64}` | 结果对比表（URL 即状态） |
| `/vendors` | 厂商列表 |
| `/vendors/[slug]` | 厂商详情 + 历史价格曲线 |
| `/admin` | 后台首页（Basic Auth） |
| `/admin/staging` | 待审批 |
| `/admin/scrapes` | 抓取记录 |
| `/admin/manual` | 手动录入 |
| `/api/quote` | POST：QuoteRequest → QuoteResult[] |
| `/api/vendors` | GET：厂商列表 / 详情 |
| `/api/cron/scrape` | Vercel Cron 触发 |
| `/api/cron/fx-rate` | 每日刷新汇率 |

### 7.3 UI 关键交互

- **参数变化即时刷新**：Calculator 表单中任何参数调整，下方对比表 300ms debounce 后重算
- **URL 即状态**：所有过滤、排序、参数都编码在 URL（`nuqs` 库），刷新 / 分享不丢
- **移动端友好**：375 / 768 / 1280 三个断点，移动端用紧凑布局
- **置信度可视化**：每行尾部 `●●●` 三点表示 high / medium / low
- **币种切换**：右上角下拉，触发整表重新折算

### 7.4 关键 wireframe

#### Calculator

```
┌──────────────────────────────────────────────────────┐
│  AI Eval Hub               [币种 USD▾] [中/EN] [☾]   │
├──────────────────────────────────────────────────────┤
│   评估你的团队需要花多少钱在 AI Coding 上            │
│   ┌────────────────────────┬──────────────────────┐ │
│   │ 团队人数  10           │ 人均日 token  80,000 │ │
│   └────────────────────────┴──────────────────────┘ │
│   ▽ 高级假设                                         │
│   │ Input/Output 比 [70/30] 工作日 [22] 缓存 30%    │
│   │ 模型档位 ⦿ 旗舰 ○ 中端 ○ 轻量                   │
└──────────────────────────────────────────────────────┘
```

#### Results

```
┌────────────────────────────────────────────────────────────┐
│ 团队 10 人 · 日均 80K token · 旗舰档    [改参数] [复制链接]│
│ 排序: ⦿ 价格   分类: ▢ 国内 ▢ 海外                         │
├────────────────────────────────────────────────────────────┤
│ #  厂商 / 方案                  月度成本    单价   置信   │
├────────────────────────────────────────────────────────────┤
│ 1  DeepSeek · Coder-V4          ¥  640    低价旗舰  ●●●   │
│ 2  Kimi-K2.5 (Moonshot)         ¥1,210                ●●●  │
│ ...                                                        │
└────────────────────────────────────────────────────────────┘
```

#### Admin Staging

```
▸ Anthropic · Claude Opus 4.7
   input  $25 → $22  (-12%)  output $75 → $66 (-12%)
   [diff 详情]   [✓ 批准发布]   [✗ 拒绝]   [手动修正]
```

---

## 8. 错误处理与可观测

### 8.1 错误处理矩阵

| 场景 | 用户侧表现 | 运维侧动作 |
|:---|:---|:---|
| Quote API 异常 | 用上次缓存结果 + 顶部 toast 警示 | Sentry 上报 + 自动恢复 |
| 某 plan 价格 stale > 7 天 | 该行加 ⚠ 图标 + tooltip "数据可能过期" | 每日 health check 邮件 |
| 价格异常值（≤0、超 100x） | 直接不展示，回退到上一份 price_point | scrape_run 标 `anomaly` + 邮件 |
| LLM 解析连续失败 | 该 vendor 显示"维护中" | 触发 Admin 修 prompt / 加 adapter |
| DB / Cron 不可用 | 静态 fallback 页 + 重试按钮 | Vercel Status + Supabase 告警 |

### 8.2 监控指标

| 类别 | 指标 | 工具 |
|:---|:---|:---|
| 业务 | 日 PV、计算次数、参数分布 | Vercel Analytics + quote_requests 表 |
| 抓取 | 每日成功率、单家耗时、LLM 消耗 | scrape_runs 表 + Grafana / Supabase Dashboard |
| 性能 | Quote API p95、Calculator LCP | Vercel Speed Insights |
| 异常 | error rate、release 跟踪 | Sentry |

### 8.3 异常值规则（防止脏数据上线）

价格 sanity check（在 `app/scraper/lib/sanity.ts`）：
- 任何 token 单价 ≤ 0 → reject
- 任何 token 单价 > 上次 100x → reject
- 任何 monthly_per_seat > $10,000 → reject
- 任何字段缺失（按 billing_model） → reject
- reject 触发 `anomaly` 状态 + 回退到上一份

---

## 9. 测试策略

### 9.1 测试金字塔

```
单元 (Vitest)
  ├─ Quote Calculator × 4 种 billing_model     ← 价格逻辑必须 100% 覆盖
  ├─ diff 工具（new vs old pricing_jsonb）
  └─ Zod schemas 校验

集成 (Vitest)
  ├─ Scraper pipeline：fixture HTML → 解析 → 比对
  └─ /api/quote 路由（mock DB）

E2E (Playwright)
  ├─ 主流程：访问 → 填表 → 出结果 → 改参数 → 复制链接
  ├─ Admin 流程：登录 → 看 staging → 批准 → DB 校验
  └─ 移动端断点测试（375 / 768 / 1280）

回归 fixture
  └─ 每个 vendor 至少 1 个真实页面 HTML 存档（首次成功后冻结）
     页面改版 → 抓到差异 → 测试主动报警
```

### 9.2 关键不变量

- **Calculator 公式**：每个 billing_model 的公式都有 ≥ 5 个手算 case，必须 100% 通过
- **Zod schema**：`pricing_jsonb` 4 种形态都有 valid + invalid 样本
- **scrape pipeline**：每个 vendor adapter 至少 1 个 fixture，回归不破

---

## 10. 阶段计划（v1 · 5 周）

| 周 | 交付物 | 里程碑 |
|:---|:---|:---|
| **W1** | Next.js 15 + Supabase + DB schema + shadcn/ui + i18n + 暗色 + Sentry | 空壳能跑、CI 通 |
| **W2** | Pricing Catalog（vendors/products/plans）+ Admin 手动录入 + 16 家 seed 数据 | DB 里有可用数据 |
| **W3** | Quote Engine（4 Calculator + 单测）+ Calculator 页 + Results 页 | 主流程跑通（数据手填） |
| **W4** | Scraper 管道 + 5-6 家 vendor adapter + Vercel Cron 跑通 | 至少 1 周自动抓取无人工 |
| **W5** | Admin Staging + 剩余 10 家 adapter + E2E 测试 + 部署 | 公开上线 v1 |

### 10.1 W1 详细任务

- [ ] `pnpm create next-app@latest` (Next.js 15, TypeScript, Tailwind, App Router)
- [ ] 接入 shadcn/ui 基础组件（Button、Input、Select、Table、Dialog、Tabs）
- [ ] Supabase 项目创建 + 连接配置
- [ ] Drizzle ORM + 5 张表的 schema + 首个 migration
- [ ] next-intl 中英双语骨架
- [ ] next-themes 暗色切换
- [ ] Sentry 接入
- [ ] GitHub Actions CI（lint + typecheck + 单测）
- [ ] Vercel 部署（preview branch 起来）

### 10.2 W2 详细任务

- [ ] Pricing Catalog 数据访问层（Drizzle queries）
- [ ] `/admin` 路由 + Basic Auth 中间件
- [ ] `/admin/manual` 手动录入表单（vendors / products / pricing_plans）
- [ ] Zod schema 校验 4 种 billing_model
- [ ] Seed script：把 [model-price.md](../raw-source/model-price.md) 的 16 家数据手动入库
- [ ] `/api/vendors` 公开读取接口

### 10.3 W3 详细任务

- [ ] Quote Engine：`app/quote/engine.ts`
- [ ] 4 个 Calculator 实现 + 单元测试（每个 ≥ 5 case）
- [ ] FX 汇率：每日 cron + 缓存
- [ ] `/api/quote` 路由
- [ ] Calculator 页：表单 + 高级折叠 + URL 状态同步
- [ ] Results 页：TanStack Table + 排序 + 钻取
- [ ] 移动端响应式调整

### 10.4 W4 详细任务

- [ ] Scraper pipeline：`app/scraper/pipeline.ts`
- [ ] Playwright 封装（重试、超时、UA 切换）
- [ ] LLM 解析（Haiku 4.5 + GLM-Air 路由）
- [ ] Zod 校验 + 失败重试
- [ ] diff 工具
- [ ] approval 规则（5% 阈值）
- [ ] 6 家 vendor adapter（先做：Anthropic、OpenAI、DeepSeek、OpenRouter、阿里百炼、Kimi）
- [ ] Vercel Cron 配置 + 跑一周观察

### 10.5 W5 详细任务

- [ ] `/admin/staging` 审批界面
- [ ] `/admin/scrapes` 抓取记录页
- [ ] 剩余 10 家 vendor adapter（一体化工具 + 云厂商 + 海外厂商剩余）
- [ ] 厂商详情页 `/vendors/[slug]`
- [ ] E2E 测试（Playwright）
- [ ] 性能调优（确保 LCP < 1.5s）
- [ ] Landing 页营销内容
- [ ] 部署、上线公告

---

## 11. v2 路线图（不在 v1 范围）

| 编号 | 功能 | 备注 |
|:---|:---|:---|
| V2.1 | 用户系统 + 保存方案 | 引入 Supabase Auth |
| V2.2 | 邮件订阅价格变动 | 复用 Admin 通知机制 |
| V2.3 | 历史价格趋势图 | `price_points` 已就绪，仅补 UI |
| V2.4 | 智能推荐方案（"预算 ¥X 内最优组合"） | 需要积累真实使用数据 |
| V2.5 | Pro 订阅 / 商业化 | 导出 PDF、私有方案库、API 配额 |
| V2.6 | 第三方 API 开放 | 鉴权 + rate limit |
| V2.7 | 团队角色分组（前后端不同 token 量） | 高级模式扩展 |
| V2.8 | 浏览器插件 | 在 Cursor / VSCode 里直接看本月成本 |

---

## 12. 相关文档

- [ai-eval-hub-requirements.md](../prd/ai-eval-hub-requirements.md) — 产品需求文档
- [model-price.md](../raw-source/model-price.md) — 厂商清单原始来源（16 家）

---

## 13. 决策记录（ADR-style）

### ADR-1：DB 选 Postgres + JSONB 而非纯 SQL 列

- **背景**：16 家厂商的计费模型差异巨大（订阅 / token / 配额 / hybrid）
- **决策**：用 `pricing_plans.pricing_jsonb` 装具体价格，外层用 `billing_model` 枚举区分
- **理由**：列结构装不下所有变体；JSONB 支持索引和 typed query；配合 Zod 强校验
- **代价**：查询单价时需 JSON path，UI 层要根据 billing_model 分支渲染

### ADR-2：抓取走 LLM 解析而非纯 selector

- **背景**：16 家页面结构差异大、改版频繁
- **决策**：默认 Playwright 取 HTML → LLM 解析为结构化 JSON → Zod 校验
- **理由**：LLM 能容忍轻度页面改版；OpenRouter / Infiniai 这类有 API 的直接走 API
- **代价**：每次抓取消耗 LLM token（成本：16 家 × 365 天 × 平均 1K input → 约 $20/年/Haiku4.5，可控）

### ADR-3：URL 即状态而非数据库

- **背景**：v1 不做用户系统，但用户希望分享结果
- **决策**：把 QuoteRequest 编码进 URL query（base64），结果可通过链接重现
- **理由**：零成本支持分享；未来用户系统上线后再做"保存方案"；URL 长度可控（<2KB）
- **代价**：参数过多时 URL 较长；不适合超大状态

### ADR-4：审批门槛 5%

- **背景**：自动抓取的价格不能直接污染前台
- **决策**：变动 < 5% 自动发布；≥ 5% 或新增/删除 plan 进 Admin staging
- **理由**：5% 是日常波动 vs 真涨价的合理分界（汇率、税收等小波动多 < 5%）
- **代价**：Admin 需要每天看一眼 staging（v1 可接受，v2 自动化更多）
