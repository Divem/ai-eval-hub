import { db } from "@/lib/db/client";
import { pricingPlans, products, vendors } from "@/lib/db/schema";
import { eq, and, inArray } from "drizzle-orm";

export async function listCurrentPlans() {
  return db.select({
    plan: pricingPlans,
    product: products,
    vendor: vendors,
  })
    .from(pricingPlans)
    .innerJoin(products, eq(products.id, pricingPlans.productId))
    .innerJoin(vendors, eq(vendors.id, products.vendorId))
    .where(and(
      eq(pricingPlans.isCurrent, true),
      inArray(pricingPlans.approvalStatus, ["auto_approved", "approved"]),
    ));
}

export async function listPlansByApprovalStatus(status: "pending" | "approved" | "rejected" | "auto_approved") {
  return db.select().from(pricingPlans).where(eq(pricingPlans.approvalStatus, status));
}

export async function insertPricingPlan(input: typeof pricingPlans.$inferInsert) {
  const [row] = await db.insert(pricingPlans).values(input).returning();
  return row;
}

export async function updatePlanApproval(id: string, status: "approved" | "rejected") {
  const [row] = await db.update(pricingPlans)
    .set({ approvalStatus: status, isCurrent: status === "approved", updatedAt: new Date() })
    .where(eq(pricingPlans.id, id))
    .returning();
  return row;
}

export async function updatePricingPlan(id: string, input: Partial<typeof pricingPlans.$inferInsert>) {
  const [row] = await db.update(pricingPlans)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(pricingPlans.id, id))
    .returning();
  return row ?? null;
}

export async function deletePricingPlan(id: string) {
  const [row] = await db.delete(pricingPlans)
    .where(eq(pricingPlans.id, id))
    .returning();
  return row ?? null;
}

export async function getCurrentPlanByProduct(productId: string, slug: string) {
  const rows = await db.select().from(pricingPlans)
    .where(and(
      eq(pricingPlans.productId, productId),
      eq(pricingPlans.slug, slug),
      eq(pricingPlans.isCurrent, true),
    )).limit(1);
  return rows[0] ?? null;
}
