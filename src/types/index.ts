export interface AerodromePosition {
  poolAddress: string;
  poolName: string;
  token0: string;
  token1: string;
  liquidity: string;
  valueUSD: number;
  share: number; // % of total portfolio
}

export interface RiskFactor {
  id: string;
  label: string;
  score: number;      // 0-100 (100 = most risky)
  severity: "low" | "medium" | "high" | "critical";
  description: string;
  actionable: boolean;
}

export interface ScanResult {
  walletAddress: string;
  riskScore: number;          // 0-100
  riskLabel: "Safe" | "Low" | "Medium" | "High" | "Critical";
  positions: AerodromePosition[];
  riskFactors: RiskFactor[];
  insights: string[];         // Claude's plain-English bullets
  suggestedActions: Action[];
  scannedAt: number;
}

export interface Action {
  id: string;
  label: string;
  description: string;
  type: "reduce_lp" | "rebalance" | "remove_position" | "swap";
  poolAddress?: string;
  params: Record<string, string | number>;
}

export interface SimulationResult {
  success: boolean;
  engine: "tenderly" | "estimated";
  before: {
    riskScore: number;
    totalValueUSD: number;
    lpExposure: number;
  };
  after: {
    riskScore: number;
    totalValueUSD: number;
    lpExposure: number;
  };
  gasEstimate: string;
  warnings: string[];
}

export interface EscrowState {
  balance: bigint;        // in USDC 6-decimal
  freeScansLeft: number;
  canScan: boolean;
  scanFee: bigint;
  totalScans: number;
  mode: "freemium" | "pay-per-scan";
}
