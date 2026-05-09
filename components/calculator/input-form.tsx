"use client";

import { RotateCcw } from "lucide-react";
import { useQueryStates, parseAsFloat, parseAsInteger, parseAsStringEnum } from "nuqs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslations } from "next-intl";
import { AdvancedPanel } from "./advanced-panel";

export function InputForm() {
  const t = useTranslations("calculator");
  const [{ team_size, daily_tokens, currency, tier }, setParams] = useQueryStates({
    team_size: parseAsInteger.withDefault(10),
    daily_tokens: parseAsInteger.withDefault(80000),
    currency: parseAsStringEnum(["USD", "CNY"]).withDefault("CNY"),
    tier: parseAsStringEnum(["lightweight", "midrange", "flagship_coding"]).withDefault("flagship_coding"),
    price_discount: parseAsFloat.withDefault(1),
  });

  return (
    <div className="space-y-8 p-4 md:p-8 lg:sticky lg:top-16">
      <div>
        <div className="mb-4 text-xs font-semibold uppercase tracking-[0.24em] text-muted-foreground">
          Parameters
        </div>
        <h1 className="text-2xl font-bold">成本评估模型参数</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          每次输入变化都会重新计算下方对比表的月度团队总成本。
        </p>
      </div>

      <div className="space-y-6 border-y py-6">
        <div>
          <Label className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
            {t("team_size")}
          </Label>
          <Input
            type="number"
            value={team_size}
            min={1}
            max={10000}
            className="mt-2 h-12 rounded-none text-base"
            onChange={(e) => setParams({ team_size: Number(e.target.value) })}
          />
          <div className="mt-2 text-xs text-muted-foreground">人</div>
        </div>
        <div>
          <Label className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
            {t("daily_tokens")}
          </Label>
          <Input
            type="number"
            value={daily_tokens}
            min={1000}
            max={10_000_000}
            step={1000}
            className="mt-2 h-12 rounded-none text-base"
            onChange={(e) => setParams({ daily_tokens: Number(e.target.value) })}
          />
          <div className="mt-2 text-xs text-muted-foreground">
            = {(daily_tokens / 1000).toFixed(1)}K / 人 / 天
          </div>
        </div>
      </div>

      <AdvancedPanel />

      <div>
        <Label className="text-xs uppercase tracking-[0.18em] text-muted-foreground">模型档位偏好</Label>
        <div className="mt-3 grid grid-cols-3 border">
          {[
            ["flagship_coding", "旗舰"],
            ["midrange", "平衡"],
            ["lightweight", "经济"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`h-11 border-r text-sm last:border-r-0 ${tier === value ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
              onClick={() => setParams({ tier: value as typeof tier })}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label className="text-xs uppercase tracking-[0.18em] text-muted-foreground">显示币种</Label>
        <div className="mt-3 grid grid-cols-2 border">
          {(["CNY", "USD"] as const).map((value) => (
            <button
              key={value}
              type="button"
              className={`h-11 border-r text-sm last:border-r-0 ${currency === value ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
              onClick={() => setParams({ currency: value })}
            >
              {value === "CNY" ? "¥ CNY" : "$ USD"}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        className="flex h-11 w-full items-center justify-center gap-2 border text-sm font-medium hover:bg-muted"
        onClick={() => setParams({
          team_size: 30,
          daily_tokens: 80000,
          currency: "CNY",
          tier: "midrange",
          price_discount: 1,
        })}
      >
        <RotateCcw className="h-4 w-4" />
        重置默认参数
      </button>
    </div>
  );
}
