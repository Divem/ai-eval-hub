import { describe, it, expect, beforeEach } from "vitest";
import { checkBasicAuth } from "@/lib/auth/basic-auth";

describe("checkBasicAuth", () => {
  beforeEach(() => {
    process.env.ADMIN_BASIC_AUTH_USER = "admin";
    process.env.ADMIN_BASIC_AUTH_PASS = "secret";
  });
  it("accepts correct creds", () => {
    const header = "Basic " + Buffer.from("admin:secret").toString("base64");
    expect(checkBasicAuth(header)).toBe(true);
  });
  it("rejects wrong creds", () => {
    const header = "Basic " + Buffer.from("admin:wrong").toString("base64");
    expect(checkBasicAuth(header)).toBe(false);
  });
  it("rejects no header", () => {
    expect(checkBasicAuth(null)).toBe(false);
  });
});
