"use client";
import { useState, useCallback } from "react";
import type { ScanResult } from "@/types";

export function useScan() {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scan = useCallback(async (walletAddress: string) => {
    setLoading(true);
    setError(null);
    try {
      // Charge via relayer first
      await fetch("/api/charge", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-internal-secret": "" },
        body: JSON.stringify({ userAddress: walletAddress }),
      });

      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletAddress }),
      });

      if (!res.ok) throw new Error("Scan failed");
      const data: ScanResult = await res.json();
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, []);

  return { result, loading, error, scan };
}
