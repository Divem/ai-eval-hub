# ai-eval-hub · 产品需求文档

> 技术实现见 [ai-eval-hub-design.md](../tech/ai-eval-hub-design.md)

**最后更新**：2026-05-06

---

## 1. 产品定位

`ai-eval-hub` 是一个**面向公司采购决策**的 AI Coding 工具/模型成本评估 SaaS。

用户输入"团队人数"和"人均日均 token 量"，工具自动从 16 家厂商的官网抓取最新报价，把订阅、按 token 计费、Coding Plan 配额三种异质计费模型统一换算成"月度团队总成本"，输出可排序、可分享的对比表。

定位差异化：
- 已有的 LLM 价格对比站点（artificialanalysis、llmpricecheck）面向 API 用户做单价对比
- `ai-eval-hub` 面向**采购决策方**，把 Cursor 订阅、Claude Code 包月、自建 + API 等异构方案放在同一口径下对比

---

## 2. 目标用户

| 画像 | 场景 |
|:---|:---|
| 企业 CTO / 工程负责人 | 半年评估一次"全员 Cursor vs 自建 + API"两种方案的成本差 |
| 采购 / 财务 | 给老板一份带数字的方案对比，需要可信、可分享的链接 |
| 技术博主 / 产品经理 | 写文章时引用最新报价，需要权威数据源 |
| 个人开发者 | 评估"Claude Code 订阅 vs 走 API key"哪种更合适 |

---

## 3. 用户场景（v1）

**S1 · 快速估算**

> 张三是一家 30 人公司的 CTO，想评估给团队全员配 AI Coding 工具的月度成本。打开 Calculator → 填"30 人 / 人均日 80K token / 旗舰档" → 立刻看到所有 16 家厂商的对比表 → 复制 URL 发给老板。

**S2 · 钻取明细**

> 李四想看 Anthropic Claude Code 团队订阅和 Anthropic API 直连的成本差异，在结果表里点开两行的 breakdown，看 input/output 拆解，看 cache 节省了多少。

**S3 · 跨币种**

> 海外团队的财务用 USD 看，国内团队的财务用 CNY 看。一键切换币种，结果表实时刷新，附"基于 X 日汇率"的标注。

**S4 · 价格变化告警**

> Admin 每天收到一份邮件，看到"Anthropic Claude Opus 4.7 input 单价从 $25 降到 $22"的提示，进 Admin Staging 一键批准发布。

---

## 4. 功能范围

### 4.1 v1 必做（5 周）

| 编号 | 功能 | 说明 |
|:---|:---|:---|
| F1 | 计算器输入 | 团队人数 + 人均日均 token，必填；高级折叠：input/output 比、工作日、缓存命中、模型档位 |
| F2 | 月度成本对比表 | 每个 pricing_plan 一行，按月度成本排序，可分类筛选 |
| F3 | 钻取明细 | 点开任意行查看：breakdown、假设、置信度、原始报价页链接 |
| F4 | 厂商详情页 | `/vendors/[slug]`，列出该厂商所有 plan + 历史价格曲线 |
| F5 | 跨币种切换 | USD / CNY，按当日汇率换算，标注汇率日期 |
| F6 | 中英双语 | 默认中文，可切英文 |
| F7 | 暗色模式 | 跟随系统或手动切换 |
| F8 | URL 即状态 | 计算结果可通过 URL 完整复现，支持分享 |
| F9 | 自动抓取 | Vercel Cron 每日抓 16 家定价页，LLM 解析，写库 |
| F10 | 价格变化审批 | 抓到的价格变动 ≥5% 进 staging，Admin 审批后发布 |
| F11 | Admin 手动录入 | 抓取失败、特殊厂商可手动维护 pricing_plans |

### 4.2 v1 不做（v2+）

| 编号 | 功能 | 推迟原因 |
|:---|:---|:---|
| F-V2-1 | 用户系统（注册 / 登录） | v1 用 URL 分享代替；积累流量后再上 |
| F-V2-2 | 保存方案 / 私有方案库 | 需要用户系统 |
| F-V2-3 | 邮件订阅价格变动 | 需要用户系统 |
| F-V2-4 | 智能推荐方案 | 需要先有真实使用数据训练 |
| F-V2-5 | Pro 订阅 / 商业化 | 需要先验证流量和留存 |
| F-V2-6 | 第三方 API 开放 | 需要稳定的数据 + 鉴权体系 |
| F-V2-7 | 移动 App | Web 响应式已够用 |
| F-V2-8 | 团队角色分组（前后端不同 token 量） | v1 用单一参数即可 |

---

## 5. 厂商清单（v1 严格 16 家）

来源：[../raw-source/model-price.md](../raw-source/model-price.md)

| 类别 | 厂商 |
|:---|:---|
| 国内模型厂商（4） | 月之暗面 Kimi、智谱 GLM、MiniMax、DeepSeek |
| 一体化工具+模型（3） | Qoder、Trae（字节）、百度 Comate |
| 云厂商 Coding Plan（3） | 阿里云百炼、腾讯云、火山方舟 |
| 模型中转/聚合（3） | OpenRouter、无问芯穹 Infiniai、硅基流动 |
| 海外厂商（3） | OpenAI、Anthropic、GitHub Copilot |

---

## 6. 非目标（Non-goals）

- ❌ 不做模型能力评测（不是 benchmark 站）
- ❌ 不做模型质量主观打分
- ❌ 不做 token 计费的实时计费表（不是替代厂商账单系统）
- ❌ 不做厂商导购返佣（避免利益冲突）
- ❌ v1 不做用户体系，所有功能匿名

---

## 7. 度量指标

| 类别 | 指标 | v1 目标 |
|:---|:---|:---|
| 业务 | 上线 30 天累计 PV | ≥ 5,000 |
| 业务 | 上线 30 天计算器使用次数 | ≥ 1,500 |
| 业务 | 单用户平均参数调整次数 | ≥ 3（说明在认真试） |
| 数据 | 每日抓取成功率 | ≥ 90% |
| 数据 | 16 家厂商至少 14 家 fresh（≤ 7 天） | ≥ 95% 的天数 |
| 性能 | Quote API p95 | < 500ms |
| 性能 | Calculator 页 LCP | < 1.5s |
| 异常 | Sentry error rate | < 0.5% |

---

## 8. 相关文档

- [ai-eval-hub-design.md](../tech/ai-eval-hub-design.md) — 技术设计文档
- [model-price.md](../raw-source/model-price.md) — 厂商清单原始来源
