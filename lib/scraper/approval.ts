import type { DiffResult } from "./diff";
import { maxPctChange } from "./diff";

export const APPROVAL_PCT_THRESHOLD = 5;

export function decideApproval(diff: DiffResult): "auto_approved" | "pending" {
  if (diff.added.length > 0 || diff.removed.length > 0) return "pending";
  const max = maxPctChange(diff);
  return max < APPROVAL_PCT_THRESHOLD ? "auto_approved" : "pending";
}
