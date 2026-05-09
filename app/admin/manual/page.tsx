import { ManualForm } from "@/components/admin/manual-form";

export default function ManualPage() {
  return (
    <div>
      <header className="border-b px-6 py-10">
        <div className="text-xs font-semibold uppercase tracking-[0.24em] text-muted-foreground">
          Manual Entry
        </div>
        <h1 className="mt-4 text-3xl font-bold">手动录入 / 修正 plan</h1>
        <p className="mt-3 text-muted-foreground">
          用结构化 JSON 录入抓取失败或特殊厂商的定价方案。
        </p>
      </header>
      <div className="p-6">
        <ManualForm />
      </div>
    </div>
  );
}
