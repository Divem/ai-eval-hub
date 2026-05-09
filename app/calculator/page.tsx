import { Suspense } from "react";
import { InputForm } from "@/components/calculator/input-form";
import { ResultsTable } from "@/components/calculator/results-table";
import { ThemeToggle } from "@/components/theme-toggle";
import { DensityShell } from "@/components/density-shell";
import { DensityToggle } from "@/components/density-toggle";
import Link from "next/link";

export default function CalculatorPage() {
  return (
    <DensityShell testId="calculator-workspace" className="calculator-workspace min-h-screen bg-background text-foreground">
      <header className="workspace-header sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="workspace-header-inner flex h-16 items-center justify-between px-4 md:px-8">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-lg font-bold tracking-wide">AI EVAL HUB</Link>
            <span className="hidden text-xs uppercase tracking-[0.24em] text-muted-foreground md:inline">
              / Enterprise Cost Ledger
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="hidden md:inline">数据更新 2026-05-07</span>
            <span className="hidden md:inline">汇率 1 USD = 7.18 CNY</span>
            <DensityToggle />
            <ThemeToggle />
            <Link
              href="/admin"
              className="border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              管理后台 ↗
            </Link>
          </div>
        </div>
      </header>
      <Suspense fallback={<div className="p-8 text-muted-foreground">加载中…</div>}>
        <div className="calculator-body grid min-h-[calc(100vh-4rem)] lg:grid-cols-[340px_1fr]">
          <aside className="calculator-sidebar border-b bg-background lg:border-b-0 lg:border-r">
            <InputForm />
          </aside>
          <main className="min-w-0">
            <div className="calculator-summary border-b px-4 py-5 text-xs text-muted-foreground md:px-8">
              最近抓取 2026-05-07 04:00 UTC · 数据源 官网公开定价 + 公开渠道整理
            </div>
            <ResultsTable />
          </main>
        </div>
      </Suspense>
    </DensityShell>
  );
}
