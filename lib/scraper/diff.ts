type PerTokenJsonb = {
  billing_model: "per_token";
  data: { models: Array<{ model: string; input: number; output: number; cache_read?: number; unit: string }> };
};

type SeatJsonb = {
  billing_model: "per_seat_subscription";
  data: { monthly_per_seat: number; yearly_per_seat?: number; currency: string; included_quota: string | number };
};

export type DiffResult = {
  changes: Array<{ field: string; old: number; new: number; pct: number }>;
  added: string[];
  removed: string[];
};

export function diffPricing(before: unknown, after: unknown): DiffResult {
  const b = before as Record<string, unknown>;
  const a = after as Record<string, unknown>;
  if (b.billing_model !== a.billing_model) {
    return { changes: [], added: ["billing_model_changed"], removed: [] };
  }
  if (b.billing_model === "per_token") return diffPerToken(b as unknown as PerTokenJsonb, a as unknown as PerTokenJsonb);
  if (b.billing_model === "per_seat_subscription") return diffPerSeat(b as unknown as SeatJsonb, a as unknown as SeatJsonb);
  // 其它 billing_model 简化：仅做 stringify 比较
  const same = JSON.stringify(before) === JSON.stringify(after);
  return same
    ? { changes: [], added: [], removed: [] }
    : { changes: [{ field: "pricing_jsonb", old: 0, new: 0, pct: Infinity }], added: [], removed: [] };
}

function diffPerToken(b: PerTokenJsonb, a: PerTokenJsonb): DiffResult {
  const beforeMap = new Map(b.data.models.map((m) => [m.model, m]));
  const afterMap = new Map(a.data.models.map((m) => [m.model, m]));
  const changes: DiffResult["changes"] = [];
  const added: string[] = [];
  const removed: string[] = [];

  for (const [name, m] of afterMap) {
    if (!beforeMap.has(name)) { added.push(name); continue; }
    const old = beforeMap.get(name)!;
    for (const f of ["input", "output", "cache_read"] as const) {
      const o = (old as Record<string, unknown>)[f]; const n = (m as Record<string, unknown>)[f];
      if (typeof o === "number" && typeof n === "number" && o !== n) {
        changes.push({ field: `${name}.${f}`, old: o, new: n, pct: ((n - o) / o) * 100 });
      }
    }
  }
  for (const name of beforeMap.keys()) {
    if (!afterMap.has(name)) removed.push(name);
  }
  return { changes, added, removed };
}

function diffPerSeat(b: SeatJsonb, a: SeatJsonb): DiffResult {
  const changes: DiffResult["changes"] = [];
  if (b.data.monthly_per_seat !== a.data.monthly_per_seat) {
    changes.push({
      field: "monthly_per_seat",
      old: b.data.monthly_per_seat, new: a.data.monthly_per_seat,
      pct: ((a.data.monthly_per_seat - b.data.monthly_per_seat) / b.data.monthly_per_seat) * 100,
    });
  }
  return { changes, added: [], removed: [] };
}

export function maxPctChange(d: DiffResult): number {
  if (d.added.length || d.removed.length) return Infinity;
  if (!d.changes.length) return 0;
  return Math.max(...d.changes.map((c) => Math.abs(c.pct)));
}
