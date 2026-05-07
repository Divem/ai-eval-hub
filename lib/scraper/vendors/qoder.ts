import type { vendors } from "@/lib/db/schema";
import { runVendorPipeline } from "../pipeline";

export const runPipeline = (v: typeof vendors.$inferSelect) =>
  runVendorPipeline(v, { selector: "[data-pricing]" });
