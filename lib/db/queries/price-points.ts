import { db } from "@/lib/db/client";
import { pricePoints } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

export async function listPricePoints(planId: string, limit = 90) {
  return db.select().from(pricePoints)
    .where(eq(pricePoints.pricingPlanId, planId))
    .orderBy(desc(pricePoints.capturedAt))
    .limit(limit);
}

export async function getLatestPoint(planId: string) {
  const rows = await db.select().from(pricePoints)
    .where(eq(pricePoints.pricingPlanId, planId))
    .orderBy(desc(pricePoints.capturedAt)).limit(1);
  return rows[0] ?? null;
}

export async function insertPricePoint(input: typeof pricePoints.$inferInsert) {
  const [row] = await db.insert(pricePoints).values(input).returning();
  return row;
}
