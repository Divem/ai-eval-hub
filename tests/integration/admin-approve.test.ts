import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/admin/approve", () => ({
  approveStagingPlan: vi.fn(async () => {}),
  rejectStagingPlan: vi.fn(async () => {}),
}));

import { POST as approvePOST } from "@/app/api/admin/approve/route";
import { POST as rejectPOST } from "@/app/api/admin/reject/route";

describe("POST /api/admin/approve", () => {
  it("returns ok after approving", async () => {
    const req = new Request("http://localhost/api/admin/approve", {
      method: "POST",
      body: JSON.stringify({ planId: "plan-1" }),
    });
    const res = await approvePOST(req as any);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
  });
});

describe("POST /api/admin/reject", () => {
  it("returns ok after rejecting with reason", async () => {
    const req = new Request("http://localhost/api/admin/reject", {
      method: "POST",
      body: JSON.stringify({ planId: "plan-1", reason: "异常变化幅度" }),
    });
    const res = await rejectPOST(req as any);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
  });
});
