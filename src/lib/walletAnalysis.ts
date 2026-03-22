/**
 * walletAnalysis.ts
 * Full wallet-level risk analysis — runs on every scan regardless of LP positions.
 * Checks: wallet age, tx history, token balances, compromise status, contract interactions.
 */

import type { RiskFactor } from "@/types";

const ALCHEMY_KEY = process.env.ALCHEMY_API_KEY;

function rpcUrl(chainId: number) {
  return chainId === 8453
    ? `https://base-mainnet.g.alchemy.com/v2/${ALCHEMY_KEY}`
    : `https://base-sepolia.g.alchemy.com/v2/${ALCHEMY_KEY}`;
}

async function rpcCall(chainId: number, method: string, params: unknown[]) {
  const res = await fetch(rpcUrl(chainId), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.result;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. WALLET AGE + TX HISTORY
// ─────────────────────────────────────────────────────────────────────────────
export async function checkWalletAge(wallet: string, chainId: number): Promise<{
  factor: RiskFactor;
  meta: { txCount: number; firstTxAge: number | null; walletAgeDays: number | null };
}> {
  try {
    // Get tx count (nonce)
    const txCountHex = await rpcCall(chainId, "eth_getTransactionCount", [wallet, "latest"]);
    const txCount = parseInt(txCountHex, 16);

    // Get first transaction via Alchemy asset transfers
    const res = await fetch(rpcUrl(chainId), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0", id: 1,
        method: "alchemy_getAssetTransfers",
        params: [{
          fromAddress: wallet,
          category: ["external", "erc20"],
          order: "asc",
          maxCount: "0x1",
          withMetadata: true,
        }],
      }),
    });
    const data = await res.json();
    const transfers = data.result?.transfers ?? [];

    let walletAgeDays: number | null = null;
    if (transfers.length > 0) {
      const firstBlock = transfers[0].blockNum;
      const blockData = await rpcCall(chainId, "eth_getBlockByNumber", [firstBlock, false]);
      const firstTs = parseInt(blockData.timestamp, 16);
      walletAgeDays = Math.floor((Date.now() / 1000 - firstTs) / 86400);
    }

    // Score
    let score = 0;
    let severity: RiskFactor["severity"] = "low";
    let description = "";

    if (txCount === 0) {
      score = 30; severity = "high";
      description = "This wallet has never made a transaction. Brand new wallets have no on-chain reputation.";
    } else if (walletAgeDays !== null && walletAgeDays < 7) {
      score = 35; severity = "high";
      description = `Wallet is only ${walletAgeDays} day(s) old with ${txCount} transactions. Very new wallets carry higher risk.`;
    } else if (walletAgeDays !== null && walletAgeDays < 30) {
      score = 18; severity = "medium";
      description = `Wallet is ${walletAgeDays} days old. Relatively new — limited on-chain history.`;
    } else if (txCount < 5) {
      score = 12; severity = "medium";
      description = `Only ${txCount} transactions recorded. Low activity wallets are harder to assess for risk patterns.`;
    } else {
      score = 0; severity = "low";
      description = `Wallet has ${txCount} transactions${walletAgeDays ? ` over ${walletAgeDays} days` : ""}. Established on-chain history.`;
    }

    return {
      factor: {
        id: "wallet_age",
        label: "Wallet Age & History",
        score,
        severity,
        description,
        actionable: false,
      },
      meta: { txCount, firstTxAge: walletAgeDays, walletAgeDays },
    };
  } catch (e) {
    console.warn("[walletAnalysis] wallet age check failed:", e);
    return {
      factor: { id: "wallet_age", label: "Wallet Age & History", score: 0, severity: "low", description: "Could not retrieve wallet history.", actionable: false },
      meta: { txCount: 0, firstTxAge: null, walletAgeDays: null },
    };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. ETH BALANCE (low balance = can't pay gas = stuck positions)
// ─────────────────────────────────────────────────────────────────────────────
export async function checkNativeBalance(wallet: string, chainId: number): Promise<RiskFactor> {
  try {
    const balHex = await rpcCall(chainId, "eth_getBalance", [wallet, "latest"]);
    const balEth = parseInt(balHex, 16) / 1e18;

    let score = 0;
    let severity: RiskFactor["severity"] = "low";
    let description = "";

    if (balEth < 0.0001) {
      score = 30; severity = "high";
      description = `Near-zero ETH balance (${balEth.toFixed(6)} ETH). Cannot pay gas to exit LP positions if needed — you could be stuck.`;
    } else if (balEth < 0.001) {
      score = 15; severity = "medium";
      description = `Low ETH balance (${balEth.toFixed(4)} ETH). May not have enough gas for emergency position exits.`;
    } else {
      score = 0; severity = "low";
      description = `Sufficient ETH balance (${balEth.toFixed(4)} ETH) to cover gas for position management.`;
    }

    return { id: "native_balance", label: "ETH Gas Balance", score, severity, description, actionable: score > 0 };
  } catch {
    return { id: "native_balance", label: "ETH Gas Balance", score: 0, severity: "low", description: "Could not check ETH balance.", actionable: false };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. TOKEN DIVERSITY (too many unknown/dust tokens = scam airdrop risk)
// ─────────────────────────────────────────────────────────────────────────────
export async function checkTokenDiversity(wallet: string, chainId: number): Promise<RiskFactor> {
  try {
    const res = await fetch(rpcUrl(chainId), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0", id: 1,
        method: "alchemy_getTokenBalances",
        params: [wallet, "erc20"],
      }),
    });
    const data = await res.json();
    const tokens = (data.result?.tokenBalances ?? []).filter(
      (t: { tokenBalance: string }) => t.tokenBalance && t.tokenBalance !== "0x" && BigInt(t.tokenBalance) > 0n
    );

    const totalTokens = tokens.length;
    const knownSafeTokens = ["USDC", "USDT", "DAI", "WETH", "ETH", "cbETH", "rETH", "USDbC", "AERO"];

    let score = 0;
    let severity: RiskFactor["severity"] = "low";
    let description = "";

    if (totalTokens > 50) {
      score = 25; severity = "high";
      description = `Wallet holds ${totalTokens} different tokens. Large numbers of tokens often indicate scam airdrops that can drain wallets via malicious approval requests.`;
    } else if (totalTokens > 20) {
      score = 12; severity = "medium";
      description = `Wallet holds ${totalTokens} tokens. Review unknown tokens carefully — scam airdrops may request wallet approvals.`;
    } else {
      score = 0; severity = "low";
      description = `Wallet holds ${totalTokens} tokens — a manageable portfolio size.`;
    }

    return { id: "token_diversity", label: "Token Portfolio Risk", score, severity, description, actionable: score > 0 };
  } catch {
    return { id: "token_diversity", label: "Token Portfolio Risk", score: 0, severity: "low", description: "Could not assess token portfolio.", actionable: false };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. WALLET COMPROMISE CHECK (Chainabuse)
// ─────────────────────────────────────────────────────────────────────────────
export async function checkWalletCompromise(wallet: string): Promise<RiskFactor> {
  try {
    // Chainabuse public GraphQL API
    const query = `
      query { reports(address: "${wallet.toLowerCase()}") {
        totalCount
        nodes { categories description createdAt }
      }}
    `;
    const res = await fetch("https://www.chainabuse.com/api/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
    });

    if (!res.ok) throw new Error("Chainabuse unavailable");
    const data = await res.json();
    const reports = data?.data?.reports;
    const count: number = reports?.totalCount ?? 0;

    if (count > 0) {
      const categories: string[] = reports.nodes?.map((n: { categories: string[] }) => n.categories).flat() ?? [];
      return {
        id: "wallet_compromise",
        label: "Wallet Compromise Alert",
        score: 90,
        severity: "critical",
        description: `This address has ${count} report(s) on Chainabuse${categories.length > 0 ? ` (${[...new Set(categories)].join(", ")})` : ""}. This wallet may be flagged as malicious or compromised.`,
        actionable: true,
      };
    }

    return {
      id: "wallet_compromise",
      label: "Wallet Compromise Check",
      score: 0,
      severity: "low",
      description: "No reports found on Chainabuse. Wallet is not flagged as compromised or malicious.",
      actionable: false,
    };
  } catch {
    // Chainabuse may have CORS/rate limits — treat as inconclusive
    return {
      id: "wallet_compromise",
      label: "Wallet Compromise Check",
      score: 0,
      severity: "low",
      description: "Compromise check could not be completed (service unavailable). Scan other signals for risk.",
      actionable: false,
    };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. RECENT SUSPICIOUS ACTIVITY (large outflows, many new contract calls)
// ─────────────────────────────────────────────────────────────────────────────
export async function checkRecentActivity(wallet: string, chainId: number): Promise<RiskFactor> {
  try {
    const res = await fetch(rpcUrl(chainId), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0", id: 1,
        method: "alchemy_getAssetTransfers",
        params: [{
          fromAddress: wallet,
          category: ["external", "erc20", "erc721"],
          order: "desc",
          maxCount: "0x14", // last 20 txs
          withMetadata: true,
        }],
      }),
    });
    const data = await res.json();
    const transfers = data.result?.transfers ?? [];

    // Check for large value outflows in last 7 days
    const sevenDaysAgo = Date.now() / 1000 - 7 * 86400;
    const recentTransfers = transfers.filter((t: { metadata?: { blockTimestamp?: string } }) => {
      const ts = new Date(t.metadata?.blockTimestamp ?? 0).getTime() / 1000;
      return ts > sevenDaysAgo;
    });

    const largeOutflows = recentTransfers.filter((t: { value?: number }) => (t.value ?? 0) > 1000);
    const uniqueContracts = new Set(
      recentTransfers
        .filter((t: { to?: string; category?: string }) => t.category === "external" && t.to)
        .map((t: { to: string }) => t.to.toLowerCase())
    ).size;

    if (largeOutflows.length > 3) {
      return {
        id: "recent_activity",
        label: "Unusual Outflow Activity",
        score: 40,
        severity: "high",
        description: `${largeOutflows.length} large value transfers (>$1,000) detected in the last 7 days. Unusual activity may indicate a compromised wallet.`,
        actionable: true,
      };
    } else if (uniqueContracts > 10) {
      return {
        id: "recent_activity",
        label: "High Contract Interaction Rate",
        score: 18,
        severity: "medium",
        description: `Interacted with ${uniqueContracts} unique contracts recently. High interaction rate increases smart contract risk exposure.`,
        actionable: false,
      };
    }

    return {
      id: "recent_activity",
      label: "Recent Activity",
      score: 0,
      severity: "low",
      description: `${recentTransfers.length} transactions in the last 7 days — normal activity level.`,
      actionable: false,
    };
  } catch {
    return {
      id: "recent_activity",
      label: "Recent Activity",
      score: 0,
      severity: "low",
      description: "Could not retrieve recent transaction history.",
      actionable: false,
    };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. OPEN TOKEN APPROVALS RISK
// ─────────────────────────────────────────────────────────────────────────────
export async function checkOpenApprovals(wallet: string, chainId: number): Promise<RiskFactor> {
  try {
    // Check approval events via Alchemy logs
    const res = await fetch(rpcUrl(chainId), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0", id: 1,
        method: "eth_getLogs",
        params: [{
          fromBlock: "earliest",
          toBlock: "latest",
          topics: [
            "0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925", // Approval(address,address,uint256)
            `0x000000000000000000000000${wallet.slice(2).toLowerCase()}`,
          ],
        }],
      }),
    });
    const data = await res.json();
    const logs = data.result ?? [];

    // Filter for unlimited approvals (max uint256)
    const MAX_UINT = "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff";
    const unlimitedApprovals = logs.filter((log: { data: string }) =>
      log.data && log.data.toLowerCase().includes(MAX_UINT)
    );

    if (unlimitedApprovals.length > 5) {
      return {
        id: "open_approvals",
        label: "Unlimited Token Approvals",
        score: 30,
        severity: "high",
        description: `${unlimitedApprovals.length} unlimited token approvals detected. These give contracts full access to approved tokens — revoke unused approvals at revoke.cash.`,
        actionable: true,
      };
    } else if (unlimitedApprovals.length > 0) {
      return {
        id: "open_approvals",
        label: "Token Approvals",
        score: 10,
        severity: "low",
        description: `${unlimitedApprovals.length} unlimited approval(s) found. Review and revoke unused ones at revoke.cash to reduce risk.`,
        actionable: true,
      };
    }

    return {
      id: "open_approvals",
      label: "Token Approvals",
      score: 0,
      severity: "low",
      description: "No unlimited token approvals detected.",
      actionable: false,
    };
  } catch {
    return {
      id: "open_approvals",
      label: "Token Approvals",
      score: 0,
      severity: "low",
      description: "Could not check token approvals.",
      actionable: false,
    };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// MASTER: Run all wallet checks in parallel
// ─────────────────────────────────────────────────────────────────────────────
export async function runWalletAnalysis(wallet: string, chainId: number): Promise<{
  factors: RiskFactor[];
  meta: {
    txCount: number;
    walletAgeDays: number | null;
    isCompromised: boolean;
  };
}> {
  console.log(`[walletAnalysis] Running 6 checks for ${wallet} on chain ${chainId}`);

  const [ageResult, balance, tokens, compromise, activity, approvals] = await Promise.allSettled([
    checkWalletAge(wallet, chainId),
    checkNativeBalance(wallet, chainId),
    checkTokenDiversity(wallet, chainId),
    checkWalletCompromise(wallet),
    checkRecentActivity(wallet, chainId),
    checkOpenApprovals(wallet, chainId),
  ]);

  const ageFactor   = ageResult.status === "fulfilled" ? ageResult.value.factor : null;
  const ageMeta     = ageResult.status === "fulfilled" ? ageResult.value.meta : { txCount: 0, walletAgeDays: null };
  const balFactor   = balance.status === "fulfilled" ? balance.value : null;
  const tokFactor   = tokens.status === "fulfilled" ? tokens.value : null;
  const compFactor  = compromise.status === "fulfilled" ? compromise.value : null;
  const actFactor   = activity.status === "fulfilled" ? activity.value : null;
  const appFactor   = approvals.status === "fulfilled" ? approvals.value : null;

  const factors = [ageFactor, balFactor, tokFactor, compFactor, actFactor, appFactor]
    .filter(Boolean) as RiskFactor[];

  const isCompromised = compFactor?.score === 90;

  console.log(`[walletAnalysis] Completed: ${factors.length} factors, isCompromised=${isCompromised}`);

  return {
    factors,
    meta: {
      txCount: ageMeta.txCount,
      walletAgeDays: ageMeta.walletAgeDays,
      isCompromised,
    },
  };
}