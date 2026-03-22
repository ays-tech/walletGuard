"use client";
import { useState, useCallback } from "react";
import type { ScanResult } from "@/types";

export function useScan() {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scan = useCallback(async (walletAddress: string, chainId = 84532) => {
    setLoading(true);
    setError(null);
    try {
      // Charge escrow (best-effort — scan continues even if this fails on testnet)
      try {
        await fetch("/api/charge", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-secret": process.env.NEXT_PUBLIC_INTERNAL_SECRET || "",
          },
          body: JSON.stringify({ userAddress: walletAddress }),
        });
      } catch {
        console.warn("[scan] Charge skipped");
      }

      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletAddress, chainId }),
      });

      if (!res.ok) throw new Error(`Scan failed: ${res.status}`);
      const data: ScanResult = await res.json();
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Scan failed");
    } finally {
      setLoading(false);
    }
  }, []);

  return { result, loading, error, scan };
}