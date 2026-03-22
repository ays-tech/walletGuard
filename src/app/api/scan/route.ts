import { NextRequest, NextResponse } from "next/server";
import { fetchWalletPositions } from "@/lib/positions";
import { runWalletAnalysis } from "@/lib/walletAnalysis";
import { computeLPRisk, computeRiskScore } from "@/lib/riskEngine";
import type { ScanResult, Action, RiskFactor } from "@/types";

const CEREBRAS_API_KEY = process.env.CEREBRAS_API_KEY;
const GROQ_API_KEY     = process.env.GROQ_API_KEY;

async function generateInsights(
  walletAddress: string,
  riskScore: number,
  riskLabel: string,
  riskFactors: RiskFactor[],
  positions: { poolName: string; share: number; valueUSD: number }[],
  walletMeta: { txCount: number; walletAgeDays: number | null; isCompromised: boolean }
): Promise<{ insights: string[]; suggestedActions: Action[] }> {

  const prompt = `You are a DeFi security advisor. A deterministic engine has already scored this wallet. Your job is to:
1. Write 3-5 plain-English insight bullets (non-technical, clear to any user)
2. Suggest 1-3 specific actions the user should take RIGHT NOW

Wallet: ${walletAddress}
Risk Score: ${riskScore}/100 (${riskLabel})
Wallet Age: ${walletMeta.walletAgeDays !== null ? `${walletMeta.walletAgeDays} days` : "unknown"}
Total Transactions: ${walletMeta.txCount}
Compromised: ${walletMeta.isCompromised}
LP Positions: ${positions.length > 0 ? JSON.stringify(positions.map(p => ({ pool: p.poolName, share: p.share.toFixed(1) + "%", value: "$" + p.valueUSD.toFixed(0) }))) : "None"}
Risk Factors: ${JSON.stringify(riskFactors.map(f => ({ label: f.label, severity: f.severity, score: f.score, description: f.description })))}

${walletMeta.isCompromised ? "⚠️ CRITICAL: This wallet is flagged as compromised. Your first insight MUST warn the user urgently to move funds immediately." : ""}

Return ONLY valid JSON (no markdown, no backticks, no explanation):
{
  "insights": ["<insight 1>", "<insight 2>", "<insight 3>"],
  "suggestedActions": [
    {
      "id": "<snake_case_id>",
      "label": "<short action title>",
      "description": "<clear explanation of what to do and why>",
      "type": "<reduce_lp|rebalance|remove_position|revoke_approval|general>",
      "poolAddress": null,
      "params": {}
    }
  ]
}`;

  const tryProvider = async (url: string, key: string, model: string): Promise<string> => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${key}` },
      body: JSON.stringify({ model, max_tokens: 900, messages: [{ role: "user", content: prompt }] }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.choices?.[0]?.message?.content ?? "";
  };

  let raw = "";

  if (CEREBRAS_API_KEY) {
    try {
      raw = await tryProvider("https://api.cerebras.ai/v1/chat/completions", CEREBRAS_API_KEY, "llama-3.3-70b");
      console.log("[AI] Cerebras used for insights");
    } catch (e) { console.warn("[AI] Cerebras failed:", e); }
  }

  if (!raw && GROQ_API_KEY) {
    try {
      raw = await tryProvider("https://api.groq.com/openai/v1/chat/completions", GROQ_API_KEY, "llama-3.3-70b-versatile");
      console.log("[AI] Groq used for insights");
    } catch (e) { console.warn("[AI] Groq failed:", e); }
  }

  // Fallback — generate from risk factors directly
  if (!raw) {
    const insights = riskFactors.length > 0
      ? riskFactors.slice(0, 4).map(f => f.description)
      : ["Your wallet appears safe based on available on-chain data."];

    const actions: Action[] = riskFactors
      .filter(f => f.actionable)
      .slice(0, 2)
      .map(f => ({
        id: f.id,
        label: `Address: ${f.label}`,
        description: f.description,
        type: "general" as const,
        poolAddress: null,
        params: {},
      }));

    return { insights, suggestedActions: actions };
  }

  try {
    const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
    return {
      insights: parsed.insights ?? [],
      suggestedActions: parsed.suggestedActions ?? [],
    };
  } catch {
    return {
      insights: riskFactors.map(f => f.description),
      suggestedActions: [],
    };
  }
}

export async function POST(req: NextRequest) {
  try {
    const { walletAddress, chainId = 84532 } = await req.json();

    if (!walletAddress || !/^0x[0-9a-fA-F]{40}$/.test(walletAddress)) {
      return NextResponse.json({ error: "Invalid wallet address" }, { status: 400 });
    }

    console.log(`[scan] Starting scan for ${walletAddress} on chain ${chainId}`);

    // Run wallet analysis + LP fetch in parallel
    const [walletAnalysis, positions] = await Promise.all([
      runWalletAnalysis(walletAddress, chainId),
      fetchWalletPositions(walletAddress, chainId),
    ]);

    console.log(`[scan] Found ${positions.length} LP positions`);
    console.log(`[scan] Wallet checks: ${walletAnalysis.factors.length} factors, compromised=${walletAnalysis.meta.isCompromised}`);

    // Compute LP-specific risk factors
    const lpFactors = computeLPRisk(positions);

    // Combined deterministic score
    const { riskScore, riskLabel, riskFactors } = computeRiskScore(
      walletAnalysis.factors,
      lpFactors
    );

    console.log(`[scan] Risk score: ${riskScore} (${riskLabel}) from ${riskFactors.length} factors`);

    // AI generates insights based on full picture
    const { insights, suggestedActions } = await generateInsights(
      walletAddress,
      riskScore,
      riskLabel,
      riskFactors,
      positions,
      walletAnalysis.meta
    );

    const result: ScanResult = {
      walletAddress,
      chainId,
      riskScore,
      riskLabel,
      positions,
      riskFactors,
      insights,
      suggestedActions,
      walletMeta: {
        ...walletAnalysis.meta,
        checkedAt: Date.now(),
      },
      scannedAt: Date.now(),
    };

    return NextResponse.json(result);
  } catch (err) {
    console.error("[scan] Error:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}