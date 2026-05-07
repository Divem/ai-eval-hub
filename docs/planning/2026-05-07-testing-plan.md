# AI Eval Hub v1 测试计划与 E2E 手工用例

> 技术实现见 [ai-eval-hub-design.md](../tech/ai-eval-hub-design.md)

---

## 一、测试策略

三层测试体系，覆盖从函数到端到端的全链路。

| 层级 | 工具 | 文件位置 | 关注点 | 运行时间 |
|:---|:---|:---|:---|:---|
| 单元测试 | Vitest (node) | `tests/unit/**/*.test.ts` | 纯函数、计算逻辑、schema 校验 | < 5s |
| 集成测试 | Vitest (node + mock) | `tests/integration/**/*.test.ts` | API Route、引擎、事务逻辑 | < 10s |
| E2E 测试 | Playwright (Chromium) | `tests/e2e/*.spec.ts` | 完整用户流程、页面交互 | ~40s |

### 自动化命令

```bash
# 单元 + 集成
pnpm test

# E2E（自动 build + start）
pnpm test:e2e

# 完整回归
pnpm test && pnpm test:e2e
```

---

## 二、单元测试覆盖矩阵

| 模块 | 测试文件 | 覆盖范围 |
|:---|:---|:---|
| Quote 计算引擎 | `tests/unit/quote/*.test.ts` | per-token / per-seat / coding-plan-quota / hybrid 四种计费模型 |
| Schema 校验 | `tests/unit/schemas.test.ts` | Zod QuoteRequest / QuoteResult 边界值 |
| Scraper | `tests/unit/scraper/*.test.ts` | diff、sanity 检查、extract、LLM parse、审批阈值 |
| Auth | `tests/unit/basic-auth.test.ts` | Basic Auth header 解析与校验 |

---

## 三、集成测试覆盖矩阵

| 接口/模块 | 测试文件 | 说明 |
|:---|:---|:---|
| `/api/quote` | `tests/integration/api-quote.test.ts` | POST 参数校验、正常返回、错误码 |
| `/api/vendors` | `tests/integration/api-vendors.test.ts` | GET 返回厂商列表 |
| `runQuote()` | `tests/integration/quote-engine.test.ts` | 引擎端到端（mock DB） |
| Admin 审批 | `tests/integration/admin-approve.test.ts` | approve/reject 事务与状态切换 |
| 全厂商抓取 | `tests/integration/all-vendors-scrape.test.ts` | 16 家厂商 pipeline 入口 |

> 所有集成测试均 mock 了 `@/lib/db/client`，不依赖真实数据库。

---

## 四、E2E 自动化用例清单

| 用例 | 文件 | 场景 |
|:---|:---|:---|
| 主流程 | `tests/e2e/main-flow.spec.ts` | 首页 → 计算器 → 输入 → 结果表 → 排序 → 复制链接 |
| 主流程（参数预设） | `tests/e2e/main-flow.spec.ts` | 直接带 URL 参数访问计算器，验证回填与渲染 |
| Admin 审批列表 | `tests/e2e/admin-flow.spec.ts` | 登录后访问 /admin/staging，验证表头与空态 |
| Admin 详情 404 | `tests/e2e/admin-flow.spec.ts` | 访问不存在的 plan ID，验证 404 |
| Admin 手动录入 | `tests/e2e/admin-flow.spec.ts` | 访问 /admin/manual，验证表单渲染 |
| 移动端适配 | `tests/e2e/calculator-mobile.spec.ts` | 375×667 视口下计算器正常交互 |
| 首页渲染 | `tests/e2e/sanity.spec.ts` | 首页标题可见 |

### E2E 已知限制（无 DB 环境）

- Calculator 返回 **0 个方案**（API 无数据），测试验证的是页面结构与交互，而非数据正确性。
- Admin staging 列表为空，测试验证的是页面标题与表头渲染。

---

## 五、E2E 手工测试用例

以下用例需在**有真实数据库**的环境下手工执行，验证数据完整性与业务正确性。

### 前置条件

1. 已执行 `pnpm db:migrate` 与 `pnpm seed:vendors`
2. 已执行至少一次抓取，使 pricing_plans 中存在 `is_current = true` 的数据
3. 环境变量 `DATABASE_URL` 指向有效数据库

---

### TC-E2E-01：Landing 页面完整展示

| 项目 | 内容 |
|:---|:---|
| **目的** | 验证首页所有区块正常渲染 |
| **步骤** | 1. 打开 `/` |
| | 2. 检查 Hero 区块标题「AI Coding 工具采购成本一目了然」 |
| | 3. 检查 3 个价值主张（统一对比 / 中立第三方 / 每日自动更新） |
| | 4. 检查厂商网格（16 家厂商名称） |
| | 5. 检查底部 CTA「进入计算器 →」 |
| | 6. 点击 CTA，跳转 `/calculator` |
| **预期结果** | 所有区块可见，无白屏或 500；点击 CTA 后 URL 变为 `/calculator` |
| **通过标准** | ✅ 5 项检查全部通过 |

---

### TC-E2E-02：计算器输入与结果排序

| 项目 | 内容 |
|:---|:---|
| **目的** | 验证参数输入驱动结果计算与排序 |
| **步骤** | 1. 打开 `/calculator` |
| | 2. 「团队人数」输入 `50` |
| | 3. 「人均日 token」输入 `150000` |
| | 4. 展开「高级假设」，调整「工作日」为 `21` |
| | 5. 等待表格加载（显示「N 个方案」） |
| | 6. 点击「月度成本」表头，切换升序/降序 |
| | 7. 点击第一行，弹出详情抽屉 |
| | 8. 点击「复制链接」，粘贴到新标签页验证参数保留 |
| **预期结果** | 结果行数 > 0；月度成本按点击顺序正确排列；详情抽屉显示厂商名、月度成本、明细、假设；复制链接包含 team_size 等参数 |
| **通过标准** | ✅ 结果非空 + 排序正确 + 详情可展开 + URL 可复制 |

---

### TC-E2E-03：币种切换

| 项目 | 内容 |
|:---|:---|
| **目的** | 验证 USD/CNY 切换与汇率换算 |
| **步骤** | 1. 在 `/calculator` 输入默认参数 |
| | 2. 切换币种为 USD |
| | 3. 观察表格中「月度成本」列的货币符号与数值 |
| | 4. 查看某行副标题（如 native_currency 为 CNY 时显示 `(CNY xxx)`） |
| **预期结果** | 符号变为 `$`；USD 金额 ≈ CNY 金额 / 汇率；非目标币种的行显示 native 金额 |
| **通过标准** | ✅ 符号切换 + 金额正确换算 |

---

### TC-E2E-04：Admin 登录与审批

| 项目 | 内容 |
|:---|:---|
| **目的** | 验证 Basic Auth 与审批流程 |
| **步骤** | 1. 打开 `/admin/staging` |
| | 2. 浏览器弹出 Basic Auth，输入 `ADMIN_BASIC_AUTH_USER` / `ADMIN_BASIC_AUTH_PASS` |
| | 3. 查看待审批列表（等待 cron 或手动录入产生 pending 数据） |
| | 4. 点击某行「详情」 |
| | 5. 对比「当前生效价格」与「提议新价格」两个 JSON 块 |
| | 6. 查看 Diff 区域 |
| | 7. 点击「批准」 |
| | 8. 返回列表页，确认该行消失 |
| | 9. 在 `/calculator` 中搜索该厂商，确认新价格已生效 |
| **预期结果** | 登录成功；详情页显示当前/提议/ diff；批准后列表更新；calculator 中价格变化 |
| **通过标准** | ✅ 登录通过 + 审批事务原子性（旧 plan 的 is_current 被置 false） |

---

### TC-E2E-05：Admin 手动录入

| 项目 | 内容 |
|:---|:---|
| **目的** | 验证管理员可手动添加或修正 pricing plan |
| **步骤** | 1. 打开 `/admin/manual` |
| | 2. 选择厂商与产品 |
| | 3. 填写 plan slug、name、billing model |
| | 4. 在 pricing JSON 中填入有效结构（如 per_token 的 models 数组） |
| | 5. 提交 |
| | 6. 前往 `/admin/staging` 确认新 plan 出现在列表中 |
| **预期结果** | 表单提交成功；staging 列表中出现 pending 状态的新 plan |
| **通过标准** | ✅ 数据写入 pricing_plans + price_points，approval_status = pending |

---

### TC-E2E-06：厂商详情页价格历史

| 项目 | 内容 |
|:---|:---|
| **目的** | 验证厂商详情页展示当前方案与 90 天价格趋势 |
| **步骤** | 1. 打开 `/vendors/{slug}`（如 `/vendors/anthropic`） |
| | 2. 检查厂商名称、定价页链接 |
| | 3. 查看每个 plan 的 pricing JSON |
| | 4. 检查价格历史折线图（需有 ≥2 个 price_points） |
| | 5. 切换浏览器语言为 en，刷新，验证厂商名切换为英文 |
| **预期结果** | 页面加载成功；plan 列表完整；有 2+ price_points 时显示 Recharts 折线图；locale 切换生效 |
| **通过标准** | ✅ 无 500 + 图表渲染 + i18n 切换 |

---

### TC-E2E-07：Cron 抓取端到端

| 项目 | 内容 |
|:---|:---|
| **目的** | 验证每日抓取 pipeline 能捕获价格并产生 staging |
| **步骤** | 1. 触发 `/api/cron/scrape`（本地用 curl，Vercel 等待定时触发） |
| | 2. 携带 Header `Authorization: Bearer {CRON_SECRET}` |
| | 3. 观察响应中的 scrapeRuns 汇总 |
| | 4. 等待 1-2 分钟（LLM 解析耗时） |
| | 5. 检查 `/admin/staging` 是否有新 pending 项 |
| | 6. 检查 price_points 表中是否有新记录 |
| **预期结果** | 返回 JSON 包含各 vendor 的抓取状态；有价格变动时 staging 出现 pending 项 |
| **通过标准** | ✅ HTTP 200 + scrapeRuns 记录成功 + 价格变动进 staging |

---

### TC-E2E-08：汇率更新 Cron

| 项目 | 内容 |
|:---|:---|
| **目的** | 验证每日汇率更新 |
| **步骤** | 1. 触发 `/api/cron/fx-rate`（Bearer CRON_SECRET） |
| | 2. 检查 fx_rates 表最新记录 |
| | 3. 在 `/calculator` 切换 USD/CNY，观察换算结果 |
| **预期结果** | fx_rates 表新增一条记录，rates 包含 CNY 和 USD |
| **通过标准** | ✅ 汇率写入 + calculator 换算使用最新汇率 |

---

## 六、测试环境与数据要求

| 环境 | DB | 厂商数据 | Pricing Plans | Price Points |
|:---|:---|:---|:---|:---|
| CI（自动化） | mock | mock | mock | mock |
| 本地开发 | 可选 | seed 脚本 | 可选 | 可选 |
| 手工 E2E | **必须** | **已 seed** | **已抓取** | **≥2 条/ plan** |

---

## 七、缺陷分级

| 级别 | 定义 | 示例 |
|:---|:---|:---|
| P0（阻塞） | 核心流程完全中断 | 计算器无法加载、API 500、Admin 无法登录 |
| P1（严重） | 功能可用但数据错误 | 报价结果偏差 >10%、审批后价格未生效 |
| P2（一般） | 体验问题 | 排序异常、图表不显示、i18n 漏翻译 |
| P3（轻微） | 视觉/文案问题 | 间距不对、错别字、控制台 warning |

---

## 八、回归检查清单（每次发布前）

- [ ] `pnpm test` 全部通过
- [ ] `pnpm test:e2e` 全部通过
- [ ] TC-E2E-02：计算器返回非空结果
- [ ] TC-E2E-04：Admin 审批流程完整走通
- [ ] TC-E2E-06：至少 3 个厂商详情页正常
- [ ] TC-E2E-07：Cron 抓取不产生 parse_error > 2 家
- [ ] 移动端 375×667 下计算器可正常输入
- [ ] Build 无 TypeScript / ESLint 错误
