import { db } from "@/lib/db/client";
import { scrapeRuns } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";

export async function listRecentRuns(limit = 50) {
  return db.select().from(scrapeRuns).orderBy(desc(scrapeRuns.startedAt)).limit(limit);
}

export async function listRunsByVendor(vendorId: string, limit = 30) {
  return db.select().from(scrapeRuns)
    .where(eq(scrapeRuns.vendorId, vendorId))
    .orderBy(desc(scrapeRuns.startedAt)).limit(limit);
}

export async function insertScrapeRun(input: typeof scrapeRuns.$inferInsert) {
  const [row] = await db.insert(scrapeRuns).values(input).returning();
  return row;
}

export async function finalizeScrapeRun(id: string, patch: Partial<typeof scrapeRuns.$inferInsert>) {
  const [row] = await db.update(scrapeRuns).set({ ...patch, finishedAt: new Date() })
    .where(eq(scrapeRuns.id, id)).returning();
  return row;
}
