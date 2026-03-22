"use client";
import { useAccount } from "wagmi";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { ConnectButton } from "@/components/ui/ConnectButton";
import { useScan } from "@/hooks/useScan";
import { useSimulate } from "@/hooks/useSimulate";
import { useWallets } from "@/hooks/useWallets";
import { useAlerts } from "@/hooks/useAlerts";
import { RiskDial } from "@/components/ui/RiskDial";
import { SeverityBadge } from "@/components/ui/SeverityBadge";
import { SimulationModal } from "@/components/ui/SimulationModal";
import { getScanHistory, saveScanToHistory, clearScanHistory, type ScanHistoryEntry } from "@/lib/storage";
import type { Action } from "@/types";

function Toast({ msg, type }: { msg:string; type:"success"|"error"|"warn" }) {
  const colors = { success:"var(--emerald)", error:"var(--rose)", warn:"var(--amber)" };
  return (
    <div style={{ position:"fixed", top:16, right:16, left:16, zIndex:400, background:"var(--s3)", border:`1px solid ${colors[type]}44`, borderRadius:"var(--r)", padding:"10px 14px", display:"flex", alignItems:"center", gap:9, animation:"fadeUp .3s ease", boxShadow:"0 8px 32px rgba(0,0,0,.5)", maxWidth:380, marginLeft:"auto" }}>
      <div style={{ width:6, height:6, borderRadius:"50%", background:colors[type], flexShrink:0 }} />
      <span className="mono" style={{ fontSize:12, color:colors[type], lineHeight:1.5, flex:1 }}>{msg}</span>
    </div>
  );
}

function MetaRow({ label, value, highlight, danger }: { label:string; value:string; highlight?:boolean; danger?:boolean }) {
  return (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"5px 0" }}>
      <span className="mono" style={{ fontSize:11, color:"var(--t2)" }}>{label}</span>
      <span className="mono" style={{ fontSize:12, fontWeight:500, color: danger?"var(--rose)":highlight?"var(--emerald)":"var(--t1)" }}>{value}</span>
    </div>
  );
}

function StatCard({ label, value, sub, color }: { label:string; value:string; sub?:string; color?:string }) {
  return (
    <div style={{ background:"var(--s2)", border:"1px solid var(--b0)", borderRadius:"var(--r)", padding:"12px 14px" }}>
      <div className="mono" style={{ fontSize:9, color:"var(--t2)", letterSpacing:".08em", textTransform:"uppercase", marginBottom:6 }}>{label}</div>
      <div className="mono" style={{ fontSize:20, fontWeight:600, letterSpacing:"-.5px", color:color||"var(--t0)", lineHeight:1 }}>{value}</div>
      {sub && <div className="mono" style={{ fontSize:10, color:"var(--t2)", marginTop:4 }}>{sub}</div>}
    </div>
  );
}

function HistorySparkline({ entries }: { entries: ScanHistoryEntry[] }) {
  if (entries.length < 2) return null;
  const scores = entries.slice(0, 10).reverse().map(e => e.riskScore);
  const max = Math.max(...scores, 1);
  const w = 120, h = 28;
  const pts = scores.map((s,i) => `${(i/(scores.length-1))*w},${h-(s/max)*h}`).join(" ");
  return (
    <svg width={w} height={h} style={{ display:"block" }}>
      <polyline points={pts} fill="none" stroke="var(--indigo)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      {scores.map((s,i) => <circle key={i} cx={(i/(scores.length-1))*w} cy={h-(s/max)*h} r="2.5" fill="var(--indigo)" />)}
    </svg>
  );
}

export default function DashboardClient() {
  const { address, isConnected } = useAccount();
  const router = useRouter();
  const { result, loading:scanLoading, error:scanError, scan } = useScan();
  const { result:simResult, loading:simLoading, simulate, reset:resetSim } = useSimulate();
  const { wallets, activeAddress, setActiveAddress, addWallet, removeWallet, updateLabel, refreshWallets } = useWallets();
  const { alerts, unreadCount, settings:alertSettings, updateSettings, requestPushPermission, dismissAlert } = useAlerts();

  const [activeTab, setActiveTab] = useState<"scan"|"wallets"|"history"|"alerts">("scan");
  const [activeAction, setActiveAction] = useState<Action|null>(null);
  const [toast, setToast] = useState<{msg:string;type:"success"|"error"|"warn"}|null>(null);
  const [scanHistory, setScanHistory] = useState<ScanHistoryEntry[]>([]);
  const [newWalletAddr, setNewWalletAddr] = useState("");
  const [newWalletLabel, setNewWalletLabel] = useState("");
  const [editingLabel, setEditingLabel] = useState<string|null>(null);
  const [scanTarget, setScanTarget] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => { if (!isConnected) router.push("/"); }, [isConnected, router]);

  useEffect(() => {
    if (address) { addWallet(address, "My Wallet"); setScanTarget(address); }
  }, [address]);

  useEffect(() => {
    if (result) { saveScanToHistory(result); refreshWallets(); }
  }, [result]);

  useEffect(() => {
    if (activeTab === "history") setScanHistory(getScanHistory());
  }, [activeTab]);

  const showToast = (msg:string, type:"success"|"error"|"warn"="success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleScan = async () => {
    const target = scanTarget || address;
    if (!target) return;
    await scan(target);
  };

  const handleAddWallet = () => {
    if (!newWalletAddr || !/^0x[0-9a-fA-F]{40}$/i.test(newWalletAddr)) { showToast("Invalid address","error"); return; }
    addWallet(newWalletAddr, newWalletLabel||undefined);
    setNewWalletAddr(""); setNewWalletLabel("");
    showToast("Wallet added");
  };

  const handleSwitchAndScan = async (addr:string) => {
    setActiveAddress(addr); setScanTarget(addr); setActiveTab("scan");
    await scan(addr);
  };

  const handleAlertToggle = async (enabled:boolean) => {
    if (enabled && alertSettings.pushEnabled) {
      const granted = await requestPushPermission();
      if (!granted) { showToast("Push notifications denied","warn"); updateSettings({enabled, pushEnabled:false}); return; }
    }
    updateSettings({enabled});
    showToast(enabled ? "Alerts enabled" : "Alerts disabled");
  };

  const handlePushToggle = async (enabled:boolean) => {
    if (enabled) { const granted = await requestPushPermission(); if (!granted) { showToast("Push denied","warn"); return; } }
    updateSettings({pushEnabled:enabled});
    showToast(enabled ? "Push enabled" : "Push disabled");
  };

  const TABS = [
    { id:"scan",    label:"Scanner",  shortLabel:"Scan" },
    { id:"wallets", label:"Wallets",  shortLabel:"Wallets", badge:wallets.length },
    { id:"history", label:"History",  shortLabel:"History" },
    { id:"alerts",  label:"Alerts",   shortLabel:"Alerts",  badge:unreadCount||undefined },
  ] as const;

  return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column" }}>
      {toast && <Toast {...toast} />}

      {/* ── Nav ── */}
      <nav style={{ height:52, padding:"0 16px", borderBottom:"1px solid var(--b0)", display:"flex", justifyContent:"space-between", alignItems:"center", background:"rgba(9,9,11,.94)", backdropFilter:"blur(16px)", position:"sticky", top:0, zIndex:50 }}>
        {/* Logo */}
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <div style={{ width:24, height:24, background:"var(--indigo)", borderRadius:6, display:"flex", alignItems:"center", justifyContent:"center" }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          </div>
          <span style={{ fontWeight:800, fontSize:14, letterSpacing:"-.3px" }}>WalletGuard</span>
        </div>

        {/* Desktop tabs */}
        <div className="hide-mobile" style={{ display:"flex" }}>
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as typeof activeTab)}
              style={{ height:52, padding:"0 14px", background:"none", border:"none", borderBottom:`2px solid ${activeTab===tab.id?"var(--indigo)":"transparent"}`, color:activeTab===tab.id?"var(--t0)":"var(--t2)", fontFamily:"var(--sans)", fontWeight:600, fontSize:13, cursor:"pointer", transition:"all .15s", display:"flex", alignItems:"center", gap:6 }}>
              {tab.label}
              {"badge" in tab && tab.badge && tab.badge > 0 && (
                <div style={{ minWidth:16, height:16, borderRadius:8, background:tab.id==="alerts"?"var(--rose)":"var(--indigo)", color:"#fff", fontFamily:"var(--mono)", fontSize:9, fontWeight:600, display:"flex", alignItems:"center", justifyContent:"center", padding:"0 4px" }}>
                  {tab.badge}
                </div>
              )}
            </button>
          ))}
        </div>

        <ConnectButton />
      </nav>

      {/* ── Mobile tab bar ── */}
      <div className="show-mobile" style={{ background:"var(--s1)", borderBottom:"1px solid var(--b0)", display:"flex", position:"sticky", top:52, zIndex:40 }}>
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id as typeof activeTab)}
            style={{ flex:1, height:44, background:"none", border:"none", borderBottom:`2px solid ${activeTab===tab.id?"var(--indigo)":"transparent"}`, color:activeTab===tab.id?"var(--t0)":"var(--t2)", fontFamily:"var(--sans)", fontWeight:600, fontSize:11, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:4, transition:"all .15s", position:"relative" }}>
            {tab.shortLabel}
            {"badge" in tab && tab.badge && tab.badge > 0 && (
              <div style={{ width:14, height:14, borderRadius:7, background:tab.id==="alerts"?"var(--rose)":"var(--indigo)", color:"#fff", fontFamily:"var(--mono)", fontSize:8, fontWeight:600, display:"flex", alignItems:"center", justifyContent:"center" }}>
                {tab.badge}
              </div>
            )}
          </button>
        ))}
      </div>

      {/* ── Page content ── */}
      <div style={{ flex:1, maxWidth:1080, margin:"0 auto", padding:"20px 16px", width:"100%" }}>

        {/* ─── SCAN TAB ─── */}
        {activeTab === "scan" && (
          <div style={{ display:"grid", gridTemplateColumns:"minmax(0,280px) 1fr", gap:16, alignItems:"start" }}>

            {/* Sidebar — full width on mobile */}
            <div style={{ display:"flex", flexDirection:"column", gap:10, gridColumn:"1" }}>

              <div className="card fu" style={{ padding:"20px 16px", textAlign:"center" }}>
                <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".1em", textTransform:"uppercase", marginBottom:16 }}>Risk Score</div>
                {result
                  ? <RiskDial score={result.riskScore} label={result.riskLabel} />
                  : <div style={{ padding:"16px 0" }}>
                      <div className="mono" style={{ fontSize:48, fontWeight:600, color:"var(--s3)", letterSpacing:"-2px" }}>—</div>
                      <div className="mono" style={{ fontSize:10, color:"var(--t2)", marginTop:4 }}>not scanned</div>
                    </div>
                }
              </div>

              <div className="card fu1" style={{ padding:"14px" }}>
                <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".08em", textTransform:"uppercase", marginBottom:8 }}>Target Wallet</div>
                <input className="input" value={scanTarget} onChange={e => setScanTarget(e.target.value)}
                  placeholder="0x... or connected wallet"
                  style={{ marginBottom:10, fontSize:11 }} />
                <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                  {result && <><MetaRow label="Positions" value={String(result.positions.length)} /><MetaRow label="Factors" value={String(result.riskFactors.length)} /></>}
                  <div className="divider" style={{ margin:"3px 0" }} />
                  <button onClick={handleScan} disabled={scanLoading} className="btn btn-primary" style={{ width:"100%", padding:"10px" }}>
                    {scanLoading
                      ? <><div style={{ width:13,height:13,border:"2px solid rgba(255,255,255,.3)",borderTopColor:"#fff",borderRadius:"50%",animation:"spin .7s linear infinite" }} />Scanning…</>
                      : result ? "Re-scan" : "Scan Wallet"
                    }
                  </button>
                  {scanError && <p className="mono" style={{ fontSize:11, color:"var(--rose)", lineHeight:1.5 }}>{scanError}</p>}
                </div>
              </div>

              {result?.walletMeta && (
                <div className="card fu2" style={{ padding:"12px 14px" }}>
                  <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".08em", textTransform:"uppercase", marginBottom:8 }}>Wallet Intel</div>
                  <MetaRow label="Age" value={result.walletMeta.walletAgeDays !== null ? `${result.walletMeta.walletAgeDays}d` : "Unknown"} />
                  <MetaRow label="Txs" value={String(result.walletMeta.txCount)} />
                  <MetaRow label="Status" value={result.walletMeta.isCompromised ? "FLAGGED" : "Clean"} highlight={!result.walletMeta.isCompromised} danger={result.walletMeta.isCompromised} />
                  {result.walletMeta.isCompromised && (
                    <div style={{ marginTop:8, background:"var(--rose-dim)", border:"1px solid rgba(244,63,94,.2)", borderRadius:"var(--r-xs)", padding:"8px 10px" }}>
                      <span className="mono" style={{ fontSize:10, color:"var(--rose)", lineHeight:1.5 }}>Move funds immediately — flagged on Chainabuse</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Results — full width on mobile, spans both columns on desktop */}
            <div style={{ display:"flex", flexDirection:"column", gap:12, minWidth:0 }}>
              {!result && !scanLoading && (
                <div className="card fu" style={{ padding:"48px 24px", textAlign:"center" }}>
                  <div style={{ width:44,height:44,background:"var(--s2)",border:"1px solid var(--b1)",borderRadius:"var(--r)",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 16px" }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--t2)" strokeWidth="1.5" strokeLinecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><circle cx="12" cy="13" r="2"/></svg>
                  </div>
                  <div style={{ fontSize:15, fontWeight:700, marginBottom:8 }}>Ready to scan</div>
                  <div style={{ color:"var(--t1)", fontSize:13, lineHeight:1.7, maxWidth:300, margin:"0 auto" }}>
                    Enter a wallet address or use your connected wallet. WalletGuard checks 6 risk signals.
                  </div>
                </div>
              )}

              {scanLoading && (
                <div className="card" style={{ padding:"48px 24px", textAlign:"center" }}>
                  <div style={{ width:36,height:36,border:"2px solid var(--b1)",borderTopColor:"var(--indigo)",borderRadius:"50%",animation:"spin .8s linear infinite",margin:"0 auto 18px" }} />
                  <div style={{ fontSize:14, fontWeight:600, marginBottom:6 }}>Running 6 checks</div>
                  <div className="mono" style={{ fontSize:11, color:"var(--t2)" }}>Wallet · Compromise · Approvals · Activity · LP</div>
                </div>
              )}

              {result && <>
                {/* Stats */}
                <div className="fu" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8 }}>
                  <StatCard label="Score" value={String(result.riskScore)}
                    color={result.riskScore<25?"var(--emerald)":result.riskScore<50?"var(--amber)":result.riskScore<75?"var(--coral)":"var(--rose)"}
                    sub={result.riskLabel} />
                  <StatCard label="Checks" value={String(result.riskFactors.length)} sub="signals" />
                  <StatCard label="Issues" value={String(result.riskFactors.filter(r=>r.severity==="high"||r.severity==="critical").length)} sub="high" color="var(--rose)" />
                </div>

                {/* Insights */}
                <div className="card fu1" style={{ padding:"18px" }}>
                  <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
                    <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".1em", textTransform:"uppercase" }}>AI Insights</div>
                    <span className="badge badge-indigo">Cerebras · Groq</span>
                  </div>
                  <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
                    {result.insights.map((ins,i) => (
                      <div key={i} style={{ display:"flex", gap:10, padding:"9px 11px", background:"var(--s2)", borderRadius:"var(--r-sm)", border:"1px solid var(--b0)" }}>
                        <div className="mono" style={{ fontSize:10, color:"var(--indigo)", marginTop:3, flexShrink:0 }}>→</div>
                        <span style={{ fontSize:12, color:"var(--t1)", lineHeight:1.65 }}>{ins}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Risk Factors */}
                <div className="card fu2" style={{ padding:"18px" }}>
                  <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".1em", textTransform:"uppercase", marginBottom:12 }}>Risk Breakdown</div>
                  <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
                    {result.riskFactors.map(rf => (
                      <div key={rf.id} style={{ display:"flex", alignItems:"flex-start", gap:12, padding:"11px 12px", background:"var(--s2)", borderRadius:"var(--r-sm)", border:"1px solid var(--b0)" }}>
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:4, flexWrap:"wrap" }}>
                            <span style={{ fontWeight:700, fontSize:12 }}>{rf.label}</span>
                            <SeverityBadge severity={rf.severity} />
                          </div>
                          <p style={{ color:"var(--t1)", fontSize:11, lineHeight:1.6 }}>{rf.description}</p>
                        </div>
                        <div style={{ textAlign:"right", flexShrink:0 }}>
                          <div className="mono" style={{ fontSize:20, fontWeight:600, color:rf.score>60?"var(--rose)":rf.score>35?"var(--amber)":"var(--emerald)", lineHeight:1 }}>{rf.score}</div>
                          <div className="mono" style={{ fontSize:9, color:"var(--t2)" }}>/100</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Positions */}
                {result.positions.length > 0 && (
                  <div className="card fu3" style={{ padding:"18px" }}>
                    <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".1em", textTransform:"uppercase", marginBottom:12 }}>LP Positions</div>
                    <div style={{ display:"flex", flexDirection:"column", gap:1, background:"var(--b0)", borderRadius:"var(--r-sm)", overflow:"hidden" }}>
                      {result.positions.map((p,i) => (
                        <div key={p.poolAddress} style={{ display:"flex", alignItems:"center", gap:12, padding:"10px 12px", background:"var(--s2)" }}>
                          <div className="mono" style={{ width:24,height:24,background:"var(--s3)",border:"1px solid var(--b1)",borderRadius:"var(--r-xs)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,color:"var(--t2)",flexShrink:0 }}>
                            {String(i+1).padStart(2,"0")}
                          </div>
                          <div style={{ flex:1, minWidth:0 }}>
                            <div style={{ fontWeight:700, fontSize:12, marginBottom:2, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{p.poolName}</div>
                            <div className="mono" style={{ fontSize:9, color:"var(--t2)" }}>{p.poolAddress.slice(0,6)}…{p.poolAddress.slice(-4)}</div>
                          </div>
                          <div style={{ textAlign:"right", flexShrink:0 }}>
                            <div className="mono" style={{ fontSize:12, fontWeight:500 }}>${p.valueUSD.toFixed(0)}</div>
                            <div className="mono" style={{ fontSize:9, color:p.share>60?"var(--rose)":"var(--t2)" }}>{p.share.toFixed(1)}%</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                {result.suggestedActions.length > 0 && (
                  <div className="card fu4" style={{ padding:"18px" }}>
                    <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".1em", textTransform:"uppercase", marginBottom:12 }}>Suggested Actions</div>
                    <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
                      {result.suggestedActions.map(action => (
                        <div key={action.id} style={{ display:"flex", alignItems:"center", gap:12, padding:"12px 14px", background:"var(--s2)", borderRadius:"var(--r-sm)", border:"1px solid var(--b0)", flexWrap:"wrap" }}>
                          <div style={{ flex:1, minWidth:180 }}>
                            <div style={{ fontWeight:700, fontSize:12, marginBottom:3 }}>{action.label}</div>
                            <div style={{ color:"var(--t1)", fontSize:11, lineHeight:1.55 }}>{action.description}</div>
                          </div>
                          <button onClick={() => { setActiveAction(action); simulate(result.walletAddress, action, result.riskScore); }}
                            className="btn btn-ghost" style={{ padding:"6px 12px", fontSize:11, flexShrink:0 }}>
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

        {/* ─── WALLETS TAB ─── */}
        {activeTab === "wallets" && (
          <div style={{ maxWidth:580 }}>
            <div style={{ marginBottom:16 }}>
              <h2 style={{ fontSize:17, fontWeight:700, letterSpacing:"-.3px", marginBottom:4 }}>Watched Wallets</h2>
              <p style={{ color:"var(--t1)", fontSize:13 }}>Monitor multiple wallets and scan any of them.</p>
            </div>

            <div className="card fu" style={{ padding:"16px", marginBottom:12 }}>
              <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".08em", textTransform:"uppercase", marginBottom:10 }}>Add Wallet</div>
              <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                <input className="input" value={newWalletAddr} onChange={e => setNewWalletAddr(e.target.value)} placeholder="0x wallet address" />
                <div style={{ display:"flex", gap:8 }}>
                  <input className="input" value={newWalletLabel} onChange={e => setNewWalletLabel(e.target.value)} placeholder="Label (optional)" style={{ flex:1 }} />
                  <button onClick={handleAddWallet} className="btn btn-primary" style={{ padding:"9px 16px", fontSize:13, flexShrink:0 }}>Add</button>
                </div>
              </div>
            </div>

            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {wallets.length === 0 && (
                <div className="card" style={{ padding:"36px 20px", textAlign:"center" }}>
                  <div className="mono" style={{ fontSize:13, color:"var(--t2)" }}>No wallets added yet</div>
                </div>
              )}
              {wallets.map(w => (
                <div key={w.address} className="card fu1" style={{ padding:"14px" }}>
                  <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:8, gap:8 }}>
                    <div style={{ flex:1, minWidth:0 }}>
                      {editingLabel === w.address ? (
                        <input className="input" defaultValue={w.label} style={{ fontSize:13, padding:"4px 8px", marginBottom:4 }}
                          onBlur={e => { updateLabel(w.address, e.target.value); setEditingLabel(null); }}
                          onKeyDown={e => { if (e.key==="Enter") { updateLabel(w.address,(e.target as HTMLInputElement).value); setEditingLabel(null); } }}
                          autoFocus />
                      ) : (
                        <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:3, flexWrap:"wrap" }}>
                          <span style={{ fontWeight:700, fontSize:13 }}>{w.label}</span>
                          <button onClick={() => setEditingLabel(w.address)} style={{ background:"none", border:"none", color:"var(--t2)", cursor:"pointer", fontSize:10, fontFamily:"var(--mono)" }}>edit</button>
                        </div>
                      )}
                      <div className="mono" style={{ fontSize:10, color:"var(--t2)", wordBreak:"break-all" }}>{w.address.slice(0,10)}…{w.address.slice(-8)}</div>
                    </div>
                    {w.lastScore !== null && (
                      <div style={{ background:"var(--s2)", border:"1px solid var(--b1)", borderRadius:"var(--r-xs)", padding:"3px 10px", flexShrink:0 }}>
                        <span className="mono" style={{ fontSize:12, color:w.lastScore<35?"var(--emerald)":w.lastScore<65?"var(--amber)":"var(--rose)" }}>{w.lastScore}</span>
                      </div>
                    )}
                  </div>
                  <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:8 }}>
                    <span className="mono" style={{ fontSize:10, color:"var(--t2)" }}>
                      {w.lastScannedAt ? `Scanned ${new Date(w.lastScannedAt).toLocaleDateString()}` : "Never scanned"}
                    </span>
                    <div style={{ display:"flex", gap:6 }}>
                      <button onClick={() => handleSwitchAndScan(w.address)} className="btn btn-primary" style={{ padding:"6px 12px", fontSize:11 }}>Scan</button>
                      <button onClick={() => { removeWallet(w.address); showToast("Removed"); }} className="btn btn-ghost" style={{ padding:"6px 10px", fontSize:11 }}>Remove</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ─── HISTORY TAB ─── */}
        {activeTab === "history" && (
          <div style={{ maxWidth:680 }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16, flexWrap:"wrap", gap:8 }}>
              <div>
                <h2 style={{ fontSize:17, fontWeight:700, letterSpacing:"-.3px", marginBottom:4 }}>Scan History</h2>
                <p style={{ color:"var(--t1)", fontSize:13 }}>Track how your risk score changes over time.</p>
              </div>
              {scanHistory.length > 0 && (
                <button onClick={() => { clearScanHistory(); setScanHistory([]); showToast("History cleared"); }}
                  className="btn btn-ghost" style={{ padding:"7px 12px", fontSize:12 }}>Clear All</button>
              )}
            </div>

            {scanHistory.length === 0 ? (
              <div className="card" style={{ padding:"48px 24px", textAlign:"center" }}>
                <div className="mono" style={{ fontSize:13, color:"var(--t2)" }}>No scan history yet</div>
              </div>
            ) : (
              <>
                {address && getScanHistory(address).length > 1 && (
                  <div className="card fu" style={{ padding:"16px 18px", marginBottom:12 }}>
                    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10 }}>
                      <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".08em", textTransform:"uppercase" }}>Risk Score Trend</div>
                      <span className="mono" style={{ fontSize:11, color:"var(--t2)" }}>{getScanHistory(address).length} scans</span>
                    </div>
                    <HistorySparkline entries={getScanHistory(address)} />
                  </div>
                )}
                <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
                  {scanHistory.slice(0,30).map(entry => (
                    <div key={entry.id} style={{ display:"flex", alignItems:"center", gap:12, padding:"11px 14px", background:"var(--s1)", border:"1px solid var(--b0)", borderRadius:"var(--r)", flexWrap:"wrap" }}>
                      <div style={{ width:38,height:38,borderRadius:"var(--r-sm)",background:"var(--s2)",border:"1px solid var(--b1)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                        <span className="mono" style={{ fontSize:15,fontWeight:600,color:entry.riskScore<35?"var(--emerald)":entry.riskScore<65?"var(--amber)":"var(--rose)" }}>{entry.riskScore}</span>
                      </div>
                      <div style={{ flex:1, minWidth:120 }}>
                        <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:3, flexWrap:"wrap" }}>
                          <span style={{ fontWeight:600, fontSize:12 }}>{entry.riskLabel} Risk</span>
                          {entry.isCompromised && <span className="badge badge-rose">Flagged</span>}
                        </div>
                        <div className="mono" style={{ fontSize:10, color:"var(--t2)" }}>
                          {entry.walletAddress.slice(0,8)}…{entry.walletAddress.slice(-4)} · {entry.factorCount} factors
                        </div>
                      </div>
                      <div className="mono" style={{ fontSize:10, color:"var(--t2)", textAlign:"right", flexShrink:0 }}>
                        {new Date(entry.scannedAt).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* ─── ALERTS TAB ─── */}
        {activeTab === "alerts" && (
          <div style={{ maxWidth:520 }}>
            <div style={{ marginBottom:16 }}>
              <h2 style={{ fontSize:17, fontWeight:700, letterSpacing:"-.3px", marginBottom:4 }}>Risk Alerts</h2>
              <p style={{ color:"var(--t1)", fontSize:13 }}>Get notified when your risk score changes.</p>
            </div>

            <div className="card fu" style={{ padding:"18px", marginBottom:12 }}>
              <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".08em", textTransform:"uppercase", marginBottom:14 }}>Alert Settings</div>
              <div style={{ display:"flex", flexDirection:"column", gap:14 }}>

                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:12 }}>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:600, fontSize:13, marginBottom:2 }}>Enable Alerts</div>
                    <div style={{ color:"var(--t2)", fontSize:12 }}>Auto-scan wallets at set interval</div>
                  </div>
                  <button onClick={() => handleAlertToggle(!alertSettings.enabled)}
                    style={{ width:44,height:24,borderRadius:12,background:alertSettings.enabled?"var(--indigo)":"var(--s3)",border:"1px solid var(--b2)",cursor:"pointer",position:"relative",transition:"background .2s",flexShrink:0 }}>
                    <div style={{ width:18,height:18,borderRadius:9,background:"#fff",position:"absolute",top:2,left:alertSettings.enabled?22:2,transition:"left .2s",boxShadow:"0 1px 4px rgba(0,0,0,.3)" }} />
                  </button>
                </div>

                <div className="divider" />

                <div>
                  <div style={{ fontWeight:600, fontSize:13, marginBottom:8 }}>Check Interval</div>
                  <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                    {[5,15,30,60].map(mins => (
                      <button key={mins} onClick={() => updateSettings({intervalMinutes:mins})}
                        className="btn" style={{ padding:"6px 12px", fontSize:12, flex:"1 1 auto", background:alertSettings.intervalMinutes===mins?"var(--indigo)":"var(--s2)", color:alertSettings.intervalMinutes===mins?"#fff":"var(--t1)", border:`1px solid ${alertSettings.intervalMinutes===mins?"var(--indigo)":"var(--b1)"}` }}>
                        {mins<60?`${mins}m`:"1h"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="divider" />

                <div>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
                    <div style={{ fontWeight:600, fontSize:13 }}>Score Threshold</div>
                    <span className="mono" style={{ fontSize:13, color:"var(--indigo)" }}>±{alertSettings.threshold}</span>
                  </div>
                  <input type="range" min={5} max={30} step={5} value={alertSettings.threshold}
                    onChange={e => updateSettings({threshold:Number(e.target.value)})}
                    style={{ width:"100%", accentColor:"var(--indigo)" }} />
                  <div style={{ display:"flex", justifyContent:"space-between", marginTop:4 }}>
                    <span className="mono" style={{ fontSize:10, color:"var(--t2)" }}>5 (sensitive)</span>
                    <span className="mono" style={{ fontSize:10, color:"var(--t2)" }}>30 (major)</span>
                  </div>
                </div>

                <div className="divider" />

                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:12 }}>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:600, fontSize:13, marginBottom:2 }}>Browser Push</div>
                    <div style={{ color:"var(--t2)", fontSize:12 }}>Alerts when tab is in background</div>
                  </div>
                  <button onClick={() => handlePushToggle(!alertSettings.pushEnabled)}
                    style={{ width:44,height:24,borderRadius:12,background:alertSettings.pushEnabled?"var(--indigo)":"var(--s3)",border:"1px solid var(--b2)",cursor:"pointer",position:"relative",transition:"background .2s",flexShrink:0 }}>
                    <div style={{ width:18,height:18,borderRadius:9,background:"#fff",position:"absolute",top:2,left:alertSettings.pushEnabled?22:2,transition:"left .2s",boxShadow:"0 1px 4px rgba(0,0,0,.3)" }} />
                  </button>
                </div>
              </div>
            </div>

            <div className="card fu1" style={{ padding:"18px" }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
                <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".08em", textTransform:"uppercase" }}>Alert Log</div>
                {unreadCount > 0 && <span className="badge badge-rose">{unreadCount} new</span>}
              </div>
              {alerts.length === 0 ? (
                <div style={{ textAlign:"center", padding:"24px 0", color:"var(--t2)" }}>
                  <div className="mono" style={{ fontSize:12 }}>No alerts yet</div>
                  <div className="mono" style={{ fontSize:11, marginTop:4 }}>Enable alerts and add wallets to start</div>
                </div>
              ) : (
                <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
                  {alerts.map(alert => (
                    <div key={alert.id} style={{ display:"flex", alignItems:"flex-start", gap:10, padding:"11px 12px", background:alert.read?"var(--s2)":"var(--s3)", borderRadius:"var(--r-sm)", border:`1px solid ${alert.read?"var(--b0)":"var(--b1)"}`, flexWrap:"wrap" }}>
                      <div style={{ flex:1, minWidth:160 }}>
                        <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:3, flexWrap:"wrap" }}>
                          <span style={{ fontWeight:600, fontSize:12 }}>{alert.walletLabel}</span>
                          <span className={`badge ${alert.newScore>alert.oldScore?"badge-rose":"badge-emerald"}`}>
                            {alert.newScore>alert.oldScore?`+${alert.newScore-alert.oldScore}`:`${alert.newScore-alert.oldScore}`}
                          </span>
                        </div>
                        <div className="mono" style={{ fontSize:10, color:"var(--t1)" }}>
                          {alert.oldScore} → <span style={{ color:alert.newScore>alert.oldScore?"var(--rose)":"var(--emerald)" }}>{alert.newScore}</span> ({alert.riskLabel})
                        </div>
                        <div className="mono" style={{ fontSize:9, color:"var(--t2)", marginTop:2 }}>{new Date(alert.triggeredAt).toLocaleString()}</div>
                      </div>
                      {!alert.read && (
                        <button onClick={() => dismissAlert(alert.id)} className="btn btn-ghost" style={{ padding:"4px 8px", fontSize:10, flexShrink:0 }}>Dismiss</button>
                      )}
                    </div>
                  ))}
                </div>
              )}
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