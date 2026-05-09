"use client";

import { useQueryStates, parseAsInteger, parseAsFloat, parseAsArrayOf, parseAsString, parseAsStringEnum } from "nuqs";
import { ArrowUpRight, ChevronDown, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import type { QuoteResultT } from "@/lib/quote/schemas";
import { ResultDetailDrawer } from "./result-detail-drawer";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function ResultsTable() {
  const [{
    team_size,
    daily_tokens,
    currency,
    tier,
    input_ratio,
    working_days,
    cache_hit,
    price_discount,
    billing,
    category,
    model_slugs,
  }] = useQueryStates({
    team_size: parseAsInteger.withDefault(10),
    daily_tokens: parseAsInteger.withDefault(80000),
    currency: parseAsStringEnum(["USD", "CNY"]).withDefault("CNY"),
    tier: parseAsStringEnum(["lightweight", "midrange", "flagship_coding"]).withDefault("flagship_coding"),
    input_ratio: parseAsFloat.withDefault(0.7),
    working_days: parseAsInteger.withDefault(22),
    cache_hit: parseAsFloat.withDefault(0.3),
    price_discount: parseAsFloat.withDefault(1),
    billing: parseAsStringEnum(["all", "per_token", "per_seat_subscription", "coding_plan_quota", "hybrid"]).withDefault("all"),
    category: parseAsStringEnum(["all", "domestic_model", "integrated_tool", "cloud_coding_plan", "aggregator", "overseas_model"]).withDefault("all"),
    model_slugs: parseAsArrayOf(parseAsString).withDefault([]),
  });

  const [results, setResults] = useState<QuoteResultT[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sorting, setSorting] = useState<SortingState>([
    { id: "monthly_total_display", desc: false },
  ]);
  const [selected, setSelected] = useState<QuoteResultT | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        setError(null);
        const res = await fetch("/api/quote", {
          method: "POST",
          signal: ac.signal,
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            team_size,
            daily_tokens_per_dev: daily_tokens,
            input_ratio,
            output_ratio: 1 - input_ratio,
            working_days_per_month: working_days,
            cache_hit_ratio: cache_hit,
            price_discount_rate: price_discount,
            model_tier: tier,
            display_currency: currency,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "报价计算失败");
          setResults([]);
          return;
        }
        setResults(data.results ?? []);
      } catch {
        // aborted or network error
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => {
      clearTimeout(t);
      ac.abort();
    };
  }, [team_size, daily_tokens, currency, tier, input_ratio, working_days, cache_hit, price_discount]);

  const modelOptions = useMemo(() => {
    const optionMap = new Map<string, { value: string; label: string; vendor: string }>();
    for (const item of results) {
      if (!optionMap.has(item.plan.slug)) {
        optionMap.set(item.plan.slug, {
          value: item.plan.slug,
          label: item.plan.name,
          vendor: item.vendor.name_zh,
        });
      }
    }
    return [...optionMap.values()].sort((a, b) => a.label.localeCompare(b.label, "zh-CN"));
  }, [results]);

  const selectedModelSet = useMemo(() => new Set(model_slugs), [model_slugs]);
  const selectedModelLabels = useMemo(() => {
    const labelMap = new Map(modelOptions.map((option) => [option.value, option.label]));
    return model_slugs.map((slug) => labelMap.get(slug) ?? slug);
  }, [modelOptions, model_slugs]);

  const filtered = useMemo(() => results.filter((item) => {
    const billingOk = billing === "all" || item.plan.billing_model === billing;
    const categoryOk = category === "all" || item.vendor.category === category;
    const modelOk = selectedModelSet.size === 0 || selectedModelSet.has(item.plan.slug);
    return billingOk && categoryOk && modelOk;
  }), [billing, category, results, selectedModelSet]);

  const columns: ColumnDef<QuoteResultT>[] = [
    {
      header: "厂商",
      cell: ({ row }) => (
        <div className="flex items-start gap-4">
          <span className="hidden w-7 pt-1 font-mono text-xs text-muted-foreground sm:inline">
            {String(row.index + 1).padStart(2, "0")}
          </span>
          <div>
            <div className="font-semibold">
            {row.original.vendor.name_zh} · {row.original.product.name}
          </div>
            <div className="text-xs text-muted-foreground">
              {row.original.vendor.name_en}
            </div>
          </div>
        </div>
      ),
    },
    {
      header: "PLAN 名称",
      cell: ({ row }) => (
        <div>
          <div className="font-medium">{row.original.plan.name}</div>
          <div className="font-mono text-xs text-muted-foreground">{row.original.plan.slug}</div>
        </div>
      ),
    },
    {
      accessorFn: (row) => row.vendor.category,
      id: "category",
      header: "类别",
      cell: ({ getValue }) => <span className="text-sm text-muted-foreground">{categoryLabel(getValue<string>())}</span>,
    },
    {
      accessorFn: (row) => row.plan.billing_model,
      id: "billing_model",
      header: "计费类型",
      cell: ({ getValue }) => <span className="text-sm">{billingLabel(getValue<string>())}</span>,
    },
    {
      accessorKey: "monthly_total_display",
      header: ({ column }) => `月度成本 ${sortMark(column.getIsSorted())}`,
      cell: ({ getValue, row }) => (
        <div>
          <span className="text-xl font-bold">
            {currency === "CNY" ? "¥" : "$"}
            {formatMoney(getValue<number>())}
          </span>
          <div className="text-xs text-muted-foreground">
            人均 {currency === "CNY" ? "¥" : "$"}{formatMoney(getValue<number>() / team_size)} / 月
          </div>
          {row.original.native_currency !== currency && (
            <div className="text-xs text-muted-foreground">
              ({row.original.native_currency} {row.original.monthly_total_native.toFixed(2)})
            </div>
          )}
        </div>
      ),
    },
    {
      accessorKey: "unit_price_display",
      header: ({ column }) => `模型单价 ${sortMark(column.getIsSorted())}`,
      sortingFn: (rowA, rowB, columnId) => {
        const a = rowA.getValue<number | undefined>(columnId);
        const b = rowB.getValue<number | undefined>(columnId);
        if (a == null && b == null) return 0;
        if (a == null) return 1;
        if (b == null) return -1;
        return a - b;
      },
      cell: ({ getValue, row }) => {
        const value = getValue<number | undefined>();
        return (
          <div className="min-w-36">
            {typeof value === "number" ? (
              <>
                <div className="font-mono text-base font-semibold">
                  {currency === "CNY" ? "¥" : "$"}{formatMoney(value)}
                </div>
                <div className="text-xs text-muted-foreground">{row.original.unit_price_summary}</div>
                {row.original.model_name && (
                  <div className="mt-1 font-mono text-xs text-muted-foreground">{row.original.model_name}</div>
                )}
              </>
            ) : (
              <span className="text-xs text-muted-foreground">按月费估算</span>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "confidence",
      header: () => <span className="hidden sm:inline">置信度</span>,
      cell: ({ getValue }) => {
        const c = getValue<"high" | "medium" | "low">();
        return <ConfidenceBar value={c} />;
      },
    },
    {
      id: "open",
      header: "",
      cell: () => (
        <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
      ),
    },
  ];

  const billingFilters = [
    ["all", "全部"],
    ["per_seat_subscription", "订阅制"],
    ["per_token", "Token 计费"],
    ["coding_plan_quota", "Coding Plan"],
  ] as const;
  const categoryFilters = [
    ["all", "全部类别"],
    ["domestic_model", "国内模型"],
    ["integrated_tool", "一体化工具"],
    ["cloud_coding_plan", "云厂商套餐"],
    ["aggregator", "中转聚合"],
    ["overseas_model", "海外厂商"],
  ] as const;

  const [, setFilters] = useQueryStates({
    billing: parseAsStringEnum(["all", "per_token", "per_seat_subscription", "coding_plan_quota", "hybrid"]).withDefault("all"),
    category: parseAsStringEnum(["all", "domestic_model", "integrated_tool", "cloud_coding_plan", "aggregator", "overseas_model"]).withDefault("all"),
    model_slugs: parseAsArrayOf(parseAsString).withDefault([]),
  });

  const sortOptions = [
    { id: "monthly_total_display", desc: false, label: "月度成本低到高" },
    { id: "monthly_total_display", desc: true, label: "月度成本高到低" },
    { id: "unit_price_display", desc: false, label: "模型单价低到高" },
    { id: "unit_price_display", desc: true, label: "模型单价高到低" },
  ] as const;

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  function toggleModelFilter(value: string, checked: boolean) {
    const next = checked
      ? [...model_slugs, value]
      : model_slugs.filter((slug) => slug !== value);
    setFilters({ model_slugs: [...new Set(next)] });
  }

  return (
    <div className="ledger-grid min-h-full">
      <div className="space-y-5 border-b px-4 py-6 md:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-4">
            <div className="flex flex-col gap-2 text-sm md:flex-row md:items-center">
              <span className="text-muted-foreground">模型筛选</span>
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="flex h-10 min-w-56 items-center justify-between gap-3 border bg-background px-3 text-left text-sm hover:bg-muted"
                      aria-label="模型筛选"
                    >
                      <span className="truncate">
                        {model_slugs.length === 0 ? "全部模型" : `已选 ${model_slugs.length} 个模型`}
                      </span>
                      <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="max-h-80 w-80 overflow-y-auto">
                    <DropdownMenuLabel>选择模型</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {modelOptions.map((option) => (
                      <DropdownMenuCheckboxItem
                        key={option.value}
                        checked={selectedModelSet.has(option.value)}
                        onCheckedChange={(checked) => toggleModelFilter(option.value, checked === true)}
                        onSelect={(event) => event.preventDefault()}
                      >
                        <div className="min-w-0">
                          <div className="truncate">{option.label}</div>
                          <div className="truncate text-xs text-muted-foreground">{option.vendor} · {option.value}</div>
                        </div>
                      </DropdownMenuCheckboxItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                {selectedModelLabels.map((label) => (
                  <span key={label} className="inline-flex h-10 max-w-56 items-center gap-2 border bg-muted/40 px-3">
                    <span className="truncate">{label}</span>
                  </span>
                ))}
                {model_slugs.length > 0 && (
                  <button
                    type="button"
                    className="inline-flex h-10 items-center gap-2 border bg-background px-3 text-sm hover:bg-muted"
                    onClick={() => setFilters({ model_slugs: [] })}
                  >
                    <X className="h-4 w-4" />
                    清除
                  </button>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">排序</span>
              {sortOptions.map((option) => {
                const active = sorting[0]?.id === option.id && sorting[0]?.desc === option.desc;
                return (
                  <button
                    key={`${option.id}-${option.desc}`}
                    type="button"
                    className={`border px-3 py-2 text-sm ${active ? "bg-primary text-primary-foreground" : "bg-background hover:bg-muted"}`}
                    onClick={() => setSorting([{ id: option.id, desc: option.desc }])}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">计费类型</span>
              {billingFilters.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`border px-3 py-2 text-sm ${billing === value ? "bg-primary text-primary-foreground" : "bg-background hover:bg-muted"}`}
                  onClick={() => setFilters({ billing: value })}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">厂商类别</span>
              {categoryFilters.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`border px-3 py-2 text-sm ${category === value ? "bg-primary text-primary-foreground" : "bg-background hover:bg-muted"}`}
                  onClick={() => setFilters({ category: value })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="text-sm text-muted-foreground">
            {filtered.length} / {results.length} plans
          </div>
        </div>
        {error && (
          <div className="border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] border-collapse text-sm">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b bg-muted/25">
                {hg.headers.map((h) => (
                  <th
                    key={h.id}
                    className="cursor-pointer px-5 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                    onClick={h.column.getToggleSortingHandler()}
                  >
                    {flexRender(h.column.columnDef.header, h.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={columns.length} className="px-5 py-10 text-center text-muted-foreground">
                  计算中…
                </td>
              </tr>
            )}
            {!loading && table.getRowModel().rows.map((r) => (
              <tr
                key={r.id}
                className="border-b hover:bg-muted/35 cursor-pointer"
                onClick={() => setSelected(r.original)}
              >
                {r.getVisibleCells().map((c) => (
                  <td key={c.id} className="px-5 py-4 align-middle">
                    {flexRender(c.column.columnDef.cell, c.getContext())}
                  </td>
                ))}
              </tr>
            ))}
            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-5 py-10 text-center text-muted-foreground">
                  暂无匹配方案。请检查筛选条件或先执行 seed。
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex justify-end border-t px-4 py-4 md:px-8">
        <button
          className="text-sm underline"
          onClick={() => navigator.clipboard.writeText(window.location.href)}
        >
          复制链接
        </button>
      </div>
      <ResultDetailDrawer result={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function formatMoney(value: number) {
  if (!Number.isFinite(value)) return "0";
  return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: value >= 1000 ? 0 : 2 }).format(value);
}

function sortMark(value: false | "asc" | "desc") {
  if (value === "asc") return "↑";
  if (value === "desc") return "↓";
  return "";
}

function billingLabel(value: string) {
  return {
    per_token: "Token 计费",
    per_seat_subscription: "订阅制",
    coding_plan_quota: "Coding Plan",
    hybrid: "混合",
  }[value] ?? value;
}

function categoryLabel(value: string) {
  return {
    domestic_model: "国内模型",
    integrated_tool: "一体化工具",
    cloud_coding_plan: "云厂商套餐",
    aggregator: "中转聚合",
    overseas_model: "海外厂商",
  }[value] ?? value;
}

function ConfidenceBar({ value }: { value: "high" | "medium" | "low" }) {
  const width = value === "high" ? "w-full" : value === "medium" ? "w-2/3" : "w-1/3";
  const tone = value === "low" ? "bg-orange-500" : value === "medium" ? "bg-amber-500" : "bg-emerald-600";
  const text = value === "high" ? "置信度 高" : value === "medium" ? "置信度 中" : "置信度 低";
  return (
    <div className="hidden w-44 sm:block">
      <div className="h-6 border border-emerald-200 bg-emerald-50 px-2 text-xs font-medium text-emerald-700">
        {text}
      </div>
      <div className="h-1 bg-muted">
        <div className={`h-1 ${width} ${tone}`} />
      </div>
    </div>
  );
}
