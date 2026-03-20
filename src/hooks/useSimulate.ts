"use client";
import { useState, useCallback } from "react";
import type { Action, SimulationResult } from "@/types";

export function useSimulate() {
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);

  const simulate = useCallback(async (walletAddress: string, action: Action, currentRiskScore: number) => {
    setLoading(true);
    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletAddress, action, currentRiskScore }),
      });
      const data: SimulationResult = await res.json();
      setResult(data);
    } catch {
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = () => setResult(null);
  return { result, loading, simulate, reset };
}
