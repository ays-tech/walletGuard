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
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  useEffect(() => { if (!isConnected) router.push("/"); }, [isConnected, router]);

  const { data: escrowBalance, refetch: refetchBalance } = useReadContract({ address: ESCROW_ADDRESS, abi: ESCROW_ABI, functionName: "balanceOf", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: freeScansLeft, refetch: refetchFree } = useReadContract({ address: ESCROW_ADDRESS, abi: ESCROW_ABI, functionName: "freeScansRemaining", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: canScan } = useReadContract({ address: ESCROW_ADDRESS, abi: ESCROW_ABI, functionName: "canScan", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: scanFee } = useReadContract({ address: ESCROW_ADDRESS, abi: ESCROW_ABI, functionName: "scanFee", query: { enabled: true } });
  const { data: totalScans } = useReadContract({ address: ESCROW_ADDRESS, abi: ESCROW_ABI, functionName: "totalScans", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { writeContractAsync } = useWriteContract();

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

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

  const handleDeposit = async () => {
    if (!address) return;
    try {
      await writeContractAsync({ address: USDC_ADDRESS, abi: [{ inputs: [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }], name: "approve", outputs: [{ name: "", type: "bool" }], stateMutability: "nonpayable", type: "function" }], functionName: "approve", args: [ESCROW_ADDRESS, parseUnits(depositAmount, 6)] });
      await writeContractAsync({ address: ESCROW_ADDRESS, abi: ESCROW_ABI, functionName: "deposit", args: [parseUnits(depositAmount, 6)] });
      showToast(`Deposited ${depositAmount} USDC`);
      refetchBalance();
    } catch { showToast("Deposit failed", "error"); }
  };

  const handleWithdraw = async () => {
    try {
      await writeContractAsync({ address: ESCROW_ADDRESS, abi: ESCROW_ABI, functionName: "withdrawBalance" });
      showToast("Withdrawn successfully");
      refetchBalance();
    } catch { showToast("Withdraw failed", "error"); }
  };

  const freeLeft = Number(freeScansLeft ?? 0);
  const balance  = escrowBalance ? formatUnits(escrowBalance as bigint, 6) : "0";
  const fee      = scanFee ? formatUnits(scanFee as bigint, 6) : "0.50";

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", position: "relative", zIndex: 1 }}>

      {/* Toast */}
      {toast && (
        <div style={{ position: "fixed", top: 20, right: 20, zIndex: 300, background: "var(--surface-3)", border: `1px solid ${toast.type === "success" ? "rgba(0,200,150,0.3)" : "rgba(255,59,92,0.3)"}`, borderRadius: "var(--radius)", padding: "10px 16px", fontFamily: "var(--font-mono)", fontSize: 12, color: toast.type === "success" ? "var(--green)" : "var(--red)", animation: "fadeUp 0.3s ease", display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 5, height: 5, borderRadius: "50%", background: toast.type === "success" ? "var(--green)" : "var(--red)" }} />
          {toast.msg}
        </div>
      )}

      {/* Nav */}
      <nav style={{ height: 52, padding: "0 24px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(10,10,11,0.95)", backdropFilter: "blur(12px)", position: "sticky", top: 0, zIndex: 50 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 22, height: 22, background: "var(--accent)", borderRadius: 5, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            </div>
            <span style={{ fontWeight: 700, fontSize: 14, letterSpacing: "-0.3px" }}>WalletGuard</span>
          </div>
          {/* Tabs */}
          <div style={{ display: "flex", gap: 0, borderLeft: "1px solid var(--border)", paddingLeft: 20 }}>
            {(["risk", "escrow"] as const).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: "6px 14px", background: "none", border: "none", borderBottom: `2px solid ${activeTab === tab ? "var(--accent)" : "transparent"}`, color: activeTab === tab ? "var(--text)" : "var(--text-2)", fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 13, cursor: "pointer", transition: "all 0.15s", letterSpacing: "-0.1px" }}>
                {tab === "risk" ? "Risk Scanner" : "Escrow"}
              </button>
            ))}
          </div>
        </div>
        <ConnectButton />
      </nav>

      <div style={{ flex: 1, maxWidth: 1080, margin: "0 auto", padding: "28px 24px", width: "100%" }}>

        {/* ── RISK TAB ── */}
        {activeTab === "risk" && (
          <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 20, alignItems: "start" }}>

            {/* Left panel */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

              {/* Score card */}
              <div className="card fade-up" style={{ padding: "24px 20px" }}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-3)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 20 }}>Risk Score</div>
                {result ? (
                  <RiskDial score={result.riskScore} label={result.riskLabel} />
                ) : (
                  <div style={{ textAlign: "center", padding: "20px 0" }}>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 48, fontWeight: 600, color: "var(--surface-3)", letterSpacing: "-2px" }}>—</div>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-3)", marginTop: 8 }}>not scanned</div>
                  </div>
                )}
              </div>

              {/* Scan meta */}
              <div className="card fade-up-1" style={{ padding: "16px 20px" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <MetaRow label="Free scans" value={`${freeLeft} / 3`} highlight={freeLeft > 0} />
                  {result && <>
                    <div className="divider" />
                    <MetaRow label="Positions" value={String(result.positions.length)} />
                    <MetaRow label="Scanned at" value={new Date(result.scannedAt).toLocaleTimeString()} />
                  </>}
                  <div className="divider" />
                  <button onClick={handleScan} disabled={scanLoading || canScan === false} className="btn btn-primary" style={{ width: "100%", marginTop: 4, padding: "10px" }}>
                    {scanLoading ? (
                      <><div style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />Scanning…</>
                    ) : result ? "Re-scan Wallet" : "Scan Wallet"}
                  </button>
                  {canScan === false && <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--red)", textAlign: "center" }}>Deposit USDC to continue scanning</div>}
                  {scanError && <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--red)" }}>{scanError}</div>}
                </div>
              </div>

              {/* Wallet */}
              <div className="card fade-up-2" style={{ padding: "14px 16px" }}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-3)", letterSpacing: "0.08em", marginBottom: 8 }}>WALLET</div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-2)", wordBreak: "break-all", lineHeight: 1.6 }}>{address}</div>
              </div>
            </div>

            {/* Right panel */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {!result && !scanLoading && (
                <div className="card fade-up" style={{ padding: "64px 40px", textAlign: "center" }}>
                  <div style={{ width: 40, height: 40, background: "var(--surface-2)", border: "1px solid var(--border-2)", borderRadius: "var(--radius)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" strokeWidth="1.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 8, letterSpacing: "-0.2px" }}>No scan data</div>
                  <div style={{ color: "var(--text-2)", fontSize: 13, lineHeight: 1.7 }}>
                    Connect your wallet and click <strong>Scan Wallet</strong> to analyze<br />your Aerodrome LP positions on Base.
                  </div>
                </div>
              )}

              {scanLoading && (
                <div className="card" style={{ padding: "64px 40px", textAlign: "center" }}>
                  <div style={{ width: 36, height: 36, border: "2px solid var(--border-2)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 20px" }} />
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--text-2)", marginBottom: 6 }}>Fetching on-chain positions…</div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-3)" }}>AI computing risk analysis</div>
                </div>
              )}

              {result && (
                <>
                  {/* Insights */}
                  <div className="card fade-up" style={{ padding: "20px" }}>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-3)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 14 }}>AI Insights</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {result.insights.map((ins, i) => (
                        <div key={i} style={{ display: "flex", gap: 10, fontSize: 13, lineHeight: 1.65 }}>
                          <span style={{ color: "var(--accent)", fontFamily: "var(--font-mono)", fontSize: 11, marginTop: 3, flexShrink: 0 }}>→</span>
                          <span style={{ color: "var(--text-2)" }}>{ins}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Risk Factors */}
                  <div className="card fade-up-1" style={{ padding: "20px" }}>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-3)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 14 }}>Risk Factors</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {result.riskFactors.map(rf => (
                        <div key={rf.id} style={{ display: "flex", alignItems: "flex-start", gap: 14, padding: "12px 14px", background: "var(--surface-2)", borderRadius: "var(--radius)", border: "1px solid var(--border)" }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
                              <span style={{ fontWeight: 600, fontSize: 13, letterSpacing: "-0.1px" }}>{rf.label}</span>
                              <SeverityBadge severity={rf.severity} />
                            </div>
                            <div style={{ color: "var(--text-2)", fontSize: 12, lineHeight: 1.6 }}>{rf.description}</div>
                          </div>
                          <div style={{ fontFamily: "var(--font-mono)", fontSize: 24, fontWeight: 600, color: rf.score > 60 ? "var(--red)" : rf.score > 35 ? "var(--yellow)" : "var(--green)", minWidth: 44, textAlign: "right", lineHeight: 1 }}>
                            {rf.score}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Positions */}
                  {result.positions.length > 0 && (
                    <div className="card fade-up-2" style={{ padding: "20px" }}>
                      <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-3)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 14 }}>LP Positions</div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 1, background: "var(--border)", borderRadius: "var(--radius-sm)", overflow: "hidden" }}>
                        {result.positions.map((p, i) => (
                          <div key={p.poolAddress} style={{ display: "flex", alignItems: "center", gap: 14, padding: "11px 14px", background: "var(--surface-2)" }}>
                            <div style={{ width: 28, height: 28, background: "var(--surface-3)", borderRadius: "var(--radius-sm)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-3)", flexShrink: 0 }}>
                              {String(i + 1).padStart(2, "0")}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 2 }}>{p.poolName}</div>
                              <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-3)" }}>{p.poolAddress.slice(0, 8)}…{p.poolAddress.slice(-6)}</div>
                            </div>
                            <div style={{ textAlign: "right" }}>
                              <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 500 }}>${p.valueUSD.toFixed(0)}</div>
                              <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: p.share > 60 ? "var(--red)" : "var(--text-3)" }}>{p.share.toFixed(1)}%</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  {result.suggestedActions.length > 0 && (
                    <div className="card fade-up-3" style={{ padding: "20px" }}>
                      <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-3)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 14 }}>Suggested Actions</div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {result.suggestedActions.map(action => (
                          <div key={action.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px", background: "var(--surface-2)", borderRadius: "var(--radius)", border: "1px solid var(--border)" }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 3, letterSpacing: "-0.1px" }}>{action.label}</div>
                              <div style={{ color: "var(--text-2)", fontSize: 12, lineHeight: 1.55 }}>{action.description}</div>
                            </div>
                            <button onClick={() => handleActionClick(action)} className="btn btn-ghost" style={{ padding: "7px 14px", fontSize: 12, flexShrink: 0 }}>
                              Simulate
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* ── ESCROW TAB ── */}
        {activeTab === "escrow" && (
          <div style={{ maxWidth: 520 }}>

            {/* Mode toggle */}
            <div className="card fade-up" style={{ padding: "20px", marginBottom: 12 }}>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-3)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 14 }}>Subscription Mode</div>
              <div style={{ display: "flex", gap: 1, background: "var(--border)", borderRadius: "var(--radius-sm)", overflow: "hidden", marginBottom: 16 }}>
                {(["freemium", "pay-per-scan"] as const).map(m => (
                  <button key={m} onClick={() => setMode(m)} style={{ flex: 1, padding: "9px", background: mode === m ? "var(--surface-3)" : "var(--surface-2)", border: "none", color: mode === m ? "var(--text)" : "var(--text-2)", fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 12, cursor: "pointer", transition: "all 0.15s", letterSpacing: "-0.1px" }}>
                    {m === "freemium" ? "Freemium" : "Pay-per-scan"}
                  </button>
                ))}
              </div>

              {mode === "freemium" ? (
                <div style={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "14px 16px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-2)" }}>Free scans remaining</span>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: 18, fontWeight: 600, color: freeLeft > 0 ? "var(--green)" : "var(--red)" }}>{freeLeft}<span style={{ fontSize: 12, color: "var(--text-3)", fontWeight: 400 }}>/3</span></span>
                  </div>
                  <div style={{ height: 3, background: "var(--surface-3)", borderRadius: 2, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${(freeLeft / 3) * 100}%`, background: "var(--green)", borderRadius: 2, transition: "width 0.6s ease" }} />
                  </div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-3)", marginTop: 10, lineHeight: 1.6 }}>
                    3 free scans included. Switch to pay-per-scan when exhausted.
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
                    <MetaRow label="Scan fee" value={`${fee} USDC`} />
                    <MetaRow label="Your balance" value={`${parseFloat(balance).toFixed(2)} USDC`} highlight={Number(balance) > 0} />
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input type="number" value={depositAmount} onChange={e => setDepositAmount(e.target.value)} placeholder="Amount" style={{ flex: 1, background: "var(--surface-2)", border: "1px solid var(--border-2)", borderRadius: "var(--radius)", padding: "9px 12px", color: "var(--text)", fontFamily: "var(--font-mono)", fontSize: 13, outline: "none" }} />
                    <button onClick={handleDeposit} className="btn btn-primary" style={{ padding: "9px 18px", fontSize: 13 }}>Deposit USDC</button>
                  </div>
                </div>
              )}
            </div>

            {/* Stats */}
            <div className="fade-up-1" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1, background: "var(--border)", borderRadius: "var(--radius-lg)", overflow: "hidden", marginBottom: 12 }}>
              {[
                { label: "Total Scans", value: String(totalScans ?? 0) },
                { label: "USDC Balance", value: parseFloat(balance).toFixed(2) },
              ].map(s => (
                <div key={s.label} style={{ background: "var(--surface)", padding: "18px 20px" }}>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-3)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8 }}>{s.label}</div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 26, fontWeight: 600, letterSpacing: "-0.5px" }}>{s.value}</div>
                </div>
              ))}
            </div>

            {/* Withdraw */}
            <div className="card fade-up-2" style={{ padding: "20px" }}>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-3)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 10 }}>Cancel & Refund</div>
              <div style={{ color: "var(--text-2)", fontSize: 12, lineHeight: 1.65, marginBottom: 14 }}>
                Withdraw your full USDC balance at any time. No lock-up period, no penalty.
              </div>
              <button onClick={handleWithdraw} disabled={Number(balance) === 0} className="btn btn-danger" style={{ width: "100%" }}>
                Withdraw {parseFloat(balance).toFixed(2)} USDC
              </button>
            </div>
          </div>
        )}
      </div>

      {activeAction && (
        <SimulationModal action={activeAction} simulation={simResult} loading={simLoading}
          onConfirm={() => { showToast("Transaction submitted via ERC-4337 bundler"); setActiveAction(null); resetSim(); }}
          onClose={() => { setActiveAction(null); resetSim(); }}
        />
      )}
    </div>
  );
}

function MetaRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-3)" }}>{label}</span>
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 500, color: highlight ? "var(--green)" : "var(--text-2)" }}>{value}</span>
    </div>
  );
}