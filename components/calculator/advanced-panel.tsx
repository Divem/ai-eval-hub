"use client";

import { useQueryStates, parseAsFloat, parseAsInteger } from "nuqs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useTranslations } from "next-intl";

export function AdvancedPanel() {
  const t = useTranslations("calculator");
  const [open, setOpen] = useState(false);
  const [{ input_ratio, working_days, cache_hit }, setParams] = useQueryStates({
    input_ratio: parseAsFloat.withDefault(0.7),
    working_days: parseAsInteger.withDefault(22),
    cache_hit: parseAsFloat.withDefault(0.3),
  });

  return (
    <div className="border-t pt-4">
      <button className="text-sm font-medium mb-2" onClick={() => setOpen(!open)}>
        {open ? "▾" : "▸"} {t("advanced")}
      </button>
      {open && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <Label>
              {t("input_ratio")} ({(input_ratio * 100).toFixed(0)}/{((1 - input_ratio) * 100).toFixed(0)})
            </Label>
            <Input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={input_ratio}
              onChange={(e) => setParams({ input_ratio: Number(e.target.value) })}
            />
          </div>
          <div>
            <Label>{t("working_days")}</Label>
            <Input
              type="number"
              min={1}
              max={31}
              value={working_days}
              onChange={(e) => setParams({ working_days: Number(e.target.value) })}
            />
          </div>
          <div>
            <Label>
              {t("cache_hit")} {(cache_hit * 100).toFixed(0)}%
            </Label>
            <Input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={cache_hit}
              onChange={(e) => setParams({ cache_hit: Number(e.target.value) })}
            />
          </div>
        </div>
      )}
    </div>
  );
}
