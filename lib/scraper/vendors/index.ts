import type { vendors } from "@/lib/db/schema";
import * as anthropic from "./anthropic";
import * as openai from "./openai";
import * as deepseek from "./deepseek";
import * as openrouter from "./openrouter";
import * as kimi from "./kimi";
import * as alibabaBailian from "./alibaba-bailian";
import * as baiduComate from "./baidu-comate";
import * as trae from "./trae";
import * as qoder from "./qoder";

type VendorT = typeof vendors.$inferSelect;

// key 必须与 vendors.slug 完全一致；带连字符的 slug 必须用字符串字面量
export const adapters: Record<string, { runPipeline: (v: VendorT) => Promise<void> }> = {
  anthropic,
  openai,
  deepseek,
  openrouter,
  kimi,
  "alibaba-bailian": alibabaBailian,
  "baidu-comate": baiduComate,
  trae,
  qoder,
};
// 其余 7 家（tencent-cloud / volcengine / zhipu / minimax / infiniai / siliconflow / github-copilot）走 fallback，无需 export
