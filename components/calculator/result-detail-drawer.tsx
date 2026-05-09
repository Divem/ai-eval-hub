"use client";

import type { QuoteResultT } from "@/lib/quote/schemas";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export function ResultDetailDrawer({ result, onClose }: { result: QuoteResultT | null; onClose: () => void }) {
  if (!result) return null;
  return (
    <Dialog open={!!result} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogTitle>
          {result.vendor.name_zh} · {result.product.name}
        </DialogTitle>
        <div className="space-y-4 text-sm">
          <div>
            <div className="text-2xl font-bold">
              {result.monthly_total_native.toFixed(2)} {result.native_currency}/月
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {result.plan.name} · {result.plan.billing_model} · 置信度 {confidenceText(result.confidence)}
            </div>
            {result.fx_rate_used && (
              <div className="text-xs text-muted-foreground">
                汇率 1 {result.native_currency} = {(1 / result.fx_rate_used).toFixed(4)} ({result.fx_rate_date})
              </div>
            )}
          </div>
          <div>
            <h3 className="font-semibold mb-2">明细</h3>
            <ul className="space-y-1">
              {Object.entries(result.breakdown).map(([k, v]) => (
                <li key={k} className="flex justify-between">
                  <span>{k}</span>
                  <span>{typeof v === "number" ? v.toFixed(2) : String(v)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold mb-2">假设</h3>
            <ul className="list-disc list-inside text-muted-foreground">
              {result.assumptions.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </div>
          {result.source_url && (
            <a
              href={result.source_url}
              target="_blank"
              className="underline text-blue-500"
              rel="noreferrer"
            >
              查看官方报价页
            </a>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function confidenceText(confidence: "high" | "medium" | "low") {
  if (confidence === "high") return "高";
  if (confidence === "medium") return "中";
  return "低";
}
