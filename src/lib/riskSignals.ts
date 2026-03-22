/**
 * riskSignals.ts
 * All 6 risk signal fetchers. Each returns a partial RiskFactor[].
 * Called in parallel from the scan route.
 */

import { createPublicClient, http } from "viem";
import { baseSepolia, base } from "wagmi/chains";
import type { RiskFactor, AerodromePosition } from "@/types";

const ALCHEMY_KEY = process.env.ALCHEMY_API_KEY;
const CHAINABUSE_KEY = process.env.CHAINABUSE_API_KEY;

function rpcUrl(chainId: number) {
  return chainId === 8453
    ? `https://base-mainnet.g.alchemy.com/v2/${ALCHEMY_KEY}`
    : `https://base-sepolia.g.alchemy.com/v2/${ALCHEMY_KEY}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. WALLET COMPROMISE CHECK — Chainabuse
// ─────────────────────────────────────────────────────────────────────────────
export async function checkWalletCompromise(wallet: string): Promise<RiskFactor[]> {
  try {
    if (!CHAINABUSE_KEY) {
      // Fallback: check against known public blacklists via free endpoint
      const res = await fetch(
        `https://api.gopluslabs.io/api/v1/address_security/${wallet}?chain_id=8453`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (res.ok) {
        const data = await res.json();
        const r = data.result ?? {};
        const flags = [];
        if (r.blacklist_doubt === "1") flags.push("flagged on blacklist");
        if (r.cybercrime === "1") flags.push("associated with cybercrime");
        if (r.money_laundering === "1") flags.push("money laundering reports");
        if (r.phishing_activities === "1") flags.push("phishing activities");
        if (r.stealing_attack === "1") flags.push("stealing attack reports");
        if (r.contract_address === "1") flags.push("is a contract address");

        if (flags.length > 0) {
          return [{
            id: "wallet_compromised",
            label: "Wallet Flagged",
            score: 90,
            severity: "critical",
            description: `This wallet address has been flagged: ${flags.join(", ")}. Exercise extreme caution.`,
            actionable: true,
          }];
        }
      }
      return [];
    }

    // Chainabuse API
    const res = await fetch("https://www.chainabuse.com/api/reports/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${CHAINABUSE_KEY}`,
      },
      body: JSON.stringify({ address: wallet }),
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) return [];
    const data = await res.json();
    const reports = data.reports ?? [];

    if (reports.length > 0) {
      const categories = [...new Set(reports.map((r: { category: string }) => r.category))].join(", ");
      return [{
        id: "wallet_compromised",
        label: "Wallet Reported",
        score: 85,
        severity: "critical",
        description: `This wallet has ${reports.length} report(s) on Chainabuse: ${categories}. Do not interact with this wallet.`,
        actionable: true,
      }];
    }
    return [];
  } catch {
    return []; // Non-fatal — skip if API is down
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. WALLET AGE & TRANSACTION HISTORY
// ─────────────────────────────────────────────────────────────────────────────
export async function checkWalletAge(wallet: string, chainId: number): Promise<RiskFactor[]> {
  try {
    const res = await fetch(rpcUrl(chainId), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0", id: 1,
        method: "alchemy_getAssetTransfers",
        params: [{
          fromBlock: "0x0",
          toAddress: wallet,
          category: ["external"],
          maxCount: "0x1",
          order: "asc",
        }],
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return [];
    const data = await res.json();
    const transfers = data.result?.transfers ?? [];
    if (transfers.length === 0) return [];

    const firstTx = transfers[0];
    const firstBlock = parseInt(firstTx.blockNum, 16);

    // Get current block
    const blockRes = await fetch(rpcUrl(chainId), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "eth_blockNumber", params: [] }),
    });
    const blockData = await blockRes.json();
    const currentBlock = parseInt(blockData.result, 16);

    // Base ~2s block time
    const blockDiff = currentBlock - firstBlock;
    const ageInDays = Math.floor((blockDiff * 2) / 86400);

    const factors: RiskFactor[] = [];

    if (ageInDays < 7) {
      factors.push({
        id: "wallet_age",
        label: "New Wallet",
        score: 30,
        severity: "high",
        description: `Wallet is only ${ageInDays} day(s) old. New wallets are at higher risk from phishing and social engineering attacks.`,
        actionable: false,
      });
    } else if (ageInDays < 30) {
      factors.push({
        id: "wallet_age",
        label: "Young Wallet",
        score: 15,
        severity: "medium",
        description: `Wallet is ${ageInDays} days old. Consider using a hardware wallet for added security.`,
        actionable: false,
      });
    }

    // Check tx count for suspicious patterns
    const txCountRes = await fetch(rpcUrl(chainId), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 3, method: "eth_getTransactionCount", params: [wallet, "latest"] }),
    });
    const txData = await txCountRes.json();
    const txCount = parseInt(txData.result, 16);

    if (txCount < 5 && ageInDays > 14) {
      factors.push({
        id: "low_activity",
        label: "Low Activity",
        score: 10,
        severity: "low",
        description: `Only ${txCount} transactions on this wallet. Limited history makes risk assessment less reliable.`,
        actionable: false,
      });
    }

    return factors;
  } catch {
    return [];
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. POOL TVL DEPTH — DeFiLlama
// ─────────────────────────────────────────────────────────────────────────────
export async function checkPoolTVL(positions: AerodromePosition[]): Promise<RiskFactor[]> {
  if (positions.length === 0) return [];

  try {
    // Fetch Aerodrome pool data from DeFiLlama
    const res = await fetch(
      "https://api.llama.fi/v2/protocol/aerodrome-finance",
      { signal: AbortSignal.timeout(8000) }
    );

    const factors: RiskFactor[] = [];

    if (!res.ok) {
      // Fallback: check pool addresses against DeFiLlama pools endpoint
      const poolsRes = await fetch("https://yields.llama.fi/pools", { signal: AbortSignal.timeout(8000) });
      if (!poolsRes.ok) return [];
      const poolsData = await poolsRes.json();
      const aerodromeBasePools = (poolsData.data ?? []).filter(
        (p: { project: string; chain: string }) =>
          p.project === "aerodrome-v2" && p.chain === "Base"
      );

      for (const position of positions) {
        const poolInfo = aerodromeBasePools.find(
          (p: { pool: string }) => p.pool.toLowerCase() === position.poolAddress.toLowerCase()
        );

        if (poolInfo) {
          const tvl = poolInfo.tvlUsd ?? 0;
          if (tvl < 50000) {
            factors.push({
              id: `low_tvl_${position.poolAddress.slice(-6)}`,
              label: `Low TVL — ${position.poolName}`,
              score: 35,
              severity: "high",
              description: `${position.poolName} has only $${tvl.toLocaleString()} TVL. Low liquidity means high slippage and difficulty exiting your position.`,
              actionable: true,
            });
          } else if (tvl < 500000) {
            factors.push({
              id: `med_tvl_${position.poolAddress.slice(-6)}`,
              label: `Moderate TVL — ${position.poolName}`,
              score: 15,
              severity: "medium",
              description: `${position.poolName} has $${tvl.toLocaleString()} TVL. Monitor for liquidity changes that could affect your exit.`,
              actionable: false,
            });
          }
        }
      }
    }

    return factors;
  } catch {
    return [];
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. TOKEN PRICE VOLATILITY (30d)
// ─────────────────────────────────────────────────────────────────────────────
export async function checkPriceVolatility(positions: AerodromePosition[]): Promise<RiskFactor[]> {
  if (positions.length === 0) return [];

  const stables = ["USDC", "USDT", "DAI", "LUSD", "FRAX", "USDbC", "crvUSD"];
  const volatileTokens = new Set<string>();

  for (const p of positions) {
    if (!stables.includes(p.token0.toUpperCase())) volatileTokens.add(p.token0.toUpperCase());
    if (!stables.includes(p.token1.toUpperCase())) volatileTokens.add(p.token1.toUpperCase());
  }

  if (volatileTokens.size === 0) return [];

  const factors: RiskFactor[] = [];

  // CoinGecko free API — map common symbols to IDs
  const symbolToId: Record<string, string> = {
    ETH: "ethereum", WETH: "ethereum", BTC: "bitcoin", WBTC: "bitcoin",
    OP: "optimism", AERO: "aerodrome-finance", cbETH: "coinbase-wrapped-staked-eth",
    rETH: "rocket-pool-eth", wstETH: "wrapped-steth", ARB: "arbitrum",
    SNX: "havven", LINK: "chainlink", UNI: "uniswap",
  };

  for (const symbol of volatileTokens) {
    const id = symbolToId[symbol];
    if (!id) continue;

    try {
      const res = await fetch(
        `https://api.coingecko.com/api/v3/coins/${id}/market_chart?vs_currency=usd&days=30&interval=daily`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const prices: number[] = (data.prices ?? []).map((p: [number, number]) => p[1]);
      if (prices.length < 2) continue;

      // Calculate 30d standard deviation as % of mean
      const mean = prices.reduce((a, b) => a + b, 0) / prices.length;
      const variance = prices.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / prices.length;
      const stdDev = Math.sqrt(variance);
      const volatilityPct = (stdDev / mean) * 100;

      // Max drawdown
      const maxPrice = Math.max(...prices);
      const minAfterMax = Math.min(...prices.slice(prices.indexOf(maxPrice)));
      const drawdown = ((maxPrice - minAfterMax) / maxPrice) * 100;

      if (volatilityPct > 25 || drawdown > 40) {
        factors.push({
          id: `volatility_${symbol.toLowerCase()}`,
          label: `High Volatility — ${symbol}`,
          score: Math.min(35, Math.round(volatilityPct * 0.8)),
          severity: volatilityPct > 40 ? "high" : "medium",
          description: `${symbol} has ${volatilityPct.toFixed(1)}% price volatility (30d) with a ${drawdown.toFixed(1)}% max drawdown. High volatility increases impermanent loss risk.`,
          actionable: true,
        });
      }
    } catch {
      continue;
    }
  }

  return factors;
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. IMPERMANENT LOSS ESTIMATION
// ─────────────────────────────────────────────────────────────────────────────
export async function checkImpermanentLoss(positions: AerodromePosition[]): Promise<RiskFactor[]> {
  if (positions.length === 0) return [];

  const stables = ["USDC", "USDT", "DAI", "LUSD", "FRAX", "USDbC", "crvUSD"];
  const factors: RiskFactor[] = [];

  const symbolToId: Record<string, string> = {
    ETH: "ethereum", WETH: "ethereum", BTC: "bitcoin", WBTC: "bitcoin",
    AERO: "aerodrome-finance", OP: "optimism", cbETH: "coinbase-wrapped-staked-eth",
  };

  for (const position of positions) {
    const isStable0 = stables.includes(position.token0.toUpperCase());
    const isStable1 = stables.includes(position.token1.toUpperCase());

    // Only calculate IL for volatile pairs
    if (isStable0 && isStable1) continue;

    const volatileToken = isStable0 ? position.token1 : position.token0;
    const id = symbolToId[volatileToken.toUpperCase()];
    if (!id) continue;

    try {
      // Get 90d price history to estimate IL since likely entry
      const res = await fetch(
        `https://api.coingecko.com/api/v3/coins/${id}/market_chart?vs_currency=usd&days=90&interval=daily`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const prices: number[] = (data.prices ?? []).map((p: [number, number]) => p[1]);
      if (prices.length < 2) continue;

      const entryPrice = prices[0];
      const currentPrice = prices[prices.length - 1];
      const priceRatio = currentPrice / entryPrice;

      // IL formula for 50/50 AMM: IL = 2*sqrt(r)/(1+r) - 1
      const il = (2 * Math.sqrt(priceRatio) / (1 + priceRatio) - 1) * 100;
      const ilAbs = Math.abs(il);

      if (ilAbs > 5) {
        factors.push({
          id: `il_${position.poolName.replace("/", "_").toLowerCase()}`,
          label: `Impermanent Loss — ${position.poolName}`,
          score: Math.min(40, Math.round(ilAbs * 1.5)),
          severity: ilAbs > 20 ? "high" : ilAbs > 10 ? "medium" : "low",
          description: `Estimated ${ilAbs.toFixed(1)}% impermanent loss on ${position.poolName} based on 90-day price movement of ${volatileToken} (${priceRatio > 1 ? "+" : ""}${((priceRatio - 1) * 100).toFixed(1)}% price change).`,
          actionable: ilAbs > 10,
        });
      }
    } catch {
      continue;
    }
  }

  return factors;
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. SMART CONTRACT AUDIT STATUS
// ─────────────────────────────────────────────────────────────────────────────
export async function checkContractSecurity(positions: AerodromePosition[], chainId: number): Promise<RiskFactor[]> {
  if (positions.length === 0) return [];

  // Known audited protocols on Base
  const KNOWN_SAFE_PROTOCOLS = [
    "aerodrome", "uniswap", "aave", "compound", "curve",
    "velodrome", "balancer", "sushi", "stargate",
  ];

  const factors: RiskFactor[] = [];

  for (const position of positions) {
    const nameLC = position.poolName.toLowerCase();
    const isKnownSafe = KNOWN_SAFE_PROTOCOLS.some(p => nameLC.includes(p));
    if (isKnownSafe) continue;

    try {
      // GoPlus contract security check (free, no key required)
      const res = await fetch(
        `https://api.gopluslabs.io/api/v1/token_security/${chainId}?contract_addresses=${position.poolAddress}`,
        { signal: AbortSignal.timeout(6000) }
      );

      if (!res.ok) continue;
      const data = await res.json();
      const info = data.result?.[position.poolAddress.toLowerCase()];
      if (!info) continue;

      const issues: string[] = [];
      if (info.is_open_source === "0") issues.push("not open source");
      if (info.is_proxy === "1") issues.push("proxy contract");
      if (info.is_mintable === "1") issues.push("mintable token");
      if (info.can_take_back_ownership === "1") issues.push("ownership can be reclaimed");
      if (info.owner_change_balance === "1") issues.push("owner can change balances");
      if (info.selfdestruct === "1") issues.push("has self-destruct");
      if (info.is_blacklisted === "1") issues.push("has blacklist function");

      if (issues.length > 0) {
        factors.push({
          id: `contract_risk_${position.poolAddress.slice(-6)}`,
          label: `Contract Risk — ${position.poolName}`,
          score: issues.length >= 3 ? 50 : issues.length === 2 ? 30 : 15,
          severity: issues.length >= 3 ? "critical" : issues.length === 2 ? "high" : "medium",
          description: `Pool contract at ${position.poolAddress.slice(0, 8)}… has potential risks: ${issues.join(", ")}.`,
          actionable: true,
        });
      }
    } catch {
      continue;
    }
  }

  return factors;
}