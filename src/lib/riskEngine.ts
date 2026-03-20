import type { AerodromePosition, RiskFactor } from "@/types";

interface RiskEngineResult {
  riskScore: number;
  riskLabel: "Safe" | "Low" | "Medium" | "High" | "Critical";
  riskFactors: RiskFactor[];
}

export function computeRiskScore(positions: AerodromePosition[]): RiskEngineResult {
  const factors: RiskFactor[] = [];
  let totalScore = 0;

  // ── Rule 1: No positions ──────────────────────────────────────────────────
  if (positions.length === 0) {
    return {
      riskScore: 0,
      riskLabel: "Safe",
      riskFactors: [{
        id: "no_positions",
        label: "No Active Positions",
        score: 0,
        severity: "low",
        description: "No Aerodrome LP positions found. Nothing to assess.",
        actionable: false,
      }],
    };
  }

  // ── Rule 2: Single-pool concentration ────────────────────────────────────
  const maxConc = Math.max(...positions.map(p => p.share));
  if (maxConc >= 80) {
    const s = 40;
    totalScore += s;
    factors.push({ id: "high_concentration", label: "Extreme Concentration", score: s, severity: "critical", description: `One pool holds ${maxConc.toFixed(1)}% of your portfolio. A single exploit or depeg wipes most of your value.`, actionable: true });
  } else if (maxConc >= 60) {
    const s = 25;
    totalScore += s;
    factors.push({ id: "high_concentration", label: "High Concentration", score: s, severity: "high", description: `One pool holds ${maxConc.toFixed(1)}% of your portfolio. Consider spreading across more pools.`, actionable: true });
  } else if (maxConc >= 40) {
    const s = 12;
    totalScore += s;
    factors.push({ id: "medium_concentration", label: "Moderate Concentration", score: s, severity: "medium", description: `Your largest position is ${maxConc.toFixed(1)}% of portfolio. Acceptable but worth monitoring.`, actionable: false });
  }

  // ── Rule 3: Volatile pairs ────────────────────────────────────────────────
  const stables = ["USDC", "USDT", "DAI", "LUSD", "crvUSD", "FRAX", "USDbC"];
  const volatilePairs = positions.filter(p =>
    !stables.includes(p.token0.toUpperCase()) || !stables.includes(p.token1.toUpperCase())
  );
  const volatileShare = volatilePairs.reduce((s, p) => s + p.share, 0);

  if (volatileShare >= 75) {
    const s = 25;
    totalScore += s;
    factors.push({ id: "volatile_exposure", label: "High Volatile Exposure", score: s, severity: "high", description: `${volatileShare.toFixed(0)}% of your LP value is in volatile pairs. Impermanent loss risk is significant.`, actionable: true });
  } else if (volatileShare >= 40) {
    const s = 12;
    totalScore += s;
    factors.push({ id: "volatile_exposure", label: "Moderate Volatile Exposure", score: s, severity: "medium", description: `${volatileShare.toFixed(0)}% of your LP is in volatile pairs. Monitor for impermanent loss.`, actionable: false });
  }

  // ── Rule 4: Too few positions (undiversified) ─────────────────────────────
  if (positions.length === 1) {
    const s = 15;
    totalScore += s;
    factors.push({ id: "undiversified", label: "Single Position", score: s, severity: "medium", description: "All liquidity is in one pool. Diversifying reduces protocol-specific risk.", actionable: true });
  }

  // ── Rule 5: Impermanent loss proxy (non-stable/stable pairs) ─────────────
  const mixedPairs = positions.filter(p =>
    (stables.includes(p.token0.toUpperCase()) && !stables.includes(p.token1.toUpperCase())) ||
    (!stables.includes(p.token0.toUpperCase()) && stables.includes(p.token1.toUpperCase()))
  );
  if (mixedPairs.length > 0) {
    const s = 8;
    totalScore += s;
    factors.push({ id: "il_risk", label: "Impermanent Loss Risk", score: s, severity: "low", description: `${mixedPairs.length} mixed (token/stable) pair(s) detected. Price divergence causes impermanent loss.`, actionable: false });
  }

  // ── Rule 6: Total value at risk ───────────────────────────────────────────
  const totalValue = positions.reduce((s, p) => s + p.valueUSD, 0);
  if (totalValue > 50000) {
    const s = 10;
    totalScore += s;
    factors.push({ id: "high_value", label: "Large Position Value", score: s, severity: "medium", description: `$${totalValue.toLocaleString()} in LP positions. High-value positions warrant extra monitoring.`, actionable: false });
  }

  // ── Clamp and label ───────────────────────────────────────────────────────
  const riskScore = Math.min(100, Math.round(totalScore));
  const riskLabel =
    riskScore < 15 ? "Safe" :
    riskScore < 35 ? "Low" :
    riskScore < 55 ? "Medium" :
    riskScore < 75 ? "High" : "Critical";

  return { riskScore, riskLabel, riskFactors: factors };
}