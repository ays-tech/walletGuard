import { NextRequest, NextResponse } from "next/server";
import { fetchAerodromePositions, computeRawSignals } from "@/lib/aerodrome";
import { computeRiskScore } from "@/lib/riskEngine";
import type { ScanResult, Action } from "@/types";

const CEREBRAS_API_KEY = process.env.CEREBRAS_API_KEY;
const GROQ_API_KEY     = process.env.GROQ_API_KEY;

async function generateInsights(
  walletAddress: string,
  riskScore: number,
  riskLabel: string,
  riskFactors: { label: string; severity: string; description: string }[],
  positions: { poolName: string; share: number; valueUSD: number }[]
): Promise<{ insights: string[]; suggestedActions: Action[] }> {

  const prompt = `You are a DeFi risk advisor. A deterministic engine already computed a risk score for this wallet. Your job is ONLY to:
1. Write 3-5 plain-English insight bullets explaining the risk situation
2. Suggest 1-3 specific actions the user should take

Wallet: ${walletAddress}
Risk Score: ${riskScore}/100 (${riskLabel})
Risk Factors: ${JSON.stringify(riskFactors.map(f => ({ label: f.label, severity: f.severity, description: f.description })))}
Positions: ${JSON.stringify(positions.map(p => ({ pool: p.poolName, portfolioShare: p.share.toFixed(1) + "%", valueUSD: "$" + p.valueUSD.toFixed(0) })))}

Return ONLY valid JSON (no markdown, no backticks):
{
  "insights": ["<insight 1>", "<insight 2>", "<insight 3>"],
  "suggestedActions": [
    {
      "id": "<snake_case>",
      "label": "<short label>",
      "description": "<what it does and why>",
      "type": "<reduce_lp|rebalance|remove_position|swap>",
      "poolAddress": null,
      "params": {}
    }
  ]
}`;

  const tryProvider = async (url: string, key: string, model: string) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${key}` },
      body: JSON.stringify({ model, max_tokens: 800, messages: [{ role: "user", content: prompt }] }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.choices?.[0]?.message?.content as string;
  };

  let raw = "";
  try {
    if (CEREBRAS_API_KEY) {
      raw = await tryProvider("https://api.cerebras.ai/v1/chat/completions", CEREBRAS_API_KEY, "llama-3.3-70b");
      console.log("[AI] Used Cerebras for insights");
    }
  } catch (e) {
    console.warn("[AI] Cerebras failed:", e);
  }

  if (!raw && GROQ_API_KEY) {
    try {
      raw = await tryProvider("https://api.groq.com/openai/v1/chat/completions", GROQ_API_KEY, "llama-3.3-70b-versatile");
      console.log("[AI] Used Groq for insights");
    } catch (e) {
      console.warn("[AI] Groq failed:", e);
    }
  }

  // Fallback: generate basic insights from risk factors if both AI providers fail
  if (!raw) {
    console.warn("[AI] Both providers failed — using rule-based insights");
    return {
      insights: riskFactors.length > 0
        ? riskFactors.map(f => f.description)
        : ["No active LP positions found. Your wallet appears safe."],
      suggestedActions: [],
    };
  }

  try {
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    return {
      insights: parsed.insights ?? [],
      suggestedActions: parsed.suggestedActions ?? [],
    };
  } catch {
    // AI returned garbled JSON — fallback to rule descriptions
    return {
      insights: riskFactors.map(f => f.description),
      suggestedActions: [],
    };
  }
}

export async function POST(req: NextRequest) {
  try {
    const { walletAddress } = await req.json();

    if (!walletAddress || !/^0x[0-9a-fA-F]{40}$/.test(walletAddress)) {
      return NextResponse.json({ error: "Invalid wallet address" }, { status: 400 });
    }

    // Step 1: Fetch on-chain positions
    const positions = await fetchAerodromePositions(walletAddress as `0x${string}`);

    // Step 2: Deterministic risk score (instant, free, reliable)
    const { riskScore, riskLabel, riskFactors } = computeRiskScore(positions);

    // Step 3: AI generates insights only (not the score)
    const { insights, suggestedActions } = await generateInsights(
      walletAddress, riskScore, riskLabel, riskFactors, positions
    );

    const result: ScanResult = {
      walletAddress,
      riskScore,
      riskLabel,
      positions,
      riskFactors,
      insights,
      suggestedActions,
      scannedAt: Date.now(),
    };

    return NextResponse.json(result);
  } catch (err) {
    console.error("/api/scan error:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}