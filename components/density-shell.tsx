"use client";

import { useDensity } from "@/components/density-provider";
import { cn } from "@/lib/utils";

export function DensityShell({
  children,
  className,
  testId,
}: {
  children: React.ReactNode;
  className?: string;
  testId: string;
}) {
  const { density } = useDensity();

  return (
    <div data-testid={testId} data-density={density} className={cn(className)}>
      {children}
    </div>
  );
}
