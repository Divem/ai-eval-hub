type SanityResult = { ok: true } | { ok: false; reason: string };

function findModel(models: unknown[], name: string): Record<string, unknown> | undefined {
  return (models as Record<string, unknown>[]).find((p) => p.model === name);
}

export function sanityCheck(current: unknown, previous: unknown | null): SanityResult {
  const cur = current as Record<string, unknown>;
  const prev = previous as Record<string, unknown> | null;

  if (cur.billing_model === "per_token") {
    const data = cur.data as Record<string, unknown>;
    const models = (data.models ?? []) as Record<string, unknown>[];
    const prevModels = prev?.billing_model === "per_token"
      ? ((prev.data as Record<string, unknown>).models ?? []) as Record<string, unknown>[]
      : [];

    for (const m of models) {
      const input = m.input as number;
      const output = m.output as number;
      if (input <= 0 || output <= 0) return { ok: false, reason: `${m.model}: non-positive price` };
      const prevModel = findModel(prevModels, m.model as string);
      if (prevModel) {
        if (input >= (prevModel.input as number) * 100) return { ok: false, reason: `${m.model}: input price 100x spike` };
        if (output >= (prevModel.output as number) * 100) return { ok: false, reason: `${m.model}: output price 100x spike` };
      }
    }
    return { ok: true };
  }

  if (cur.billing_model === "per_seat_subscription") {
    const data = cur.data as Record<string, unknown>;
    const monthly = data.monthly_per_seat as number;
    if (monthly > 10000) return { ok: false, reason: "monthly_per_seat > $10000" };
    if (monthly <= 0) return { ok: false, reason: "non-positive monthly_per_seat" };
    return { ok: true };
  }

  if (cur.billing_model === "coding_plan_quota") {
    const data = cur.data as Record<string, unknown>;
    if ((data.monthly_price as number) <= 0 || (data.included_tokens as number) <= 0) {
      return { ok: false, reason: "non-positive price/tokens" };
    }
    return { ok: true };
  }

  return { ok: true };
}
