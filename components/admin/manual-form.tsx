"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Sparkles, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type BillingModel = "per_token" | "per_seat_subscription" | "coding_plan_quota";
type ModelTier = "flagship" | "balanced" | "economy";
type Currency = "CNY" | "USD";
type Confidence = "high" | "medium" | "low";

type VendorOption = {
  slug: string;
  nameZh: string;
  nameEn?: string;
};

const billingTabs: Array<{ value: BillingModel; label: string }> = [
  { value: "per_seat_subscription", label: "订阅制" },
  { value: "per_token", label: "Token 计费" },
  { value: "coding_plan_quota", label: "Coding Plan" },
];

const tierTabs: Array<{ value: ModelTier; label: string }> = [
  { value: "flagship", label: "旗舰" },
  { value: "balanced", label: "平衡" },
  { value: "economy", label: "经济" },
];

const confidenceTabs: Array<{ value: Confidence; label: string }> = [
  { value: "high", label: "高" },
  { value: "medium", label: "中" },
  { value: "low", label: "低" },
];

export function ManualPlanDrawer() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className="inline-flex h-11 items-center justify-center gap-2 bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800">
          <Plus className="h-4 w-4" />
          新增方案
        </button>
      </DialogTrigger>
      <DialogContent className="fixed !bottom-0 !left-auto !right-0 !top-0 flex h-screen w-full max-w-3xl !translate-x-0 !translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-y-0 border-r-0 p-0 sm:rounded-none">
        <header className="border-b px-8 py-7">
          <div className="text-xs font-semibold uppercase tracking-[0.28em] text-muted-foreground">
            新增 Pricing Plan
          </div>
          <DialogTitle className="mt-3 text-3xl font-bold tracking-normal">
            录入新报价方案
          </DialogTitle>
          <DialogDescription className="sr-only">
            手动添加自定义模型或补充厂商报价方案。
          </DialogDescription>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-8 py-7">
          <ManualForm variant="drawer" />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ManualForm({ variant = "page" }: { variant?: "page" | "drawer" }) {
  const router = useRouter();
  const [vendors, setVendors] = useState<VendorOption[]>([]);
  const [vendorSlug, setVendorSlug] = useState("openrouter");
  const [productSlug] = useState("custom-models");
  const [planName, setPlanName] = useState("");
  const [planSlug, setPlanSlug] = useState("");
  const [modelSlug, setModelSlug] = useState("");
  const [modelTier, setModelTier] = useState<ModelTier>("balanced");
  const [billingModel, setBillingModel] = useState<BillingModel>("per_token");
  const [currency, setCurrency] = useState<Currency>("CNY");
  const [confidence, setConfidence] = useState<Confidence>("high");
  const [effectiveFrom, setEffectiveFrom] = useState(() => new Date().toISOString().slice(0, 10));
  const [sourceUrl, setSourceUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [rawQuoteText, setRawQuoteText] = useState("");
  const [inputPrice, setInputPrice] = useState("0");
  const [outputPrice, setOutputPrice] = useState("0");
  const [cachedInputPrice, setCachedInputPrice] = useState("0");
  const [monthlySeatPrice, setMonthlySeatPrice] = useState("0");
  const [monthlyPlanPrice, setMonthlyPlanPrice] = useState("0");
  const [includedTokens, setIncludedTokens] = useState("0");
  const [overagePrice, setOveragePrice] = useState("0");
  const [msg, setMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/vendors")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const rows = Array.isArray(data.vendors) ? data.vendors : [];
        setVendors(rows);
        if (!vendorSlug && rows[0]?.slug) setVendorSlug(rows[0].slug);
      })
      .catch(() => setVendors([]));
    return () => {
      active = false;
    };
  }, [vendorSlug]);

  const productName = useMemo(() => {
    const vendor = vendors.find((item) => item.slug === vendorSlug);
    return vendor ? `${vendor.nameZh} 自定义模型` : "自定义模型";
  }, [vendorSlug, vendors]);

  function parseQuoteText() {
    const text = rawQuoteText.trim();
    if (!text) return;
    const firstLine = text.split("\n").map((line) => line.trim()).find(Boolean);
    if (firstLine && !planName) {
      setPlanName(firstLine);
      setPlanSlug(slugify(firstLine));
      setModelSlug(slugify(firstLine));
    }
    const input = text.match(/input[^0-9$¥￥]*(?:[$¥￥])?\s*([0-9.]+)/i);
    const output = text.match(/output[^0-9$¥￥]*(?:[$¥￥])?\s*([0-9.]+)/i);
    const cached = text.match(/cached\s+input[^0-9$¥￥]*(?:[$¥￥])?\s*([0-9.]+)/i);
    if (input?.[1]) setInputPrice(input[1]);
    if (output?.[1]) setOutputPrice(output[1]);
    if (cached?.[1]) setCachedInputPrice(cached[1]);
    setMsg("已尝试解析文本，请检查后提交。");
  }

  async function submit() {
    setSubmitting(true);
    setMsg("提交中...");
    try {
      const res = await fetch("/api/admin/manual", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          vendor_slug: vendorSlug,
          product_slug: productSlug,
          product_name: productName,
          plan_slug: planSlug || slugify(planName),
          plan_name: planName,
          billing_model: billingModel,
          pricing_jsonb: buildPricingJsonb(),
          currency,
          effective_from: effectiveFrom,
          source_url: sourceUrl,
          notes: notes || `置信度：${confidenceLabel(confidence)}；模型档位：${tierLabel(modelTier)}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "提交失败");
      setMsg("写入成功，已进入定价表。");
      router.refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "提交失败");
    } finally {
      setSubmitting(false);
    }
  }

  function buildPricingJsonb() {
    if (billingModel === "per_token") {
      return {
        models: [{
          model: modelSlug || planSlug || slugify(planName),
          input: Number(inputPrice),
          output: Number(outputPrice),
          cache_read: Number(cachedInputPrice),
          unit: `${currency}/1M tokens`,
        }],
      };
    }
    if (billingModel === "per_seat_subscription") {
      return {
        monthly_per_seat: Number(monthlySeatPrice),
        currency,
        included_quota: "per seat",
      };
    }
    return {
      monthly_price: Number(monthlyPlanPrice),
      included_tokens: Number(includedTokens),
      overage_per_million: Number(overagePrice),
      currency,
      seats_per_plan: 1,
    };
  }

  return (
    <div className={variant === "drawer" ? "pb-28" : "max-w-5xl space-y-7"}>
      <section className="border border-dashed border-blue-300 bg-blue-50/40 p-5">
        <div className="flex items-center gap-2 text-blue-700">
          <Sparkles className="h-5 w-5" />
          <h2 className="text-base font-semibold">AI 辅助录入</h2>
        </div>
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          粘贴厂商定价页的原文文本，系统会尝试提取计费类型和单价，提交前仍需人工检查。
        </p>
        <textarea
          value={rawQuoteText}
          onChange={(e) => setRawQuoteText(e.target.value)}
          className="mt-4 h-32 w-full border bg-background p-4 font-mono text-sm outline-none placeholder:text-muted-foreground focus:border-blue-500"
          placeholder={"示例:\nClaude Sonnet 4.5\nInput: $3 / 1M tokens\nOutput: $15 / 1M tokens\nCached input: $0.30 / 1M tokens"}
        />
        <button
          type="button"
          onClick={parseQuoteText}
          className="mt-4 inline-flex h-10 items-center justify-center gap-2 bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          <Sparkles className="h-4 w-4" />
          AI 解析并填入表单
        </button>
      </section>

      <div className="mt-7 grid gap-6 md:grid-cols-2">
        <Field label="厂商">
          <select
            value={vendorSlug}
            onChange={(e) => setVendorSlug(e.target.value)}
            className="h-12 w-full border bg-background px-4 text-base outline-none focus:border-blue-500"
          >
            {vendors.length === 0 && <option value={vendorSlug}>{vendorSlug || "OpenRouter"}</option>}
            {vendors.map((vendor) => (
              <option key={vendor.slug} value={vendor.slug}>
                {vendor.nameZh}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Plan 名称">
          <Input
            className="h-12 rounded-none text-base"
            value={planName}
            onChange={(e) => {
              setPlanName(e.target.value);
              if (!planSlug) setPlanSlug(slugify(e.target.value));
              if (!modelSlug) setModelSlug(slugify(e.target.value));
            }}
            placeholder="如：Claude Sonnet 4.5 · API"
          />
        </Field>
        <Field label="模型句柄">
          <Input
            className="h-12 rounded-none font-mono text-base"
            value={modelSlug}
            onChange={(e) => setModelSlug(e.target.value)}
            placeholder="如：claude-sonnet-4.5"
          />
        </Field>
        <Field label="模型档位">
          <SegmentedControl items={tierTabs} value={modelTier} onChange={setModelTier} />
        </Field>
      </div>

      <Field label="计费类型" className="mt-7">
        <SegmentedControl items={billingTabs} value={billingModel} onChange={setBillingModel} />
      </Field>

      <section className="mt-7 border border-dashed p-5">
        {billingModel === "per_token" && (
          <div className="grid gap-5 md:grid-cols-3">
            <Field label="Input / 1M">
              <Input className="h-12 rounded-none font-mono text-base" value={inputPrice} onChange={(e) => setInputPrice(e.target.value)} />
            </Field>
            <Field label="Output / 1M">
              <Input className="h-12 rounded-none font-mono text-base" value={outputPrice} onChange={(e) => setOutputPrice(e.target.value)} />
            </Field>
            <Field label="Cached input / 1M">
              <Input className="h-12 rounded-none font-mono text-base" value={cachedInputPrice} onChange={(e) => setCachedInputPrice(e.target.value)} />
            </Field>
          </div>
        )}
        {billingModel === "per_seat_subscription" && (
          <Field label="每席月费">
            <Input className="h-12 rounded-none font-mono text-base" value={monthlySeatPrice} onChange={(e) => setMonthlySeatPrice(e.target.value)} />
          </Field>
        )}
        {billingModel === "coding_plan_quota" && (
          <div className="grid gap-5 md:grid-cols-3">
            <Field label="月费">
              <Input className="h-12 rounded-none font-mono text-base" value={monthlyPlanPrice} onChange={(e) => setMonthlyPlanPrice(e.target.value)} />
            </Field>
            <Field label="包含 tokens">
              <Input className="h-12 rounded-none font-mono text-base" value={includedTokens} onChange={(e) => setIncludedTokens(e.target.value)} />
            </Field>
            <Field label="超额 / 1M">
              <Input className="h-12 rounded-none font-mono text-base" value={overagePrice} onChange={(e) => setOveragePrice(e.target.value)} />
            </Field>
          </div>
        )}
      </section>

      <div className="mt-7 grid gap-6 md:grid-cols-3">
        <Field label="币种">
          <SegmentedControl
            items={[{ value: "CNY", label: "¥ CNY" }, { value: "USD", label: "$ USD" }]}
            value={currency}
            onChange={setCurrency}
          />
        </Field>
        <Field label="生效日期">
          <Input className="h-12 rounded-none text-base" type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} />
        </Field>
        <Field label="置信度">
          <SegmentedControl items={confidenceTabs} value={confidence} onChange={setConfidence} />
        </Field>
      </div>

      <div className="mt-7 space-y-6">
        <Field label="原始报价页 URL">
          <Input className="h-12 rounded-none text-base" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://..." />
        </Field>
        <Field label="置信度说明">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="h-28 w-full border bg-background p-4 text-sm outline-none placeholder:text-muted-foreground focus:border-blue-500"
            placeholder="如：基于官网公开发布的 API 定价梯队"
          />
        </Field>
      </div>

      {msg && <p className="mt-5 text-sm text-muted-foreground">{msg}</p>}

      <div className={variant === "drawer" ? "sticky bottom-0 -mx-8 mt-8 flex justify-end gap-3 border-t bg-background px-8 py-5" : "mt-7 flex justify-end gap-3"}>
        {variant === "drawer" && (
          <DialogClose asChild>
            <Button type="button" variant="outline" className="h-12 rounded-none px-8 text-base">
              取消
            </Button>
          </DialogClose>
        )}
        <Button type="button" onClick={submit} disabled={submitting} className="h-12 rounded-none bg-blue-700 px-8 text-base hover:bg-blue-800">
          新增方案
        </Button>
      </div>
    </div>
  );
}

function Field({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <Label className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{label}</Label>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function SegmentedControl<T extends string>({
  items,
  value,
  onChange,
}: {
  items: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="grid auto-cols-fr grid-flow-col border">
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          onClick={() => onChange(item.value)}
          className={item.value === value
            ? "h-12 bg-slate-950 px-4 text-sm font-semibold text-white"
            : "h-12 border-l px-4 text-sm font-semibold text-muted-foreground first:border-l-0 hover:bg-muted"}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function confidenceLabel(value: Confidence) {
  return { high: "高", medium: "中", low: "低" }[value];
}

function tierLabel(value: ModelTier) {
  return { flagship: "旗舰", balanced: "平衡", economy: "经济" }[value];
}
