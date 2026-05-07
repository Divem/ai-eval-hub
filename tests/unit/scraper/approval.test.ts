import { describe, it, expect } from "vitest";
import { decideApproval } from "@/lib/scraper/approval";

describe("decideApproval", () => {
  it("auto when < 5%", () => {
    expect(decideApproval({ changes: [{ field: "x", old: 100, new: 103, pct: 3 }], added: [], removed: [] })).toBe("auto_approved");
  });
  it("pending when ≥ 5%", () => {
    expect(decideApproval({ changes: [{ field: "x", old: 100, new: 95, pct: -5 }], added: [], removed: [] })).toBe("pending");
  });
  it("pending when added", () => {
    expect(decideApproval({ changes: [], added: ["new-plan"], removed: [] })).toBe("pending");
  });
  it("pending when removed", () => {
    expect(decideApproval({ changes: [], added: [], removed: ["old-plan"] })).toBe("pending");
  });
  it("auto when no diff", () => {
    expect(decideApproval({ changes: [], added: [], removed: [] })).toBe("auto_approved");
  });
});
