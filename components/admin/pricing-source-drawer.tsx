"use client";

import { ExternalLink, Info, Plus, SlidersHorizontal } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ManualPlanDrawer } from "@/components/admin/manual-form";

export type PricingSource = {
  vendorSlug: string;
  vendorName: string;
  category: string;
  pricingUrl: string | null;
  planCount: number;
  latestScrapeAt: string | null;
  latestScrapeStatus: string | null;
  latestScrapeError: string | null;
  sourceTypes: string[];
  customPlanCount: number;
};

export function PricingSourceDrawer({ sources }: { sources: PricingSource[] }) {
  const officialSources = sources.filter((source) => source.pricingUrl);
  const customSources = sources.filter((source) => source.customPlanCount > 0);
  const customPlanTotal = customSources.reduce((sum, source) => sum + source.customPlanCount, 0);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className="inline-flex h-11 items-center justify-center gap-2 border px-5 text-sm font-semibold hover:bg-muted">
          <SlidersHorizontal className="h-4 w-4" />
          查看定价来源
        </button>
      </DialogTrigger>
      <DialogContent className="fixed !bottom-0 !left-auto !right-0 !top-0 flex h-screen w-full max-w-2xl !translate-x-0 !translate-y-0 flex-col gap-0 rounded-none border-y-0 border-r-0 p-0 sm:rounded-none">
        <header className="border-b px-6 py-5">
          <DialogTitle className="text-lg">厂商与定价</DialogTitle>
          <DialogDescription className="mt-1">
            数据更新于 2026-05-07 · USD-RMB 汇率 7.18
          </DialogDescription>
        </header>

        <Tabs defaultValue="official" className="flex min-h-0 flex-1 flex-col">
          <div className="border-b px-6 pt-3">
            <TabsList className="h-auto rounded-none bg-transparent p-0">
              <TabsTrigger
                value="official"
                className="rounded-none border-b-2 border-transparent px-0 pb-3 pt-0 data-[state=active]:border-blue-600 data-[state=active]:bg-transparent data-[state=active]:shadow-none"
              >
                官方定价来源（{officialSources.length}）
              </TabsTrigger>
              <TabsTrigger
                value="custom"
                className="ml-6 rounded-none border-b-2 border-transparent px-0 pb-3 pt-0 data-[state=active]:border-blue-600 data-[state=active]:bg-transparent data-[state=active]:shadow-none"
              >
                自定义模型（{customPlanTotal}）
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="official" className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
            <div className="mb-4 flex items-start gap-2 border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              所有价格均为厂商公开 list price，企业折扣和优惠需要以商务最终报价为准。
            </div>
            <div className="space-y-3">
              {officialSources.map((source) => (
                <SourceCard key={source.vendorSlug} source={source} />
              ))}
              {officialSources.length === 0 && (
                <EmptyState text="暂无官方定价来源。请先 seed vendors 或补充 pricing_url。" />
              )}
            </div>
          </TabsContent>

          <TabsContent value="custom" className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
            <div className="mb-4 flex items-center justify-between gap-4 border border-dashed bg-muted/20 px-4 py-3">
              <div>
                <div className="text-sm font-semibold">自定义模型与手工报价</div>
                <p className="mt-1 text-xs text-muted-foreground">
                  用于补充官网未公开、企业报价或临时验证的模型价格。
                </p>
              </div>
              <ManualPlanDrawer />
            </div>
            <div className="space-y-3">
              {customSources.map((source) => (
                <SourceCard key={source.vendorSlug} source={source} custom />
              ))}
              {customSources.length === 0 && (
                <EmptyState text="暂无自定义模型。点击上方“新增方案”录入手工报价。" />
              )}
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function SourceCard({ source, custom = false }: { source: PricingSource; custom?: boolean }) {
  return (
    <article className="border p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold">{source.vendorName}</h3>
            <span className="border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
              {categoryLabel(source.category)}
            </span>
          </div>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            {custom ? source.customPlanCount : source.planCount} 个当前方案 · {source.sourceTypes.map(sourceTypeLabel).join(" / ")}
          </p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            最近抓取：{source.latestScrapeAt ? `${source.latestScrapeAt} · ${scrapeStatusLabel(source.latestScrapeStatus)}` : "暂无记录"}
          </p>
          {source.latestScrapeError && (
            <p className="mt-1 line-clamp-2 text-xs text-destructive">
              {source.latestScrapeError}
            </p>
          )}
        </div>
      </div>
      {source.pricingUrl && (
        <a
          href={source.pricingUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
        >
          {source.pricingUrl}
          <ExternalLink className="h-3 w-3" />
        </a>
      )}
      {custom && !source.pricingUrl && (
        <div className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
          <Plus className="h-3 w-3" />
          手动维护报价
        </div>
      )}
    </article>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
      {text}
    </div>
  );
}

function categoryLabel(value: string) {
  return {
    domestic_model: "国内",
    integrated_tool: "工具",
    cloud_coding_plan: "云厂商",
    aggregator: "聚合",
    overseas_model: "海外",
  }[value] ?? value;
}

function sourceTypeLabel(value: string) {
  return {
    auto_scrape: "自动抓取",
    manual: "手动维护",
    admin_override: "管理员覆盖",
  }[value] ?? value;
}

function scrapeStatusLabel(value: string | null) {
  if (!value) return "未知";
  return {
    success: "成功",
    network_error: "网络失败",
    parse_error: "解析失败",
    schema_mismatch: "结构异常",
    captcha: "验证码",
    anomaly: "异常波动",
  }[value] ?? value;
}
