"use client";

import { useQueryStates, parseAsInteger, parseAsStringEnum } from "nuqs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslations } from "next-intl";
import { AdvancedPanel } from "./advanced-panel";

export function InputForm() {
  const t = useTranslations("calculator");
  const [{ team_size, daily_tokens, currency: _currency, tier: _tier }, setParams] = useQueryStates({
    team_size: parseAsInteger.withDefault(10),
    daily_tokens: parseAsInteger.withDefault(80000),
    currency: parseAsStringEnum(["USD", "CNY"]).withDefault("CNY"),
    tier: parseAsStringEnum(["lightweight", "midrange", "flagship_coding"]).withDefault("flagship_coding"),
  });

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label>{t("team_size")}</Label>
          <Input
            type="number"
            value={team_size}
            min={1}
            max={10000}
            onChange={(e) => setParams({ team_size: Number(e.target.value) })}
          />
        </div>
        <div>
          <Label>{t("daily_tokens")}</Label>
          <Input
            type="number"
            value={daily_tokens}
            min={1000}
            max={10_000_000}
            step={1000}
            onChange={(e) => setParams({ daily_tokens: Number(e.target.value) })}
          />
        </div>
      </div>
      <AdvancedPanel />
    </div>
  );
}
