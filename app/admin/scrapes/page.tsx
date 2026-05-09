import { db } from "@/lib/db/client";
import { scrapeRuns, vendors } from "@/lib/db/schema";
import { eq, desc, gte } from "drizzle-orm";

export const dynamic = "force-dynamic";

function StatusBadge({ status }: { status: string }) {
  const color =
    status === "success"
      ? "bg-green-100 text-green-800"
      : status === "anomaly"
        ? "bg-yellow-100 text-yellow-800"
        : "bg-red-100 text-red-800";
  return <span className={`px-2 py-0.5 rounded text-xs ${color}`}>{status}</span>;
}

export default async function ScrapesPage() {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const rows = await db
    .select({
      vendorName: vendors.nameZh,
      vendorSlug: vendors.slug,
      status: scrapeRuns.status,
      url: scrapeRuns.url,
      errorMessage: scrapeRuns.errorMessage,
      startedAt: scrapeRuns.startedAt,
      changesDetected: scrapeRuns.changesDetected,
    })
    .from(scrapeRuns)
    .leftJoin(vendors, eq(scrapeRuns.vendorId, vendors.id))
    .where(gte(scrapeRuns.startedAt, since))
    .orderBy(desc(scrapeRuns.startedAt));

  const grouped = rows.reduce(
    (acc, r) => {
      const k = r.vendorSlug ?? "unknown";
      acc[k] ??= { name: r.vendorName ?? "?", runs: [] };
      acc[k].runs.push(r);
      return acc;
    },
    {} as Record<string, { name: string; runs: typeof rows }>,
  );

  const successRate = (runs: typeof rows) =>
    runs.length === 0
      ? 0
      : runs.filter((r) => r.status === "success").length / runs.length;

  return (
    <div>
      <header className="border-b px-6 py-10">
        <div className="text-xs font-semibold uppercase tracking-[0.24em] text-muted-foreground">
          Scrape Audit
        </div>
        <h1 className="mt-4 text-3xl font-bold">抓取记录（最近 7 天）</h1>
      </header>
      <div className="space-y-6 p-6">
      {Object.entries(grouped).map(([slug, { name, runs }]) => (
        <section key={slug} className="border p-4">
          <h2 className="font-semibold flex justify-between mb-2">
            <span>{name}</span>
            <span className="text-sm text-muted-foreground">
              {runs.length} 次 · 成功率 {(successRate(runs) * 100).toFixed(0)}%
            </span>
          </h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left p-1">时间</th>
                <th className="text-left p-1">状态</th>
                <th className="text-left p-1">变化</th>
                <th className="text-left p-1">错误</th>
              </tr>
            </thead>
            <tbody>
              {runs.slice(0, 10).map((r, i) => (
                <tr key={i} className="border-b">
                  <td className="p-1">{r.startedAt.toLocaleString()}</td>
                  <td className="p-1">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="p-1">{r.changesDetected ? "✓" : "—"}</td>
                  <td className="p-1 text-red-600 truncate max-w-md">
                    {r.errorMessage ?? "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      </div>
    </div>
  );
}
