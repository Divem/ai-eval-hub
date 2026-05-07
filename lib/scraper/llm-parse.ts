import Anthropic from "@anthropic-ai/sdk";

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
