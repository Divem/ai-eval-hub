import { Suspense } from "react";
import { InputForm } from "@/components/calculator/input-form";
import { ResultsTable } from "@/components/calculator/results-table";
import { ThemeToggle } from "@/components/theme-toggle";

export default function CalculatorPage() {
  return (
    <div className="min-h-screen p-4 md:p-8">
      <header className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold">AI Eval Hub</h1>
        <ThemeToggle />
      </header>
      <Suspense fallback={<div className="max-w-2xl mx-auto text-muted-foreground">加载中…</div>}>
        <InputForm />
        <ResultsTable />
      </Suspense>
    </div>
  );
}
