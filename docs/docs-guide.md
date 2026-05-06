# ai-eval-hub 文档管理指南

## 目标

- 一眼看出文档类型和用途
- 文件名在终端、URL、Git 中都能安全使用（无空格、无括号等特殊字符）
- 新旧文档能快速定位，避免根目录堆积
- 明确什么时候该写文档、写什么、写在哪
- 关联文档之间可追溯、可交叉引用

---

## 一、目录结构

```
docs/
├── docs-guide.md             ← 本文件
│
├── prd/                      产品需求、功能规格、业务逻辑说明
├── tech/                     技术实现、设计文档、schema、代码逻辑
├── design/                   UI/UX 设计资源、品牌、参考素材
├── handover/                 模块完成后的技术交接文档
├── research/                 调研分析（前瞻性）：技术方案、可行性、POC、竞品
├── reports/                  回顾性报告：进度、代码审查
├── planning/                 开发计划、里程碑、路线图
├── archive/                  过时但仍需保留的历史文档
└── raw-source/               外部原始参考资料（API 文档、CLI 手册）
```

### 1.1 关于受保护目录

本项目暂无受保护目录。若后续引入由框架托管的目录（如 `superpowers/`、`.vuepress/`、`.docusaurus/`），需在 `.claude/docs-organizer.yaml` 中加入 `protected_dirs`，并在此处补充说明。受保护目录下的任何文件，docs-organizer 与 AI 协作均不修改。

### 1.2 核心目录说明

| 目录 | 存放内容 | 典型文件 |
|:---|:---|:---|
| `prd/` | 产品需求、功能规格、业务逻辑说明 | `dashboard-requirements.md` |
| `tech/` | 技术实现、数据 schema、代码逻辑、**技术设计文档**、开发者操作规范 | `database-schema.md`、`sync-engine-design.md` |
| `design/` | UI/UX 规范、品牌、配色、线框图、交互说明、开发参考素材 | `design-token-current.md` |
| `handover/` | 技术交接文档：模块完成后的全貌说明 | `sync-engine.md` |
| `research/` | 调研与分析：技术方案调研、可行性分析、POC、竞品分析 | `model-eval-research.md` |
| `reports/` | 回顾性报告：开发进度、代码审查 | `2026-05-06-progress-report.md` |
| `planning/` | 开发计划、里程碑、路线图 | `2026-05-06-mvp-plan.md` |
| `archive/` | 过时但仍需保留的历史文档 | `old-database-schema.md` |
| `raw-source/` | 外部原始参考资料：API 文档、CLI 手册、SDK 参考、OpenAPI 规范 | `claude-api-ref.md` |

### 1.3 design/ 子目录

| 子目录 | 用途 |
|:---|:---|
| `design/reference/` | 开发参考图片：竞品截图、排版参考 |
| `design/logos/` | Logo / 品牌资源 |
| `design/wireframes/` | 线框图 / 原型 |

---

## 二、文件名格式

### 2.1 语言选择

| 场景 | 推荐语言 |
|:---|:---|
| 技术实现、代码相关、schema、API 文档 | **英文**（kebab-case） |
| 产品需求、业务逻辑、面向非技术人员的说明 | **中文** 或中英混合均可 |
| 设计文档 | 中英文均可，保持目录内统一 |
| 调研与分析文档 | 中文或英文均可，保持目录内统一 |

### 2.2 字符规范

| 允许 | 禁止 | 示例 |
|:---|:---|:---|
| 字母、数字、中文 | 空格 | ✅ `sync-engine.md` ❌ `sync engine.md` |
| 连字符 `-` | 下划线 `_`（除非代码相关） | ✅ `data-fields.md` ❌ `data_fields.md` |
| 句点 `.`（仅扩展名） | 括号 `()` `[]`、斜杠、问号等 | ✅ `setup-guide.md` ❌ `指南(完整).md` |
| 小写（英文部分） | 大写驼峰 | ✅ `database-schema.md` ❌ `DatabaseSchema.md` |

### 2.3 版本与日期

- **不需要版本号**：Git 管理历史，文件名不要带 `v1`、`v2`、`final`、`最新`
- **需要日期的情况**：计划类、报告类文档可带日期前缀，格式 `YYYY-MM-DD-`：
  - ✅ `2026-05-06-mvp-plan.md`
  - ❌ `5.6计划.md`、`plan_final_v2.md`

---

## 三、命名模式速查表

### prd/

| 文档类型 | 命名模式 | 示例 |
|:---|:---|:---|
| 产品需求文档 | `{module}-requirements.md` | `dashboard-requirements.md` |
| 功能规格说明 | `{feature}-spec.md` | `eval-runner-spec.md` |

### tech/

| 文档类型 | 命名模式 | 示例 |
|:---|:---|:---|
| 技术设计文档 | `{topic}-design.md` | `eval-pipeline-design.md` |
| 数据库文档 | `database-schema.md` | `database-schema.md` |
| 数据字段映射 | `data-fields-{source}.md` | `data-fields-claude.md` |
| 代码逻辑说明 | `{component}-logic.md` | `scoring-engine-logic.md` |
| 经验教训 | `{topic}-lesson.md` | `prompt-injection-lesson.md` |
| 借鉴参考 | `{source}-reference.md` | `helm-benchmark-reference.md` |
| 开发者操作规范 | `{topic}-guide.md` | `model-onboarding-guide.md` |
| 配置手册 | `{tool}-setup.md` | `openspec-setup.md` |

### design/

| 文档类型 | 命名模式 | 示例 |
|:---|:---|:---|
| 设计 Token | `design-token-{scope}.md` | `design-token-current.md` |
| Logo / 品牌资源 | `{number}-{name}.{ext}` | `01-logo.svg` |
| 配色方案 | `color-scheme-{theme}.md` | `color-scheme-dark.md` |
| 线框图 | `{screen}-wireframe.{ext}` | `dashboard-wireframe.png` |
| 交互说明 | `{feature}-interaction.md` | `eval-panel-interaction.md` |
| 开发参考素材 | 保留原始文件名 | `reference-screenshot.png` |

### research/

| 文档类型 | 后缀 | 示例 |
|:---|:---|:---|
| 技术方案调研 | `-research.md` | `evaluation-framework-research.md` |
| 可行性分析 | `-feasibility.md` | `multi-model-eval-feasibility.md` |
| POC 验证记录 | `-poc.md` | `auto-grader-poc.md` |
| 竞品 / 产品分析 | `-analysis.md` | `competitor-analysis.md` |

### reports/

| 文档类型 | 命名模式 | 示例 |
|:---|:---|:---|
| 代码审查 | `{scope}-code-review.md` | `dashboard-code-review.md` |
| 开发进度报告 | `{date}-progress-report.md` | `2026-05-06-progress-report.md` |

### planning/

| 文档类型 | 命名模式 | 示例 |
|:---|:---|:---|
| 开发计划 | `{date}-{topic}-plan.md` | `2026-05-06-mvp-plan.md` |

### handover/

| 文档类型 | 命名模式 | 示例 |
|:---|:---|:---|
| 技术交接文档 | `{module}.md` | `eval-pipeline.md` |

### raw-source/

| 文档类型 | 命名模式 | 示例 |
|:---|:---|:---|
| API 文档 | `{platform}-api-ref.md` | `claude-api-ref.md` |
| CLI 手册 | `{tool}-cli-ref.md` | `claude-code-cli-ref.md` |
| OpenAPI 规范 | `{service}-openapi-spec.yaml` | `dashboard-openapi-spec.yaml` |
| SDK 参考 | `{sdk}-sdk-ref.md` | `anthropic-sdk-ref.md` |

---

## 四、文档产出触发条件

**什么时候必须写文档？**

### 4.1 新功能或大迭代

| 触发条件 | 必须产出 | 存放位置 |
|:---|:---|:---|
| 新增功能模块 | 技术设计文档 | `tech/{topic}-design.md` |
| 新增功能模块 | 产品需求文档（如无已有 PRD） | `prd/{module}-requirements.md` |
| 新增功能模块 | 技术交接文档（模块完成后） | `handover/{module}.md` |
| 数据库 schema 变更 | 更新数据库文档 | `tech/database-schema.md` |

### 4.2 开发过程中的固定产出

| 场景 | 必须产出 | 存放位置 |
|:---|:---|:---|
| 技术调研 | 调研文档 | `research/{topic}-research.md` |
| 技术选型 / 可行性分析 | 可行性分析文档 | `research/{topic}-feasibility.md` |
| POC 验证 | POC 记录 | `research/{topic}-poc.md` |
| 竞品 / 产品分析 | 竞品分析文档 | `research/{topic}-analysis.md` |
| 代码审查 | 代码审查文档 | `reports/{scope}-code-review.md` |
| 开发进度总结 | 进度报告 | `reports/{date}-progress-report.md` |
| 重大技术决策 | 决策记录写入技术文档 | `tech/{topic}-design.md` |
| 踩坑 / 调试经验 | 经验教训文档 | `tech/{topic}-lesson.md` |
| 参考外部实践 | 借鉴参考文档 | `tech/{source}-reference.md` |
| 开发计划 | 计划文档 | `planning/{date}-{topic}-plan.md` |

### 4.3 可选产出

以下场景鼓励但不强制产出文档：小 bug 修复、纯 UI 微调、配置变更、依赖升级。

---

## 五、文档交叉引用

### 5.1 反向链接要求

当 `prd/` 中的需求文档与 `tech/` 中有对应的技术实现文档时，**双方必须在文件开头互相链接**：

```markdown
<!-- prd/xxx-requirements.md 头部 -->
> 技术实现见 [xxx-design.md](../tech/xxx-design.md)
```

```markdown
<!-- tech/xxx-design.md 头部 -->
> 产品需求见 [xxx-requirements.md](../prd/xxx-requirements.md)
```

### 5.2 何时需要交叉引用

| 关系 | 链接方式 |
|:---|:---|
| PRD ↔ 技术设计 | 双向链接 |
| PRD ↔ 交接文档 | 双向链接 |
| 技术设计 ↔ 经验教训 | 在技术设计的"相关文档"小节链接 |
| 调研报告 → 技术设计 | 在技术设计的"背景 / 参考"小节链接 |
| 计划文档 → 对应 PRD | 在计划文档头部链接 |

### 5.3 链接格式

统一使用相对路径：`../{目录}/{文件名}`，不使用绝对路径。

---

## 六、目录索引维护

每个文档目录各自维护一个 `README.md` 作为文件索引。

格式示例：

```markdown
# tech/ 技术文档

| 文件 | 主题 | 最后更新 |
|:---|:---|:---|
| `database-schema.md` | 数据库表结构和迁移记录 | 2026-05-06 |
```

### 索引更新时机

- **新增文件时**：同步更新目录 README
- **删除 / 归档文件时**：同步移除 README 条目
- **大改文件内容时**：更新"主题"描述和"最后更新"日期

---

## 七、文档生命周期

```
[调研] → research/（技术方案、可行性分析、POC）
         ↓ 调研完成，决定实施
[新建] → planning/（活跃计划）
         ↓ 实施完成
         tech/（正式技术文档） 或 prd/（正式需求文档） 或 handover/（交接文档）
         ↓ 过时废弃
         archive/（归档）
```

### 不允许的操作

- ❌ 直接删除文档（必须归档到 `archive/`）
- ❌ 在文件名中加版本号（`v2`、`final`、`最新`）—— Git 管理历史
- ❌ 修改受保护目录下的任何文件

---

## 八、UI 设计 vs 技术设计判断

| 问题 | UI 设计 → `design/` | 技术设计 → `tech/` |
|:---|:---|:---|
| 主要是截图、色值、间距、字体？ | ✅ | ❌ |
| 描述用户看到的界面和操作流程？ | ✅ | ❌ |
| 描述模块职责、接口契约、数据流转？ | ❌ | ✅ |
| 读者是设计师或前端开发者？ | ✅ | ❌ |
| 读者是后端开发者或架构师？ | ❌ | ✅ |

> **简单法则**：涉及"长什么样、怎么点"→ `design/`；涉及"怎么实现、数据怎么流"→ `tech/`。

---

## 九、命名合规检查清单

- [ ] 无空格（用连字符替代）
- [ ] 无括号 `()` `[]`
- [ ] 无版本后缀 `v1` `v2` `final` `最新`
- [ ] 英文部分全小写 kebab-case
- [ ] 无下划线（除非代码相关文件）
- [ ] 扩展名正确：`.md` / `.html` / `.png` / `.svg` / `.yaml`
- [ ] 计划 / 报告类有日期前缀 `YYYY-MM-DD-`
- [ ] tech/ 下设计文档有 `-design` 后缀

---

## 十、执行建议

1. **不强制一次性迁移**：新文档按规范写，旧文档在下次编辑时顺手移动并重命名
2. **Git 迁移时注意**：`git mv` 保留历史，不要手动复制删除
3. **受保护目录**：任何受保护目录下的文件，一律不动
4. **索引先行**：新增文档后第一时间更新目录 README，不要积攒
5. **诊断**：定期运行 `/docs-organizer diagnose` 审查 docs/ 合规情况
