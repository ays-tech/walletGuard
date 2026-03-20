// This file is kept for the computeRawSignals helper used by the risk engine.
// Position fetching has moved to src/lib/positions.ts (Alchemy API).
import type { AerodromePosition } from "@/types";

export function computeRawSignals(positions: AerodromePosition[]) {
  const stables = ["USDC", "USDT", "DAI", "LUSD", "crvUSD", "FRAX", "USDbC"];
  const maxConcentration = positions.length > 0
    ? Math.max(...positions.map(p => p.share))
    : 0;

  const hasVolatilePairs = positions.some(
    p => !stables.includes(p.token0.toUpperCase()) || !stables.includes(p.token1.toUpperCase())
  );

  return {
    positionCount: positions.length,
    maxConcentration,
    hasVolatilePairs,
    totalValueUSD: positions.reduce((s, p) => s + p.valueUSD, 0),
  };
}