"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Edit3, Trash2 } from "lucide-react";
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

type PricingPlanActionRow = {
  planId: string;
  planName: string;
  planSlug: string;
  billingModel: string;
  pricingJsonb: unknown;
  currency: string;
  sourceUrl: string | null;
  notes: string | null;
};

export function PricingPlanActions({ plan }: { plan: PricingPlanActionRow }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(plan.planName);
  const [slug, setSlug] = useState(plan.planSlug);
  const [billingModel, setBillingModel] = useState(plan.billingModel);
  const [currency, setCurrency] = useState(plan.currency);
  const [sourceUrl, setSourceUrl] = useState(plan.sourceUrl ?? "");
  const [notes, setNotes] = useState(plan.notes ?? "");
  const [pricingJsonb, setPricingJsonb] = useState(() => JSON.stringify(plan.pricingJsonb, null, 2));
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = useMemo(() => name.trim() && slug.trim() && currency.trim().length === 3, [currency, name, slug]);

  async function save() {
    setSubmitting(true);
    setMessage("保存中...");
    try {
      const res = await fetch(`/api/admin/pricing-plans/${plan.planId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          slug,
          billing_model: billingModel,
          pricing_jsonb: JSON.parse(pricingJsonb),
          currency: currency.toUpperCase(),
          source_url: sourceUrl,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "保存失败");
      setMessage("已保存。");
      setOpen(false);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "保存失败");
    } finally {
      setSubmitting(false);
    }
  }

  async function remove() {
    if (!window.confirm(`删除 ${plan.planName}？此操作会删除关联价格点。`)) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/pricing-plans/${plan.planId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "删除失败");
      }
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "删除失败");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" size="sm" className="h-9 rounded-none px-3">
            <Edit3 className="mr-2 h-4 w-4" />
            修改
          </Button>
        </DialogTrigger>
        <DialogContent className="fixed !bottom-0 !left-auto !right-0 !top-0 flex h-screen w-full max-w-3xl !translate-x-0 !translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-y-0 border-r-0 p-0 sm:rounded-none">
          <header className="border-b px-8 py-7">
            <div className="text-xs font-semibold uppercase tracking-[0.28em] text-muted-foreground">
              Pricing Plan
            </div>
            <DialogTitle className="mt-3 text-3xl font-bold tracking-normal">修改定价方案</DialogTitle>
            <DialogDescription className="sr-only">修改当前定价表中的方案信息。</DialogDescription>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-8 py-7">
            <div className="grid gap-6 md:grid-cols-2">
              <Field label="Plan 名称">
                <Input className="h-12 rounded-none text-base" value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Plan Slug">
                <Input className="h-12 rounded-none font-mono text-base" value={slug} onChange={(e) => setSlug(e.target.value)} />
              </Field>
              <Field label="计费类型">
                <select value={billingModel} onChange={(e) => setBillingModel(e.target.value)} className="h-12 w-full border bg-background px-4 text-base outline-none focus:border-blue-500">
                  <option value="per_token">Token 计费</option>
                  <option value="per_seat_subscription">订阅制</option>
                  <option value="coding_plan_quota">Coding Plan</option>
                  <option value="hybrid">混合</option>
                </select>
              </Field>
              <Field label="币种">
                <Input className="h-12 rounded-none font-mono text-base uppercase" maxLength={3} value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} />
              </Field>
            </div>
            <div className="mt-6 space-y-6">
              <Field label="原始报价页 URL">
                <Input className="h-12 rounded-none text-base" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://..." />
              </Field>
              <Field label="Pricing JSON">
                <textarea
                  value={pricingJsonb}
                  onChange={(e) => setPricingJsonb(e.target.value)}
                  className="h-64 w-full border bg-background p-4 font-mono text-sm outline-none focus:border-blue-500"
                />
              </Field>
              <Field label="备注">
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="h-28 w-full border bg-background p-4 text-sm outline-none focus:border-blue-500"
                />
              </Field>
            </div>
            {message && <p className="mt-5 text-sm text-muted-foreground">{message}</p>}
          </div>
          <div className="flex justify-end gap-3 border-t bg-background px-8 py-5">
            <DialogClose asChild>
              <Button type="button" variant="outline" className="h-12 rounded-none px-8 text-base">
                取消
              </Button>
            </DialogClose>
            <Button type="button" onClick={save} disabled={!canSubmit || submitting} className="h-12 rounded-none bg-blue-700 px-8 text-base hover:bg-blue-800">
              保存修改
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Button type="button" variant="outline" size="sm" className="h-9 rounded-none px-3 text-red-700 hover:bg-red-50 hover:text-red-800" onClick={remove} disabled={submitting}>
        <Trash2 className="mr-2 h-4 w-4" />
        删除
      </Button>
      {message && !open && <span className="sr-only" role="status">{message}</span>}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <Label className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{label}</Label>
      <div className="mt-3">{children}</div>
    </div>
  );
}
