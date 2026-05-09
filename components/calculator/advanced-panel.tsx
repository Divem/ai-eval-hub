"use client";

import { useQueryStates, parseAsFloat, parseAsInteger } from "nuqs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";

export function AdvancedPanel() {
  const t = useTranslations("calculator");
  const [open, setOpen] = useState(false);
  const [{ input_ratio, working_days, cache_hit, price_discount }, setParams] = useQueryStates({
    input_ratio: parseAsFloat.withDefault(0.7),
    working_days: parseAsInteger.withDefault(22),
    cache_hit: parseAsFloat.withDefault(0.3),
    price_discount: parseAsFloat.withDefault(1),
  });

  return (
    <div>
      <button
        className="flex w-full items-center justify-between text-sm font-medium"
        onClick={() => setOpen(!open)}
        type="button"
      >
        <span>{t("advanced")}</span>
        <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="mt-5 space-y-6 text-sm">
          <div>
            <Label className="flex justify-between text-xs uppercase tracking-[0.18em] text-muted-foreground">
              {t("input_ratio")} ({(input_ratio * 100).toFixed(0)}/{((1 - input_ratio) * 100).toFixed(0)})
            </Label>
            <Input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={input_ratio}
              className="mt-3"
              onChange={(e) => setParams({ input_ratio: Number(e.target.value) })}
            />
          </div>
          <div>
            <Label className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{t("working_days")}</Label>
            <Input
              type="number"
              min={1}
              max={31}
              value={working_days}
              className="mt-2 h-11 rounded-none"
              onChange={(e) => setParams({ working_days: Number(e.target.value) })}
            />
          </div>
          <div>
            <Label className="flex justify-between text-xs uppercase tracking-[0.18em] text-muted-foreground">
              {t("cache_hit")} {(cache_hit * 100).toFixed(0)}%
            </Label>
            <Input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={cache_hit}
              className="mt-3"
              onChange={(e) => setParams({ cache_hit: Number(e.target.value) })}
            />
          </div>
          <div>
            <Label className="flex justify-between text-xs uppercase tracking-[0.18em] text-muted-foreground">
              {t("price_discount")} {(price_discount * 100).toFixed(0)}%
            </Label>
            <Input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={price_discount}
              className="mt-3"
              onChange={(e) => setParams({ price_discount: Number(e.target.value) })}
            />
          </div>
        </div>
      )}
    </div>
  );
}
