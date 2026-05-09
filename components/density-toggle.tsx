"use client";

import { Rows3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDensity } from "@/components/density-provider";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export function DensityToggle({ iconOnly = false }: { iconOnly?: boolean }) {
  const { density, toggleDensity } = useDensity();
  const compact = density === "compact";
  const label = compact ? "舒适模式" : "紧凑模式";
  const control = (
    <Button
      type="button"
      variant="ghost"
      size={iconOnly ? "icon" : "sm"}
      aria-label={label}
      aria-pressed={compact}
      onClick={toggleDensity}
      className={cn("density-toggle rounded-none", iconOnly && "h-9 w-9 px-0")}
    >
      <Rows3 className="h-4 w-4" />
      {!iconOnly && (
        <>
          <span className="hidden md:inline">{label}</span>
          <span className="md:hidden">{compact ? "舒适" : "紧凑"}</span>
        </>
      )}
    </Button>
  );

  if (!iconOnly) return control;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>{control}</TooltipTrigger>
        <TooltipContent side="right">切换紧凑模式</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
