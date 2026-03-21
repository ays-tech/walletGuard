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

function Toast({ msg, type }: { msg: string; type: "success"|"error" }) {
  return (
    <div style={{ position:"fixed", top:20, right:20, zIndex:300, background:"var(--s3)", border:`1px solid ${type==="success"?"rgba(16,185,129,.3)":"rgba(244,63,94,.3)"}`, borderRadius:"var(--r)", padding:"10px 16px", display:"flex", alignItems:"center", gap:9, animation:"fadeUp .3s ease", boxShadow:"0 8px 32px rgba(0,0,0,.4)" }}>
      <div style={{ width:6, height:6, borderRadius:"50%", background:type==="success"?"var(--emerald)":"var(--rose)", flexShrink:0 }} />
      <span className="mono" style={{ fontSize:12, color:type==="success"?"var(--emerald)":"var(--rose)" }}>{msg}</span>
    </div>
  );
}

function StatCard({ label, value, sub, color }: { label:string; value:string; sub?:string; color?:string }) {
  return (
    <div style={{ background:"var(--s2)", border:"1px solid var(--b0)", borderRadius:"var(--r)", padding:"14px 16px" }}>
      <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".08em", textTransform:"uppercase", marginBottom:8 }}>{label}</div>
      <div className="mono" style={{ fontSize:22, fontWeight:600, letterSpacing:"-.5px", color: color || "var(--t0)" }}>{value}</div>
      {sub && <div className="mono" style={{ fontSize:10, color:"var(--t2)", marginTop:4 }}>{sub}</div>}
    </div>
  );
}

function MetaRow({ label, value, highlight }: { label:string; value:string; highlight?:boolean }) {
  return (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"6px 0" }}>
      <span className="mono" style={{ fontSize:11, color:"var(--t2)" }}>{label}</span>
      <span className="mono" style={{ fontSize:12, fontWeight:500, color: highlight ? "var(--emerald)" : "var(--t1)" }}>{value}</span>
    </div>
  );
}

export default function DashboardClient() {
  const { address, isConnected } = useAccount();
  const router = useRouter();
  const { result, loading:scanLoading, error:scanError, scan } = useScan();
  const { result:simResult, loading:simLoading, simulate, reset:resetSim } = useSimulate();
  const [activeAction, setActiveAction] = useState<Action|null>(null);
  const [activeTab, setActiveTab] = useState<"risk"|"escrow">("risk");
  const [mode, setMode] = useState<"freemium"|"pay-per-scan">("freemium");
  const [depositAmount, setDepositAmount] = useState("5");
  const [toast, setToast] = useState<{msg:string;type:"success"|"error"}|null>(null);

  useEffect(() => { if (!isConnected) router.push("/"); }, [isConnected, router]);

  const { data:escrowBalance, refetch:refetchBalance } = useReadContract({ address:ESCROW_ADDRESS, abi:ESCROW_ABI, functionName:"balanceOf", args:address?[address]:undefined, query:{enabled:!!address} });
  const { data:freeScansLeft, refetch:refetchFree } = useReadContract({ address:ESCROW_ADDRESS, abi:ESCROW_ABI, functionName:"freeScansRemaining", args:address?[address]:undefined, query:{enabled:!!address} });
  const { data:canScan } = useReadContract({ address:ESCROW_ADDRESS, abi:ESCROW_ABI, functionName:"canScan", args:address?[address]:undefined, query:{enabled:!!address} });
  const { data:scanFee } = useReadContract({ address:ESCROW_ADDRESS, abi:ESCROW_ABI, functionName:"scanFee", query:{enabled:true} });
  const { data:totalScans } = useReadContract({ address:ESCROW_ADDRESS, abi:ESCROW_ABI, functionName:"totalScans", args:address?[address]:undefined, query:{enabled:!!address} });
  const { writeContractAsync } = useWriteContract();

  const showToast = (msg:string, type:"success"|"error"="success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleScan = async () => {
    if (!address) return;
    await scan(address);
    refetchFree(); refetchBalance();
  };

  const handleDeposit = async () => {
    if (!address) return;
    try {
      await writeContractAsync({ address:USDC_ADDRESS, abi:[{inputs:[{name:"spender",type:"address"},{name:"amount",type:"uint256"}],name:"approve",outputs:[{name:"",type:"bool"}],stateMutability:"nonpayable",type:"function"}], functionName:"approve", args:[ESCROW_ADDRESS, parseUnits(depositAmount,6)] });
      await writeContractAsync({ address:ESCROW_ADDRESS, abi:ESCROW_ABI, functionName:"deposit", args:[parseUnits(depositAmount,6)] });
      showToast(`Deposited ${depositAmount} USDC`);
      refetchBalance();
    } catch { showToast("Deposit failed","error"); }
  };

  const handleWithdraw = async () => {
    try {
      await writeContractAsync({ address:ESCROW_ADDRESS, abi:ESCROW_ABI, functionName:"withdrawBalance" });
      showToast("Withdrawn successfully");
      refetchBalance();
    } catch { showToast("Withdraw failed","error"); }
  };

  const freeLeft = Number(freeScansLeft ?? 0);
  const balance  = escrowBalance ? formatUnits(escrowBalance as bigint, 6) : "0";
  const fee      = scanFee ? formatUnits(scanFee as bigint, 6) : "0.50";

  return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column" }}>
      {toast && <Toast {...toast} />}

      {/* Nav */}
      <nav style={{ height:52, padding:"0 24px", borderBottom:"1px solid var(--b0)", display:"flex", justifyContent:"space-between", alignItems:"center", background:"rgba(9,9,11,.92)", backdropFilter:"blur(16px)", position:"sticky", top:0, zIndex:50 }}>
        <div style={{ display:"flex", alignItems:"center", gap:0 }}>
          {/* Logo */}
          <div style={{ display:"flex", alignItems:"center", gap:8, paddingRight:20, borderRight:"1px solid var(--b0)" }}>
            <div style={{ width:24, height:24, background:"var(--indigo)", borderRadius:6, display:"flex", alignItems:"center", justifyContent:"center" }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            </div>
            <span style={{ fontWeight:800, fontSize:14, letterSpacing:"-.3px" }}>WalletGuard</span>
          </div>
          {/* Tabs */}
          <div style={{ display:"flex", marginLeft:8 }}>
            {(["risk","escrow"] as const).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{ height:52, padding:"0 16px", background:"none", border:"none", borderBottom:`2px solid ${activeTab===tab?"var(--indigo)":"transparent"}`, color:activeTab===tab?"var(--t0)":"var(--t2)", fontFamily:"var(--sans)", fontWeight:600, fontSize:13, cursor:"pointer", transition:"all .15s", letterSpacing:"-.1px" }}>
                {tab === "risk" ? "Risk Scanner" : "Escrow"}
              </button>
            ))}
          </div>
        </div>
        <ConnectButton />
      </nav>

      <div style={{ flex:1, maxWidth:1080, margin:"0 auto", padding:"28px 24px", width:"100%" }}>

        {/* ─── RISK TAB ─── */}
        {activeTab === "risk" && (
          <div style={{ display:"grid", gridTemplateColumns:"280px 1fr", gap:18, alignItems:"start" }}>

            {/* Sidebar */}
            <div style={{ display:"flex", flexDirection:"column", gap:10 }}>

              {/* Score */}
              <div className="card fu" style={{ padding:"22px 18px", textAlign:"center" }}>
                <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".1em", textTransform:"uppercase", marginBottom:18 }}>Risk Score</div>
                {result
                  ? <RiskDial score={result.riskScore} label={result.riskLabel} />
                  : <div style={{ padding:"20px 0" }}>
                      <div className="mono" style={{ fontSize:52, fontWeight:600, color:"var(--s3)", letterSpacing:"-2px" }}>—</div>
                      <div className="mono" style={{ fontSize:10, color:"var(--t2)", marginTop:6 }}>not scanned</div>
                    </div>
                }
              </div>

              {/* Scan action */}
              <div className="card fu1" style={{ padding:"16px" }}>
                <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                  <MetaRow label="Free scans" value={`${freeLeft} / 3`} highlight={freeLeft > 0} />
                  {result && <>
                    <div className="divider" />
                    <MetaRow label="Positions" value={String(result.positions.length)} />
                    <MetaRow label="Scanned" value={new Date(result.scannedAt).toLocaleTimeString()} />
                  </>}
                  <div className="divider" style={{ marginTop:4 }} />
                  <button onClick={handleScan} disabled={scanLoading || canScan===false} className="btn btn-primary" style={{ width:"100%", marginTop:2, padding:"10px" }}>
                    {scanLoading
                      ? <><div style={{ width:13,height:13,border:"2px solid rgba(255,255,255,.3)",borderTopColor:"#fff",borderRadius:"50%",animation:"spin .7s linear infinite" }} />Scanning…</>
                      : result ? "Re-scan Wallet" : "Scan Wallet"
                    }
                  </button>
                  {canScan===false && <p className="mono" style={{ fontSize:11,color:"var(--rose)",textAlign:"center" }}>Deposit USDC in Escrow tab</p>}
                  {scanError && <p className="mono" style={{ fontSize:11,color:"var(--rose)" }}>{scanError}</p>}
                </div>
              </div>

              {/* Wallet */}
              <div className="card fu2" style={{ padding:"12px 14px" }}>
                <div className="mono" style={{ fontSize:10,color:"var(--t2)",letterSpacing:".08em",textTransform:"uppercase",marginBottom:7 }}>Wallet</div>
                <div className="mono" style={{ fontSize:10,color:"var(--t1)",wordBreak:"break-all",lineHeight:1.7 }}>{address}</div>
              </div>
            </div>

            {/* Main content */}
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>

              {/* Empty state */}
              {!result && !scanLoading && (
                <div className="card fu" style={{ padding:"72px 40px", textAlign:"center" }}>
                  <div style={{ width:48,height:48,background:"var(--s2)",border:"1px solid var(--b1)",borderRadius:"var(--r)",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 18px" }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--t2)" strokeWidth="1.5" strokeLinecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><circle cx="12" cy="13" r="2"/></svg>
                  </div>
                  <div style={{ fontSize:16,fontWeight:700,marginBottom:8,letterSpacing:"-.2px" }}>Ready to scan</div>
                  <div style={{ color:"var(--t1)",fontSize:13,lineHeight:1.7,maxWidth:320,margin:"0 auto" }}>
                    Connect your wallet and click <strong>Scan Wallet</strong> to analyze your Aerodrome LP positions. You have <strong style={{color:"var(--emerald)"}}>{freeLeft} free scan{freeLeft!==1?"s":""}</strong> remaining.
                  </div>
                </div>
              )}

              {/* Loading */}
              {scanLoading && (
                <div className="card" style={{ padding:"72px 40px", textAlign:"center" }}>
                  <div style={{ width:40,height:40,border:"2px solid var(--b1)",borderTopColor:"var(--indigo)",borderRadius:"50%",animation:"spin .8s linear infinite",margin:"0 auto 20px" }} />
                  <div style={{ fontSize:14,fontWeight:600,marginBottom:6 }}>Analyzing positions</div>
                  <div className="mono" style={{ fontSize:12,color:"var(--t2)" }}>Fetching on-chain data · running AI risk model</div>
                </div>
              )}

              {result && (
                <>
                  {/* Summary row */}
                  <div className="fu" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10 }}>
                    <StatCard label="Risk Score" value={String(result.riskScore)}
                      color={result.riskScore<25?"var(--emerald)":result.riskScore<50?"var(--amber)":result.riskScore<75?"var(--coral)":"var(--rose)"}
                      sub={result.riskLabel} />
                    <StatCard label="Positions" value={String(result.positions.length)} sub="LP pools found" />
                    <StatCard label="Issues" value={String(result.riskFactors.filter(r=>r.severity==="high"||r.severity==="critical").length)} sub="High severity" color="var(--rose)" />
                  </div>

                  {/* Insights */}
                  <div className="card fu1" style={{ padding:"20px" }}>
                    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
                      <div className="mono" style={{ fontSize:10,color:"var(--t2)",letterSpacing:".1em",textTransform:"uppercase" }}>AI Insights</div>
                      <span className="badge badge-indigo">Cerebras / Groq</span>
                    </div>
                    <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                      {result.insights.map((ins,i) => (
                        <div key={i} style={{ display:"flex", gap:12, padding:"10px 12px", background:"var(--s2)", borderRadius:"var(--r-sm)", border:"1px solid var(--b0)" }}>
                          <div className="mono" style={{ fontSize:10,color:"var(--indigo)",marginTop:3,flexShrink:0 }}>→</div>
                          <span style={{ fontSize:13,color:"var(--t1)",lineHeight:1.65 }}>{ins}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Risk Factors */}
                  <div className="card fu2" style={{ padding:"20px" }}>
                    <div className="mono" style={{ fontSize:10,color:"var(--t2)",letterSpacing:".1em",textTransform:"uppercase",marginBottom:16 }}>Risk Breakdown</div>
                    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                      {result.riskFactors.map(rf => (
                        <div key={rf.id} style={{ display:"flex", alignItems:"flex-start", gap:14, padding:"12px 14px", background:"var(--s2)", borderRadius:"var(--r-sm)", border:"1px solid var(--b0)", transition:"border-color .2s" }}>
                          <div style={{ flex:1 }}>
                            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:5 }}>
                              <span style={{ fontWeight:700,fontSize:13,letterSpacing:"-.1px" }}>{rf.label}</span>
                              <SeverityBadge severity={rf.severity} />
                            </div>
                            <p style={{ color:"var(--t1)",fontSize:12,lineHeight:1.6 }}>{rf.description}</p>
                          </div>
                          {/* Score bar */}
                          <div style={{ textAlign:"right", flexShrink:0, minWidth:52 }}>
                            <div className="mono" style={{ fontSize:22,fontWeight:600,letterSpacing:"-1px",color:rf.score>60?"var(--rose)":rf.score>35?"var(--amber)":"var(--emerald)",lineHeight:1 }}>{rf.score}</div>
                            <div className="mono" style={{ fontSize:9,color:"var(--t2)",marginTop:2 }}>/100</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Positions */}
                  {result.positions.length > 0 && (
                    <div className="card fu3" style={{ padding:"20px" }}>
                      <div className="mono" style={{ fontSize:10,color:"var(--t2)",letterSpacing:".1em",textTransform:"uppercase",marginBottom:14 }}>LP Positions</div>
                      <div style={{ display:"flex", flexDirection:"column", gap:1, background:"var(--b0)", borderRadius:"var(--r-sm)", overflow:"hidden" }}>
                        {result.positions.map((p,i) => (
                          <div key={p.poolAddress} style={{ display:"flex", alignItems:"center", gap:14, padding:"11px 14px", background:"var(--s2)" }}>
                            <div className="mono" style={{ width:28,height:28,background:"var(--s3)",border:"1px solid var(--b1)",borderRadius:"var(--r-sm)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:"var(--t2)",flexShrink:0 }}>
                              {String(i+1).padStart(2,"0")}
                            </div>
                            <div style={{ flex:1 }}>
                              <div style={{ fontWeight:700,fontSize:13,marginBottom:2 }}>{p.poolName}</div>
                              <div className="mono" style={{ fontSize:10,color:"var(--t2)" }}>{p.poolAddress.slice(0,8)}…{p.poolAddress.slice(-6)}</div>
                            </div>
                            <div style={{ textAlign:"right" }}>
                              <div className="mono" style={{ fontSize:13,fontWeight:500 }}>${p.valueUSD.toFixed(0)}</div>
                              <div className="mono" style={{ fontSize:10,color:p.share>60?"var(--rose)":"var(--t2)" }}>{p.share.toFixed(1)}%</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  {result.suggestedActions.length > 0 && (
                    <div className="card fu4" style={{ padding:"20px" }}>
                      <div className="mono" style={{ fontSize:10,color:"var(--t2)",letterSpacing:".1em",textTransform:"uppercase",marginBottom:14 }}>Suggested Actions</div>
                      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                        {result.suggestedActions.map(action => (
                          <div key={action.id} style={{ display:"flex", alignItems:"center", gap:14, padding:"14px 16px", background:"var(--s2)", borderRadius:"var(--r-sm)", border:"1px solid var(--b0)", transition:"border-color .15s" }}>
                            <div style={{ flex:1 }}>
                              <div style={{ fontWeight:700,fontSize:13,marginBottom:3,letterSpacing:"-.1px" }}>{action.label}</div>
                              <div style={{ color:"var(--t1)",fontSize:12,lineHeight:1.55 }}>{action.description}</div>
                            </div>
                            <button onClick={() => { setActiveAction(action); simulate(address!,action,result.riskScore); }} className="btn btn-ghost" style={{ padding:"7px 14px",fontSize:12,flexShrink:0 }}>
                              Simulate →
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

        {/* ─── ESCROW TAB ─── */}
        {activeTab === "escrow" && (
          <div style={{ maxWidth:520 }}>

            {/* Mode toggle */}
            <div className="card fu" style={{ padding:"20px", marginBottom:12 }}>
              <div className="mono" style={{ fontSize:10,color:"var(--t2)",letterSpacing:".1em",textTransform:"uppercase",marginBottom:14 }}>Subscription Mode</div>
              <div style={{ display:"flex", gap:1, background:"var(--b0)", borderRadius:"var(--r-sm)", overflow:"hidden", marginBottom:18 }}>
                {(["freemium","pay-per-scan"] as const).map(m => (
                  <button key={m} onClick={() => setMode(m)} style={{ flex:1, padding:"9px", background:mode===m?"var(--s3)":"var(--s2)", border:"none", color:mode===m?"var(--t0)":"var(--t2)", fontFamily:"var(--sans)", fontWeight:600, fontSize:12, cursor:"pointer", transition:"all .15s" }}>
                    {m === "freemium" ? "Freemium" : "Pay-per-scan"}
                  </button>
                ))}
              </div>

              {mode === "freemium" ? (
                <div style={{ background:"var(--s2)", border:"1px solid var(--b1)", borderRadius:"var(--r)", padding:"14px 16px" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
                    <span className="mono" style={{ fontSize:12,color:"var(--t1)" }}>Free scans remaining</span>
                    <span className="mono" style={{ fontSize:20,fontWeight:600,color:freeLeft>0?"var(--emerald)":"var(--rose)" }}>
                      {freeLeft}<span style={{ fontSize:12,color:"var(--t2)",fontWeight:400 }}>/3</span>
                    </span>
                  </div>
                  <div style={{ height:3,background:"var(--s3)",borderRadius:2,overflow:"hidden",marginBottom:12 }}>
                    <div style={{ height:"100%",width:`${(freeLeft/3)*100}%`,background:"var(--emerald)",borderRadius:2,transition:"width .6s ease" }} />
                  </div>
                  <p className="mono" style={{ fontSize:11,color:"var(--t2)",lineHeight:1.65 }}>
                    3 free scans included for every wallet. Switch to pay-per-scan when your free quota is exhausted.
                  </p>
                </div>
              ) : (
                <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                  <div style={{ display:"flex", flexDirection:"column", gap:6, padding:"12px 14px", background:"var(--s2)", border:"1px solid var(--b1)", borderRadius:"var(--r)" }}>
                    <MetaRow label="Scan fee" value={`${fee} USDC`} />
                    <MetaRow label="Your balance" value={`${parseFloat(balance).toFixed(2)} USDC`} highlight={Number(balance)>0} />
                  </div>
                  <div style={{ display:"flex", gap:8 }}>
                    <input className="input" type="number" value={depositAmount} onChange={e=>setDepositAmount(e.target.value)} placeholder="Amount in USDC" style={{ flex:1 }} />
                    <button onClick={handleDeposit} className="btn btn-primary" style={{ padding:"9px 16px",fontSize:13 }}>Deposit</button>
                  </div>
                </div>
              )}
            </div>

            {/* Stats */}
            <div className="fu1" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:1, background:"var(--b0)", borderRadius:"var(--r-lg)", overflow:"hidden", marginBottom:12 }}>
              <StatCard label="Total Scans" value={String(totalScans ?? 0)} />
              <StatCard label="USDC Balance" value={parseFloat(balance).toFixed(2)} sub="Available to withdraw" />
            </div>

            {/* Withdraw */}
            <div className="card fu2" style={{ padding:"20px" }}>
              <div className="mono" style={{ fontSize:10,color:"var(--t2)",letterSpacing:".1em",textTransform:"uppercase",marginBottom:10 }}>Cancel & Refund</div>
              <p style={{ color:"var(--t1)",fontSize:13,lineHeight:1.65,marginBottom:16 }}>
                Withdraw your entire USDC balance at any time. No lock-up, no penalty — your funds, your control.
              </p>
              <button onClick={handleWithdraw} disabled={Number(balance)===0} className="btn btn-danger" style={{ width:"100%" }}>
                Withdraw {parseFloat(balance).toFixed(2)} USDC
              </button>
            </div>
          </div>
        )}
      </div>

      {activeAction && (
        <SimulationModal action={activeAction} simulation={simResult} loading={simLoading}
          onConfirm={() => { showToast("Transaction submitted via ERC-4337"); setActiveAction(null); resetSim(); }}
          onClose={() => { setActiveAction(null); resetSim(); }}
        />
      )}
    </div>
  );
}