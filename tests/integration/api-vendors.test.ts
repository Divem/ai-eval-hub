import { describe, it, expect, vi } from "vitest";
import { GET } from "@/app/api/vendors/route";

vi.mock("@/lib/db/queries/vendors", () => ({
  listActiveVendors: vi.fn(async () => [
    { id: "1", slug: "test", nameZh: "测试", nameEn: "Test", category: "overseas_model", isActive: true, preferredParserModel: "haiku-4-5", createdAt: new Date(), updatedAt: new Date() },
  ]),
}));

describe("/api/vendors", () => {
  it("returns 200 with vendors array", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.vendors)).toBe(true);
    expect(body.vendors[0].slug).toBe("test");
  });
});
