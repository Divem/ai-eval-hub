import { db } from "@/lib/db/client";
import { vendors } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function listActiveVendors() {
  return db.select().from(vendors).where(eq(vendors.isActive, true));
}

export async function getVendorBySlug(slug: string) {
  const rows = await db.select().from(vendors).where(eq(vendors.slug, slug)).limit(1);
  return rows[0] ?? null;
}

export async function insertVendor(input: typeof vendors.$inferInsert) {
  const [row] = await db.insert(vendors).values(input).returning();
  return row;
}
