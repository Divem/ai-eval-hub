import { db } from "@/lib/db/client";
import { pricingPlans } from "@/lib/db/schema";
import { and, eq, ne } from "drizzle-orm";

export async function approveStagingPlan(planId: string, approver: string) {
  const [plan] = await db.select().from(pricingPlans).where(eq(pricingPlans.id, planId));
  if (!plan) throw new Error(`plan ${planId} not found`);
  if (plan.approvalStatus !== "pending") {
    throw new Error(`plan ${planId} is ${plan.approvalStatus}, not pending`);
  }
  const today = new Date().toISOString().slice(0, 10);
  await db.transaction(async (tx) => {
    await tx.update(pricingPlans)
      .set({ isCurrent: false, effectiveTo: today, updatedAt: new Date() })
      .where(and(
        eq(pricingPlans.productId, plan.productId),
        eq(pricingPlans.slug, plan.slug),
        eq(pricingPlans.isCurrent, true),
        ne(pricingPlans.id, plan.id),
      ));
    await tx.update(pricingPlans)
      .set({
        approvalStatus: "approved",
        isCurrent: true,
        notes: `approved by ${approver} at ${new Date().toISOString()}`,
        updatedAt: new Date(),
      })
      .where(eq(pricingPlans.id, plan.id));
  });
}

export async function rejectStagingPlan(planId: string, approver: string, reason: string) {
  await db.update(pricingPlans)
    .set({
      approvalStatus: "rejected",
      isCurrent: false,
      notes: `rejected by ${approver}: ${reason}`,
      updatedAt: new Date(),
    })
    .where(eq(pricingPlans.id, planId));
}
