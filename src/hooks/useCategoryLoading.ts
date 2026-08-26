"use client";

import { useEffect, useState } from "react";
import { LOADING_SIMULATION_MS } from "@/lib/constants";

/** Brief skeleton-loading simulation whenever a dependency (category/filter/sort) changes. */
export function useCategoryLoading(...deps: unknown[]): boolean {
  const [loading, setLoading] = useState(true);
  const [prevDeps, setPrevDeps] = useState(deps);

  const changed =
    deps.length !== prevDeps.length || deps.some((d, i) => !Object.is(d, prevDeps[i]));

  if (changed) {
    setPrevDeps(deps);
    if (!loading) setLoading(true);
  }

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setLoading(false), LOADING_SIMULATION_MS);
    return () => clearTimeout(timer);
  }, [loading]);

  return loading;
}
