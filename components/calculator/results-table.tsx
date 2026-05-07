"use client";

import { useQueryStates, parseAsInteger, parseAsFloat, parseAsStringEnum } from "nuqs";
import { useEffect, useState } from "react";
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

export function ResultsTable() {
  const [{
    team_size,
    daily_tokens,
    currency,
    tier,
    input_ratio,
    working_days,
    cache_hit,
  }] = useQueryStates({
    team_size: parseAsInteger.withDefault(10),
    daily_tokens: parseAsInteger.withDefault(80000),
    currency: parseAsStringEnum(["USD", "CNY"]).withDefault("CNY"),
    tier: parseAsStringEnum(["lightweight", "midrange", "flagship_coding"]).withDefault("flagship_coding"),
    input_ratio: parseAsFloat.withDefault(0.7),
    working_days: parseAsInteger.withDefault(22),
    cache_hit: parseAsFloat.withDefault(0.3),
  });

  const [results, setResults] = useState<QuoteResultT[]>([]);
  const [loading, setLoading] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([
    { id: "monthly_total_display", desc: false },
  ]);
  const [selected, setSelected] = useState<QuoteResultT | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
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
            model_tier: tier,
            display_currency: currency,
          }),
        });
        const data = await res.json();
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
  }, [team_size, daily_tokens, currency, tier, input_ratio, working_days, cache_hit]);

  const columns: ColumnDef<QuoteResultT>[] = [
    {
      header: "厂商 / 方案",
      cell: ({ row }) => (
        <div>
          <div className="font-medium">
            {row.original.vendor.name_zh} · {row.original.product.name}
          </div>
          <div className="text-xs text-muted-foreground">
            {row.original.plan.name} · {row.original.plan.billing_model}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "monthly_total_display",
      header: "月度成本",
      cell: ({ getValue, row }) => (
        <div>
          <span className="font-bold">
            {currency === "CNY" ? "¥" : "$"}
            {Math.round(getValue<number>())}
          </span>
          {row.original.native_currency !== currency && (
            <span className="text-xs text-muted-foreground ml-1">
              ({row.original.native_currency} {row.original.monthly_total_native.toFixed(2)})
            </span>
          )}
        </div>
      ),
    },
    {
      accessorKey: "confidence",
      header: () => <span className="hidden sm:inline">置信</span>,
      cell: ({ getValue }) => {
        const c = getValue<"high" | "medium" | "low">();
        const dots = c === "high" ? "●●●" : c === "medium" ? "●●○" : "●○○";
        return <span className={c === "low" ? "text-orange-500 hidden sm:inline" : "hidden sm:inline"}>{dots}</span>;
      },
    },
  ];

  const table = useReactTable({
    data: results,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="mt-8 max-w-5xl mx-auto">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">
          {loading ? "计算中…" : `${results.length} 个方案`}
        </h2>
        <button
          className="text-sm underline"
          onClick={() => navigator.clipboard.writeText(window.location.href)}
        >
          复制链接
        </button>
      </div>
      <table className="w-full border rounded">
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id} className="border-b">
              {hg.headers.map((h) => (
                <th
                  key={h.id}
                  className="text-left p-3 cursor-pointer"
                  onClick={h.column.getToggleSortingHandler()}
                >
                  {flexRender(h.column.columnDef.header, h.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((r) => (
            <tr
              key={r.id}
              className="border-b hover:bg-muted cursor-pointer"
              onClick={() => setSelected(r.original)}
            >
              {r.getVisibleCells().map((c) => (
                <td key={c.id} className="p-3">
                  {flexRender(c.column.columnDef.cell, c.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ResultDetailDrawer result={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
