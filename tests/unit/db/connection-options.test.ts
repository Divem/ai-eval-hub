import { describe, expect, test } from "vitest";
import { resolveDbMaxConnections } from "@/lib/db/connection-options";

describe("resolveDbMaxConnections", () => {
  test("defaults to one connection per process", () => {
    expect(resolveDbMaxConnections(undefined)).toBe(1);
  });

  test("uses a positive integer override", () => {
    expect(resolveDbMaxConnections("4")).toBe(4);
  });

  test("ignores invalid overrides", () => {
    expect(resolveDbMaxConnections("0")).toBe(1);
    expect(resolveDbMaxConnections("-1")).toBe(1);
    expect(resolveDbMaxConnections("abc")).toBe(1);
  });
});
