"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type DensityMode = "comfortable" | "compact";

type DensityContextValue = {
  density: DensityMode;
  setDensity: (density: DensityMode) => void;
  toggleDensity: () => void;
};

const STORAGE_KEY = "ai-eval-hub-density";

const DensityContext = createContext<DensityContextValue | null>(null);

export function DensityProvider({ children }: { children: React.ReactNode }) {
  const [density, setDensityState] = useState<DensityMode>("comfortable");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "compact" || stored === "comfortable") {
      setDensityState(stored);
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.density = density;
  }, [density]);

  const value = useMemo<DensityContextValue>(() => {
    const setDensity = (nextDensity: DensityMode) => {
      setDensityState(nextDensity);
      window.localStorage.setItem(STORAGE_KEY, nextDensity);
    };

    return {
      density,
      setDensity,
      toggleDensity: () => setDensity(density === "compact" ? "comfortable" : "compact"),
    };
  }, [density]);

  return <DensityContext.Provider value={value}>{children}</DensityContext.Provider>;
}

export function useDensity() {
  const context = useContext(DensityContext);
  if (!context) {
    throw new Error("useDensity must be used within DensityProvider");
  }
  return context;
}
