import type { AerodromePosition } from "@/types";

const ALCHEMY_API_KEY = process.env.ALCHEMY_API_KEY;

// Base Sepolia Alchemy endpoint
const BASE_SEPOLIA_URL = `https://base-sepolia.g.alchemy.com/v2/${ALCHEMY_API_KEY}`;
const BASE_MAINNET_URL = `https://base-mainnet.g.alchemy.com/v2/${ALCHEMY_API_KEY}`;

// Known Aerodrome LP token signatures for identification
const LP_IDENTIFIERS = ["aerodrome", "aero", "slipstream", "velodrome", "velo"];

interface AlchemyTokenBalance {
  contractAddress: string;
  tokenBalance: string;
}

interface AlchemyTokenMetadata {
  name: string;
  symbol: string;
  decimals: number;
  logo?: string;
}

interface TokenWithMeta {
  address: string;
  balance: bigint;
  symbol: string;
  name: string;
  decimals: number;
  valueUSD: number;
}

/**
 * Fetch all token balances for a wallet via Alchemy Token API.
 * Works on both Base mainnet and Base Sepolia.
 */
async function fetchTokenBalances(wallet: string, rpcUrl: string): Promise<TokenWithMeta[]> {
  // Step 1: Get all non-zero ERC20 balances
  const balRes = await fetch(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "alchemy_getTokenBalances",
      params: [wallet, "erc20"],
    }),
  });

  if (!balRes.ok) throw new Error(`Alchemy token balances failed: ${balRes.status}`);
  const balData = await balRes.json();
  const rawBalances: AlchemyTokenBalance[] = balData.result?.tokenBalances ?? [];

  // Filter zero balances
  const nonZero = rawBalances.filter(
    b => b.tokenBalance && b.tokenBalance !== "0x" && BigInt(b.tokenBalance) > 0n
  );

  if (nonZero.length === 0) return [];

  // Step 2: Batch fetch metadata for all tokens
  const metaRequests = nonZero.map((b, i) => ({
    jsonrpc: "2.0",
    id: i + 1,
    method: "alchemy_getTokenMetadata",
    params: [b.contractAddress],
  }));

  const metaRes = await fetch(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(metaRequests),
  });

  if (!metaRes.ok) throw new Error(`Alchemy token metadata failed: ${metaRes.status}`);
  const metaData: { id: number; result: AlchemyTokenMetadata }[] = await metaRes.json();

  const metaMap = new Map<string, AlchemyTokenMetadata>();
  metaData.forEach((m, i) => {
    if (m.result) metaMap.set(nonZero[i].contractAddress.toLowerCase(), m.result);
  });

  // Step 3: Fetch USD prices via Alchemy Prices API
  const addresses = nonZero.map(b => b.contractAddress);
  let priceMap = new Map<string, number>();
  try {
    const priceRes = await fetch(
      `https://api.g.alchemy.com/prices/v1/${ALCHEMY_API_KEY}/tokens/by-address`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          addresses: addresses.slice(0, 25).map(a => ({ network: "base-mainnet", address: a })),
        }),
      }
    );
    if (priceRes.ok) {
      const priceData = await priceRes.json();
      (priceData.data ?? []).forEach((p: { address: string; prices: { value: string }[] }) => {
        if (p.prices?.[0]?.value) {
          priceMap.set(p.address.toLowerCase(), parseFloat(p.prices[0].value));
        }
      });
    }
  } catch {
    // Prices unavailable — continue without USD values
  }

  // Step 4: Assemble result
  return nonZero.map(b => {
    const meta = metaMap.get(b.contractAddress.toLowerCase());
    const decimals = meta?.decimals ?? 18;
    const balance = BigInt(b.tokenBalance);
    const humanBalance = Number(balance) / Math.pow(10, decimals);
    const price = priceMap.get(b.contractAddress.toLowerCase()) ?? 0;

    return {
      address: b.contractAddress,
      balance,
      symbol: meta?.symbol ?? "???",
      name: meta?.name ?? "Unknown",
      decimals,
      valueUSD: humanBalance * price,
    };
  });
}

/**
 * Identify which tokens are LP positions (Aerodrome/Velodrome pool tokens).
 * LP tokens have names like "Aerodrome sAMM-USDC/ETH" or "vAMM-WETH/USDC"
 */
function isLPToken(name: string, symbol: string): boolean {
  const combined = (name + " " + symbol).toLowerCase();
  return (
    LP_IDENTIFIERS.some(id => combined.includes(id)) ||
    combined.includes("amm-") ||
    combined.includes("slp") ||
    (combined.includes("/") && (combined.includes("amm") || combined.includes("lp")))
  );
}

/**
 * Parse pool name like "Aerodrome sAMM-USDC/ETH" into token0/token1
 */
function parsePoolTokens(name: string, symbol: string): { token0: string; token1: string; poolName: string } {
  const combined = name || symbol;
  // Match patterns like "USDC/ETH", "WETH/USDC"
  const slashMatch = combined.match(/([A-Z]+)\/([A-Z]+)/);
  if (slashMatch) {
    return { token0: slashMatch[1], token1: slashMatch[2], poolName: `${slashMatch[1]}/${slashMatch[2]}` };
  }
  return { token0: "???", token1: "???", poolName: combined };
}

/**
 * Main entry point — replaces the old Aerodrome RPC loop.
 * Returns normalized AerodromePosition[] for the risk engine.
 */
export async function fetchWalletPositions(wallet: string, chainId: number = 84532): Promise<AerodromePosition[]> {
  if (!ALCHEMY_API_KEY) {
    console.warn("[positions] No ALCHEMY_API_KEY — returning empty positions");
    return [];
  }

  const rpcUrl = chainId === 8453 ? BASE_MAINNET_URL : BASE_SEPOLIA_URL;

  let tokens: TokenWithMeta[] = [];
  try {
    tokens = await fetchTokenBalances(wallet, rpcUrl);
  } catch (err) {
    console.error("[positions] Alchemy fetch failed:", err);
    return [];
  }

  // Filter to LP tokens only
  const lpTokens = tokens.filter(t => isLPToken(t.name, t.symbol));

  if (lpTokens.length === 0) return [];

  const totalValueUSD = lpTokens.reduce((s, t) => s + t.valueUSD, 0);

  return lpTokens.map(t => {
    const { token0, token1, poolName } = parsePoolTokens(t.name, t.symbol);
    const share = totalValueUSD > 0 ? (t.valueUSD / totalValueUSD) * 100 : 0;

    return {
      poolAddress: t.address,
      poolName,
      token0,
      token1,
      liquidity: t.balance.toString(),
      valueUSD: t.valueUSD,
      share,
    };
  });
}