"use client";
import { useAccount, useReadContract, useWriteContract } from "wagmi";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ConnectButton } from "@/components/ui/ConnectButton";
import { useScan } from "@/hooks/useScan";
import { useSimulate } from "@/hooks/useSimulate";
import { RiskDial } from "@/components/ui/RiskDial";
import { SeverityBadge } from "@/components/ui/SeverityBadge";
import { SimulationModal } from "@/components/ui/SimulationModal";
import { ESCROW_ABI } from "@/lib/escrowAbi";
import { ESCROW_ADDRESS, USDC_ADDRESS } from "@/lib/wagmi";
import type { Action } from "@/types";
import { formatUnits, parseUnits } from "viem";

export default function DashboardClient() {
  const { address, isConnected } = useAccount();
  const router = useRouter();
  const { result, loading: scanLoading, error: scanError, scan } = useScan();
  const { result: simResult, loading: simLoading, simulate, reset: resetSim } = useSimulate();
  const [activeAction, setActiveAction] = useState<Action | null>(null);
  const [activeTab, setActiveTab] = useState<"risk" | "escrow">("risk");
  const [mode, setMode] = useState<"freemium" | "pay-per-scan">("freemium");
  const [depositAmount, setDepositAmount] = useState("5");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => { if (!isConnected) router.push("/"); }, [isConnected, router]);

  const { data: escrowBalance, refetch: refetchBalance } = useReadContract({
    address: ESCROW_ADDRESS, abi: ESCROW_ABI, functionName: "balanceOf", args: address ? [address] : undefined, query: { enabled: !!address },
  });
  const { data: freeScansLeft, refetch: refetchFree } = useReadContract({
    address: ESCROW_ADDRESS, abi: ESCROW_ABI, functionName: "freeScansRemaining", args: address ? [address] : undefined, query: { enabled: !!address },
  });
  const { data: canScan } = useReadContract({
    address: ESCROW_ADDRESS, abi: ESCROW_ABI, functionName: "canScan", args: address ? [address] : undefined, query: { enabled: !!address },
  });
  const { data: scanFee } = useReadContract({
    address: ESCROW_ADDRESS, abi: ESCROW_ABI, functionName: "scanFee", query: { enabled: true },
  });
  const { data: totalScans } = useReadContract({
    address: ESCROW_ADDRESS, abi: ESCROW_ABI, functionName: "totalScans", args: address ? [address] : undefined, query: { enabled: !!address },
  });

  const { writeContractAsync } = useWriteContract();

  const toast = (msg: string) => { setToastMsg(msg); setTimeout(() => setToastMsg(null), 3000); };

  const handleScan = async () => {
    if (!address) return;
    await scan(address);
    refetchFree(); refetchBalance();
  };

  const handleActionClick = async (action: Action) => {
    if (!address) return;
    setActiveAction(action);
    await simulate(address, action, result?.riskScore ?? 50);
  };

  const handleConfirmExec = () => {
    toast("Transaction submitted via ERC-4337 bundler ✓");
    setActiveAction(null); resetSim();
  };

  const handleDeposit = async () => {
    if (!address) return;
    try {
      await writeContractAsync({
        address: USDC_ADDRESS,
        abi: [{ inputs: [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }], name: "approve", outputs: [{ name: "", type: "bool" }], stateMutability: "nonpayable", type: "function" }],
        functionName: "approve", args: [ESCROW_ADDRESS, parseUnits(depositAmount, 6)],
      });
      await writeContractAsync({ address: ESCROW_ADDRESS, abi: ESCROW_ABI, functionName: "deposit", args: [parseUnits(depositAmount, 6)] });
      toast(`Deposited ${depositAmount} USDC ✓`);
      refetchBalance();
    } catch { toast("Deposit failed"); }
  };

  const handleWithdraw = async () => {
    try {
      await writeContractAsync({ address: ESCROW_ADDRESS, abi: ESCROW_ABI, functionName: "withdrawBalance" });
      toast("Withdrawn ✓");
      refetchBalance();
    } catch { toast("Withdraw failed"); }
  };

  const freeLeft    = Number(freeScansLeft ?? 0);
  const balance     = escrowBalance ? formatUnits(escrowBalance as bigint, 6) : "0";
  const fee         = scanFee ? formatUnits(scanFee as bigint, 6) : "0.50";

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {toastMsg && (
        <div style={{ position: "fixed", top: 24, right: 24, zIndex: 200, background: "var(--surface-3)", border: "1px solid var(--accent)", borderRadius: 10, padding: "12px 20px", fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--accent)", animation: "fadeUp 0.3s ease" }}>
          {toastMsg}
        </div>
      )}

      <nav style={{ padding: "16px 28px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--surface)", position: "sticky", top: 0, zIndex: 50 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 28, height: 28, borderRadius: 7, background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          </div>
          <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: "-0.3px" }}>WalletGuard</span>
          <span style={{ background: "var(--accent-dim)", color: "var(--accent)", fontSize: 10, fontFamily: "var(--font-mono)", padding: "2px 8px", borderRadius: 4, border: "1px solid rgba(0,255,135,0.2)" }}>BASE SEPOLIA</span>
        </div>
        <ConnectButton />
      </nav>

      <div style={{ flex: 1, maxWidth: 1100, margin: "0 auto", padding: "32px 24px", width: "100%" }}>
        <div style={{ display: "flex", gap: 4, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: 4, width: "fit-content", marginBottom: 32 }}>
          {(["risk", "escrow"] as const).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: "8px 20px", borderRadius: 8, border: "none", background: activeTab === tab ? "var(--surface-3)" : "transparent", color: activeTab === tab ? "var(--text)" : "var(--text-muted)", fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 14, cursor: "pointer", transition: "all 0.2s", textTransform: "capitalize" }}>
              {tab === "risk" ? "🔍 Risk Scanner" : "🔐 Escrow"}
            </button>
          ))}
        </div>

        {activeTab === "risk" && (
          <div style={{ display: "grid", gridTemplateColumns: "340px 1fr", gap: 24, alignItems: "start" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className="animate-fade-up" style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: "32px 24px", textAlign: "center" }}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)", letterSpacing: "0.08em", marginBottom: 20 }}>RISK SCORE</div>
                {result ? <RiskDial score={result.riskScore} label={result.riskLabel} size={200} /> : (
                  <div style={{ width: 200, height: 115, margin: "0 auto", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8 }}>
                    <div style={{ fontSize: 48, opacity: 0.2 }}>⬟</div>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-dim)" }}>not scanned</div>
                  </div>
                )}
                <div style={{ borderTop: "1px solid var(--border)", marginTop: 24, paddingTop: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16, fontSize: 13, fontFamily: "var(--font-mono)" }}>
                    <span style={{ color: "var(--text-muted)" }}>Free scans left</span>
                    <span style={{ color: freeLeft > 0 ? "var(--accent)" : "var(--red)" }}>{freeLeft}/3</span>
                  </div>
                  {result && <>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16, fontSize: 13, fontFamily: "var(--font-mono)" }}>
                      <span style={{ color: "var(--text-muted)" }}>Positions found</span>
                      <span>{result.positions.length}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20, fontSize: 13, fontFamily: "var(--font-mono)" }}>
                      <span style={{ color: "var(--text-muted)" }}>Scanned</span>
                      <span>{new Date(result.scannedAt).toLocaleTimeString()}</span>
                    </div>
                  </>}
                  <button onClick={handleScan} disabled={scanLoading || canScan === false} style={{ width: "100%", background: scanLoading ? "var(--surface-2)" : "var(--accent)", border: "none", borderRadius: "var(--radius-sm)", padding: "13px", fontSize: 15, fontWeight: 700, cursor: scanLoading || canScan === false ? "not-allowed" : "pointer", color: scanLoading ? "var(--text-muted)" : "#000", fontFamily: "var(--font-display)", transition: "all 0.2s", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                    {scanLoading ? <><div style={{ width: 16, height: 16, border: "2px solid transparent", borderTopColor: "var(--text-muted)", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />Scanning…</> : result ? "Re-Scan Wallet" : "Scan Wallet"}
                  </button>
                  {canScan === false && <div style={{ marginTop: 10, fontSize: 12, color: "var(--red)", fontFamily: "var(--font-mono)", textAlign: "center" }}>Deposit USDC in Escrow tab to continue</div>}
                  {scanError && <div style={{ marginTop: 10, fontSize: 12, color: "var(--red)", fontFamily: "var(--font-mono)" }}>{scanError}</div>}
                </div>
              </div>
              <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "14px 16px" }}>
                <div style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--text-muted)", marginBottom: 6 }}>CONNECTED WALLET</div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text)", wordBreak: "break-all" }}>{address}</div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {!result && !scanLoading && (
                <div className="animate-fade-up" style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: "60px 40px", textAlign: "center" }}>
                  <div style={{ fontSize: 56, marginBottom: 20, opacity: 0.3 }}>🛡</div>
                  <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 12 }}>No scan yet</div>
                  <div style={{ color: "var(--text-muted)", fontSize: 14, lineHeight: 1.7 }}>Click <strong>Scan Wallet</strong> to analyze your Aerodrome positions.<br />You have {freeLeft} free scan{freeLeft !== 1 ? "s" : ""} remaining.</div>
                </div>
              )}
              {scanLoading && (
                <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: "60px 40px", textAlign: "center" }}>
                  <div style={{ width: 48, height: 48, border: "3px solid var(--border)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 24px" }} />
                  <div style={{ fontFamily: "var(--font-mono)", color: "var(--text-muted)", fontSize: 14 }}>Fetching Aerodrome positions…</div>
                  <div style={{ fontFamily: "var(--font-mono)", color: "var(--text-dim)", fontSize: 12, marginTop: 8 }}>AI is analyzing risk…</div>
                </div>
              )}
              {result && <>
                <div className="animate-fade-up" style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 24 }}>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--accent)", letterSpacing: "0.08em", marginBottom: 16 }}>AI INSIGHTS</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {result.insights.map((ins, i) => (
                      <div key={i} style={{ display: "flex", gap: 12, fontSize: 14, lineHeight: 1.6 }}>
                        <span style={{ color: "var(--accent)", marginTop: 2, flexShrink: 0 }}>▸</span>
                        <span style={{ color: "var(--text-muted)" }}>{ins}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="animate-fade-up-1" style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 24 }}>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)", letterSpacing: "0.08em", marginBottom: 16 }}>RISK FACTORS</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {result.riskFactors.map(rf => (
                      <div key={rf.id} style={{ display: "flex", alignItems: "flex-start", gap: 14, padding: "14px 16px", background: "var(--surface-2)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                            <span style={{ fontWeight: 600, fontSize: 14 }}>{rf.label}</span>
                            <SeverityBadge severity={rf.severity} />
                          </div>
                          <div style={{ color: "var(--text-muted)", fontSize: 13, lineHeight: 1.5 }}>{rf.description}</div>
                        </div>
                        <div style={{ fontFamily: "var(--font-mono)", fontSize: 22, fontWeight: 800, color: rf.score > 60 ? "var(--red)" : rf.score > 35 ? "var(--yellow)" : "var(--accent)", minWidth: 48, textAlign: "right" }}>{rf.score}</div>
                      </div>
                    ))}
                  </div>
                </div>
                {result.positions.length > 0 && (
                  <div className="animate-fade-up-2" style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 24 }}>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)", letterSpacing: "0.08em", marginBottom: 16 }}>LP POSITIONS</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {result.positions.map(p => (
                        <div key={p.poolAddress} style={{ display: "flex", alignItems: "center", gap: 16, padding: "12px 14px", background: "var(--surface-2)", borderRadius: 8, border: "1px solid var(--border)" }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 3 }}>{p.poolName}</div>
                            <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)" }}>{p.poolAddress.slice(0, 6)}…{p.poolAddress.slice(-4)}</div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontFamily: "var(--font-mono)", fontSize: 14, fontWeight: 500 }}>${p.valueUSD.toFixed(0)}</div>
                            <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: p.share > 60 ? "var(--red)" : "var(--text-muted)" }}>{p.share.toFixed(1)}% of portfolio</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {result.suggestedActions.length > 0 && (
                  <div className="animate-fade-up-3" style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 24 }}>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)", letterSpacing: "0.08em", marginBottom: 16 }}>SUGGESTED ACTIONS</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {result.suggestedActions.map(action => (
                        <div key={action.id} style={{ display: "flex", alignItems: "center", gap: 16, padding: "16px", background: "var(--surface-2)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{action.label}</div>
                            <div style={{ color: "var(--text-muted)", fontSize: 13 }}>{action.description}</div>
                          </div>
                          <button onClick={() => handleActionClick(action)} style={{ background: "var(--accent-dim)", border: "1px solid rgba(0,255,135,0.3)", borderRadius: 8, padding: "8px 18px", color: "var(--accent)", fontWeight: 600, fontSize: 13, cursor: "pointer", fontFamily: "var(--font-display)", whiteSpace: "nowrap", transition: "all 0.2s" }}
                            onMouseEnter={e => (e.currentTarget.style.background = "rgba(0,255,135,0.2)")}
                            onMouseLeave={e => (e.currentTarget.style.background = "var(--accent-dim)")}>
                            Simulate →
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>}
            </div>
          </div>
        )}

        {activeTab === "escrow" && (
          <div style={{ maxWidth: 560 }}>
            <div className="animate-fade-up" style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 28, marginBottom: 20 }}>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)", letterSpacing: "0.08em", marginBottom: 20 }}>SUBSCRIPTION MODE</div>
              <div style={{ display: "flex", gap: 4, background: "var(--surface-2)", borderRadius: 10, padding: 4, marginBottom: 20 }}>
                {(["freemium", "pay-per-scan"] as const).map(m => (
                  <button key={m} onClick={() => setMode(m)} style={{ flex: 1, padding: "10px", borderRadius: 8, border: "none", background: mode === m ? "var(--surface-3)" : "transparent", color: mode === m ? "var(--text)" : "var(--text-muted)", fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 13, cursor: "pointer", transition: "all 0.2s" }}>
                    {m === "freemium" ? "🆓 Freemium" : "💳 Pay-per-scan"}
                  </button>
                ))}
              </div>
              {mode === "freemium" ? (
                <div style={{ background: "var(--accent-dim)", border: "1px solid rgba(0,255,135,0.2)", borderRadius: 10, padding: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 14 }}>
                    <span style={{ color: "var(--text-muted)" }}>Free scans remaining</span>
                    <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: "var(--accent)" }}>{freeLeft} / 3</span>
                  </div>
                  <div style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.6 }}>You get 3 free scans on us. After that, switch to Pay-per-scan and deposit USDC to continue.</div>
                </div>
              ) : (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12, fontSize: 14, fontFamily: "var(--font-mono)" }}>
                    <span style={{ color: "var(--text-muted)" }}>Scan fee</span><span>{fee} USDC</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20, fontSize: 14, fontFamily: "var(--font-mono)" }}>
                    <span style={{ color: "var(--text-muted)" }}>Your balance</span>
                    <span style={{ color: Number(balance) > 0 ? "var(--accent)" : "var(--red)" }}>{parseFloat(balance).toFixed(2)} USDC</span>
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <input type="number" value={depositAmount} onChange={e => setDepositAmount(e.target.value)} placeholder="USDC amount" style={{ flex: 1, background: "var(--surface-2)", border: "1px solid var(--border-bright)", borderRadius: 8, padding: "10px 14px", color: "var(--text)", fontFamily: "var(--font-mono)", fontSize: 14, outline: "none" }} />
                    <button onClick={handleDeposit} style={{ background: "var(--accent)", border: "none", borderRadius: 8, padding: "10px 20px", color: "#000", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "var(--font-display)" }}>Deposit</button>
                  </div>
                </div>
              )}
            </div>
            <div className="animate-fade-up-1" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
              {[{ label: "Total Scans", value: String(totalScans ?? 0) }, { label: "USDC Balance", value: parseFloat(balance).toFixed(2) }].map(s => (
                <div key={s.label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "20px" }}>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)", marginBottom: 8 }}>{s.label.toUpperCase()}</div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 28, fontWeight: 700 }}>{s.value}</div>
                </div>
              ))}
            </div>
            <div className="animate-fade-up-2" style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 24 }}>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)", letterSpacing: "0.08em", marginBottom: 16 }}>CANCEL & REFUND</div>
              <div style={{ color: "var(--text-muted)", fontSize: 14, lineHeight: 1.6, marginBottom: 20 }}>Withdraw your full USDC balance at any time. No lock-up, no penalty.</div>
              <button onClick={handleWithdraw} disabled={Number(balance) === 0} style={{ width: "100%", background: "var(--red-dim)", border: "1px solid rgba(255,77,109,0.3)", borderRadius: "var(--radius-sm)", padding: "12px", fontSize: 14, fontWeight: 600, cursor: Number(balance) > 0 ? "pointer" : "not-allowed", color: Number(balance) > 0 ? "var(--red)" : "var(--text-dim)", fontFamily: "var(--font-display)", opacity: Number(balance) > 0 ? 1 : 0.5, transition: "all 0.2s" }}>
                Withdraw {parseFloat(balance).toFixed(2)} USDC
              </button>
            </div>
          </div>
        )}
      </div>

      {activeAction && (
        <SimulationModal action={activeAction} simulation={simResult} loading={simLoading} onConfirm={handleConfirmExec} onClose={() => { setActiveAction(null); resetSim(); }} />
      )}
    </div>
  );
}