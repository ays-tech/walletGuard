import type { AerodromePosition, RiskFactor } from "@/types";

interface RiskEngineResult {
  riskScore: number;
  riskLabel: "Safe" | "Low" | "Medium" | "High" | "Critical";
  riskFactors: RiskFactor[];
}

// ─── LP-specific risk rules (only run when positions exist) ───────────────────
export function computeLPRisk(positions: AerodromePosition[]): RiskFactor[] {
  if (positions.length === 0) return [];
  const factors: RiskFactor[] = [];

  // Concentration
  const maxConc = Math.max(...positions.map(p => p.share));
  if (maxConc >= 80) {
    factors.push({ id: "lp_concentration", label: "Extreme LP Concentration", score: 40, severity: "critical", description: `One pool holds ${maxConc.toFixed(1)}% of your LP portfolio. A single exploit or depeg event could wipe most of your value.`, actionable: true });
  } else if (maxConc >= 60) {
    factors.push({ id: "lp_concentration", label: "High LP Concentration", score: 25, severity: "high", description: `One pool holds ${maxConc.toFixed(1)}% of your LP portfolio. Consider spreading exposure across more pools.`, actionable: true });
  } else if (maxConc >= 40) {
    factors.push({ id: "lp_concentration", label: "Moderate LP Concentration", score: 10, severity: "medium", description: `Your largest position is ${maxConc.toFixed(1)}% of your LP portfolio — worth monitoring.`, actionable: false });
  }

  // Volatile pairs
  const stables = ["USDC","USDT","DAI","LUSD","crvUSD","FRAX","USDbC"];
  const volatileShare = positions
    .filter(p => !stables.includes(p.token0.toUpperCase()) || !stables.includes(p.token1.toUpperCase()))
    .reduce((s, p) => s + p.share, 0);

  if (volatileShare >= 75) {
    factors.push({ id: "volatile_exposure", label: "High Volatile Pair Exposure", score: 25, severity: "high", description: `${volatileShare.toFixed(0)}% of your LP value is in volatile pairs. Impermanent loss risk is significant during market swings.`, actionable: true });
  } else if (volatileShare >= 40) {
    factors.push({ id: "volatile_exposure", label: "Volatile Pair Exposure", score: 10, severity: "medium", description: `${volatileShare.toFixed(0)}% of your LP is in volatile pairs. Monitor for impermanent loss.`, actionable: false });
  }

  // Single position
  if (positions.length === 1) {
    factors.push({ id: "undiversified_lp", label: "Single LP Position", score: 15, severity: "medium", description: "All liquidity is concentrated in one pool. Diversifying across pools reduces protocol-specific risk.", actionable: true });
  }

  // Mixed pairs IL risk
  const mixedPairs = positions.filter(p =>
    (stables.includes(p.token0.toUpperCase()) && !stables.includes(p.token1.toUpperCase())) ||
    (!stables.includes(p.token0.toUpperCase()) && stables.includes(p.token1.toUpperCase()))
  );
  if (mixedPairs.length > 0) {
    factors.push({ id: "il_risk", label: "Impermanent Loss Risk", score: 8, severity: "low", description: `${mixedPairs.length} mixed (token/stable) pair(s) detected. Price divergence between paired assets causes impermanent loss.`, actionable: false });
  }

  return factors;
}

// ─── Master scorer: combines wallet + LP factors ──────────────────────────────
export function computeRiskScore(
  walletFactors: RiskFactor[],
  lpFactors: RiskFactor[]
): RiskEngineResult {
  const allFactors = [...walletFactors, ...lpFactors];

  if (allFactors.length === 0) {
    return {
      riskScore: 0,
      riskLabel: "Safe",
      riskFactors: [{
        id: "no_data",
        label: "No Risk Data",
        score: 0,
        severity: "low",
        description: "No positions or wallet activity found to assess.",
        actionable: false,
      }],
    };
  }

  // Weighted sum — critical factors count more
  const weightedScore = allFactors.reduce((sum, f) => {
    const weight = f.severity === "critical" ? 1.5 : f.severity === "high" ? 1.2 : 1.0;
    return sum + f.score * weight;
  }, 0);

  // Normalize to 0-100
  const riskScore = Math.min(100, Math.round(weightedScore / Math.max(allFactors.length, 1)));

  const riskLabel =
    riskScore < 15 ? "Safe" :
    riskScore < 35 ? "Low" :
    riskScore < 55 ? "Medium" :
    riskScore < 75 ? "High" : "Critical";

  return { riskScore, riskLabel, riskFactors: allFactors };
}