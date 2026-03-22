export interface AerodromePosition {
  poolAddress: string;
  poolName: string;
  token0: string;
  token1: string;
  liquidity: string;
  valueUSD: number;
  share: number;
}

export interface RiskFactor {
  id: string;
  label: string;
  score: number;
  severity: "low" | "medium" | "high" | "critical";
  description: string;
  actionable: boolean;
}

export interface Action {
  id: string;
  label: string;
  description: string;
  type: "reduce_lp" | "rebalance" | "remove_position" | "swap" | "revoke_approval" | "general";
  poolAddress?: string | null;
  params: Record<string, string | number>;
}

export interface WalletMeta {
  txCount: number;
  walletAgeDays: number | null;
  isCompromised: boolean;
  checkedAt: number;
}

export interface ScanResult {
  walletAddress: string;
  chainId: number;
  riskScore: number;
  riskLabel: "Safe" | "Low" | "Medium" | "High" | "Critical";
  positions: AerodromePosition[];
  riskFactors: RiskFactor[];
  insights: string[];
  suggestedActions: Action[];
  walletMeta: WalletMeta;
  scannedAt: number;
}

export interface SimulationResult {
  success: boolean;
  engine: "tenderly" | "estimated";
  before: { riskScore: number; totalValueUSD: number; lpExposure: number };
  after:  { riskScore: number; totalValueUSD: number; lpExposure: number };
  gasEstimate: string;
  warnings: string[];
}

export interface EscrowState {
  balance: bigint;
  freeScansLeft: number;
  canScan: boolean;
  scanFee: bigint;
  totalScans: number;
  mode: "freemium" | "pay-per-scan";
}