import { db } from "@/lib/db/client";
import { products } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export async function listProductsByVendor(vendorId: string) {
  return db.select().from(products).where(eq(products.vendorId, vendorId));
}

export async function getProductBySlug(vendorId: string, slug: string) {
  const rows = await db.select().from(products)
    .where(and(eq(products.vendorId, vendorId), eq(products.slug, slug))).limit(1);
  return rows[0] ?? null;
}

export async function insertProduct(input: typeof products.$inferInsert) {
  const [row] = await db.insert(products).values(input).returning();
  return row;
}
