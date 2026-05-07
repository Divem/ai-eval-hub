import type { pricingPlans } from "@/lib/db/schema";

export function calcConfidence(plan: typeof pricingPlans.$inferSelect, latestPointDate?: Date): "high" | "medium" | "low" {
  if (plan.source === "manual" || plan.source === "admin_override") return "low";
  if (!latestPointDate) return "low";
  const ageDays = (Date.now() - latestPointDate.getTime()) / 86400000;
  if (ageDays < 7) return "high";
  if (ageDays < 14) return "medium";
  return "low";
}

export function freshnessDays(latestPointDate?: Date): number {
  if (!latestPointDate) return 999;
  return Math.round((Date.now() - latestPointDate.getTime()) / 86400000);
}
