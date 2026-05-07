# AI Eval Hub v1 部署指南

## Vercel 一键部署

```bash
vercel --prod
```

## 必要环境变量

在 Vercel Dashboard → Settings → Environment Variables 中配置：

| 变量名 | 说明 | 示例 |
|:---|:---|:---|
| `DATABASE_URL` | Supabase Postgres 连接串 | `postgresql://postgres:xxx@db.xxx.supabase.co:5432/postgres` |
| `CRON_SECRET` | Cron API 鉴权密钥 | `sk-cron-xxx` |
| `ADMIN_BASIC_AUTH_USER` | 管理后台用户名 | `admin` |
| `ADMIN_BASIC_AUTH_PASS` | 管理后台密码 | `xxx` |
| `SENTRY_DSN` | (可选) Sentry 监控 | `https://xxx@xxx.ingest.sentry.io/xxx` |
| `ANTHROPIC_API_KEY` | (可选) Claude 报价解析 | `sk-ant-xxx` |
| `ZHIPU_API_KEY` | (可选) GLM 报价解析 | `xxx` |

## 数据库迁移

首次部署前运行：

```bash
pnpm db:migrate
```

或在 Vercel Build Command 中：

```bash
pnpm db:migrate && pnpm build
```

## 数据初始化

迁移完成后，插入 16 家厂商基础数据：

```bash
pnpm seed:vendors
```

## Cron 任务

`vercel.json` 已配置：

- `0 0 * * *` → `/api/cron/fx-rate`（每日汇率更新）
- `0 3 * * *` → `/api/cron/scrape`（每日价格抓取）

## 域名与自定义

1. 在 Vercel Dashboard 绑定自定义域名
2. 更新 `lib/i18n/config.ts` 中的 `defaultLocale`（如需默认英文）
3. 如需关闭 Basic Auth，删除 `middleware.ts` 中的 `/admin` 匹配规则

## 验证清单

- [ ] 首页 `/` 正常渲染
- [ ] `/calculator` 输入参数后返回报价列表
- [ ] `/admin/staging` 可登录并显示待审批列表
- [ ] `/api/quote` POST 返回 JSON 结果
- [ ] Cron 任务在 Vercel Logs 中显示成功
