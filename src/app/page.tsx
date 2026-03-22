"use client";
import { ConnectButton } from "@/components/ui/ConnectButton";
import dynamic from "next/dynamic";

const AutoRedirect = dynamic(() => import("@/components/ui/AutoRedirect"), { ssr: false });

function RiskGaugeDemo() {
  const score = 72;
  const r = 54, cx = 70, cy = 70;
  const arc = Math.PI * r;
  const progress = (score / 100) * arc;
  return (
    <svg width={140} height={90} viewBox="0 0 140 90" style={{ display:"block", margin:"0 auto" }}>
      <defs>
        <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#F43F5E" />
        </linearGradient>
      </defs>
      <path d={`M ${cx-r} ${cy} A ${r} ${r} 0 0 1 ${cx+r} ${cy}`} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" strokeLinecap="round" />
      <path d={`M ${cx-r} ${cy} A ${r} ${r} 0 0 1 ${cx+r} ${cy}`} fill="none" stroke="url(#gaugeGrad)" strokeWidth="10" strokeLinecap="round"
        strokeDasharray={`${progress} ${arc}`} style={{ filter:"drop-shadow(0 0 6px rgba(249,115,22,.6))" }} />
      <text x={cx} y={cy-10} textAnchor="middle" fill="#F97316" fontSize="28" fontWeight="700" fontFamily="JetBrains Mono,monospace">{score}</text>
      <text x={cx} y={cy+8} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="10" fontFamily="JetBrains Mono,monospace">HIGH RISK</text>
    </svg>
  );
}

function PositionCard({ pool, pct, value, risk }: { pool:string; pct:string; value:string; risk:"low"|"med"|"high" }) {
  const colors = { low:"var(--emerald)", med:"var(--amber)", high:"var(--rose)" };
  const bgs    = { low:"var(--emerald-dim)", med:"var(--amber-dim)", high:"var(--rose-dim)" };
  const labels = { low:"Low", med:"Medium", high:"High" };
  return (
    <div style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 12px", background:"var(--s2)", border:"1px solid var(--b1)", borderRadius:"var(--r-sm)" }}>
      <div style={{ width:30, height:30, borderRadius:7, background:"var(--s3)", border:"1px solid var(--b1)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
        <div style={{ width:14, height:14, borderRadius:"50%", background:"linear-gradient(135deg,var(--indigo),var(--emerald))" }} />
      </div>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontWeight:600, fontSize:12, marginBottom:1, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{pool}</div>
        <div className="mono" style={{ fontSize:10, color:"var(--t1)" }}>{pct} · {value}</div>
      </div>
      <span className="badge" style={{ color:colors[risk], background:bgs[risk], borderColor:`${colors[risk]}33`, flexShrink:0 }}>{labels[risk]}</span>
    </div>
  );
}

function CheckRow({ label, ok }: { label:string; ok:boolean }) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 0", borderBottom:"1px solid var(--b0)" }}>
      <div style={{ width:18, height:18, borderRadius:"50%", background: ok ? "var(--emerald-dim)" : "var(--rose-dim)", border:`1px solid ${ok?"rgba(16,185,129,.3)":"rgba(244,63,94,.3)"}`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
        {ok
          ? <svg width="9" height="9" viewBox="0 0 12 12"><polyline points="2,6 5,9 10,3" fill="none" stroke="var(--emerald)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
          : <svg width="9" height="9" viewBox="0 0 12 12"><line x1="3" y1="3" x2="9" y2="9" stroke="var(--rose)" strokeWidth="1.8" strokeLinecap="round"/><line x1="9" y1="3" x2="3" y2="9" stroke="var(--rose)" strokeWidth="1.8" strokeLinecap="round"/></svg>
        }
      </div>
      <span style={{ fontSize:12, color: ok ? "var(--t1)" : "var(--rose)" }}>{label}</span>
    </div>
  );
}

export default function Landing() {
  return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column" }}>
      <AutoRedirect />

      {/* ── Nav ── */}
      <nav style={{ height:56, padding:"0 16px", display:"flex", justifyContent:"space-between", alignItems:"center", borderBottom:"1px solid var(--b0)", background:"rgba(9,9,11,.9)", backdropFilter:"blur(16px)", position:"sticky", top:0, zIndex:50 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <div style={{ width:28, height:28, background:"var(--indigo)", borderRadius:7, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          </div>
          <span style={{ fontWeight:800, fontSize:15, letterSpacing:"-.4px" }}>WalletGuard</span>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <span className="badge badge-indigo hide-mobile">Base Network</span>
          <ConnectButton />
        </div>
      </nav>

      {/* ── Hero ── */}
      <section style={{ padding:"64px 16px 48px", textAlign:"center" }}>
        <div className="fu" style={{ display:"inline-flex", alignItems:"center", gap:8, background:"var(--s2)", border:"1px solid var(--b1)", borderRadius:100, padding:"6px 14px 6px 8px", marginBottom:28 }}>
          <div style={{ display:"flex", gap:2 }}>
            {["var(--emerald)","var(--indigo)","var(--amber)"].map((c,i) => (
              <div key={i} style={{ width:16, height:16, borderRadius:"50%", background:c, border:"2px solid var(--s1)", marginLeft:i>0?-5:0 }} />
            ))}
          </div>
          <span className="mono" style={{ fontSize:11, color:"var(--t1)" }}>Trusted by DeFi users on Base</span>
          <div style={{ width:5, height:5, borderRadius:"50%", background:"var(--emerald)", animation:"pulse 2s ease infinite" }} />
        </div>

        <h1 className="fu1" style={{ fontSize:"clamp(32px,8vw,68px)", fontWeight:800, lineHeight:1.08, letterSpacing:"-1.5px", maxWidth:680, margin:"0 auto 18px", padding:"0 8px" }}>
          Protect your DeFi<br />
          <span style={{ color:"var(--indigo)" }}>before risk finds you</span>
        </h1>

        <p className="fu2" style={{ fontSize:"clamp(14px,4vw,17px)", color:"var(--t1)", maxWidth:440, lineHeight:1.75, margin:"0 auto 36px", padding:"0 16px" }}>
          WalletGuard scans your wallet, scores risk across 6 signals, and gives AI-powered actions to fix issues — with full simulation before any signature.
        </p>

        <div className="fu3" style={{ display:"flex", gap:10, justifyContent:"center", flexWrap:"wrap", padding:"0 16px", marginBottom:64 }}>
          <ConnectButton />
          <a href="https://sepolia.basescan.org/address/0x5705Eb65685Cb915D37E438d260B92a2eC7aaA66"
            target="_blank" rel="noreferrer" className="btn btn-secondary" style={{ textDecoration:"none", fontSize:14 }}>
            View Contract
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15,3 21,3 21,9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          </a>
        </div>

        {/* ── Visual Demo ── */}
        <div className="fu4" style={{ maxWidth:860, margin:"0 auto", padding:"0 16px" }}>

          {/* Top: Score + Positions side by side (stacks on mobile) */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(260px, 1fr))", gap:1, background:"var(--b0)", borderRadius:"var(--r-xl) var(--r-xl) 0 0", overflow:"hidden", border:"1px solid var(--b1)", borderBottom:"none" }}>

            {/* Score demo */}
            <div style={{ background:"var(--s1)", padding:"24px 20px" }}>
              <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".1em", textTransform:"uppercase", marginBottom:16 }}>Live Risk Score</div>
              <div style={{ display:"flex", alignItems:"center", gap:16, flexWrap:"wrap" }}>
                <RiskGaugeDemo />
                <div style={{ flex:1, minWidth:120 }}>
                  <div className="mono" style={{ fontSize:11, color:"var(--t2)", marginBottom:8 }}>3 issues found</div>
                  {[
                    { label:"LP Concentration", color:"var(--rose)" },
                    { label:"Volatile Exposure", color:"var(--amber)" },
                    { label:"Undiversified", color:"var(--amber)" },
                  ].map(item => (
                    <div key={item.label} style={{ display:"flex", alignItems:"center", gap:6, marginBottom:5 }}>
                      <div style={{ width:5, height:5, borderRadius:"50%", background:item.color, flexShrink:0 }} />
                      <span style={{ fontSize:11, color:"var(--t1)" }}>{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ height:3, background:"var(--s3)", borderRadius:2, overflow:"hidden", marginTop:16 }}>
                <div style={{ height:"100%", width:"72%", background:"linear-gradient(90deg,var(--emerald),var(--amber),var(--rose))", borderRadius:2 }} />
              </div>
            </div>

            {/* Positions demo */}
            <div style={{ background:"var(--s1)", padding:"24px 20px" }}>
              <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".1em", textTransform:"uppercase", marginBottom:14 }}>LP Positions</div>
              <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
                <PositionCard pool="WETH/USDC" pct="68%" value="$4,200" risk="high" />
                <PositionCard pool="AERO/ETH"  pct="22%" value="$1,350" risk="med" />
                <PositionCard pool="USDC/USDbC" pct="10%" value="$620"  risk="low" />
              </div>
            </div>
          </div>

          {/* Bottom: Simulation strip */}
          <div style={{ background:"var(--s0)", border:"1px solid var(--b1)", borderTop:"none", borderRadius:"0 0 var(--r-xl) var(--r-xl)", padding:"14px 20px" }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:12, flexWrap:"wrap" }}>
              <div style={{ display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>
                <span className="badge badge-indigo">Simulation</span>
                <span style={{ fontSize:12, color:"var(--t1)" }}>
                  Remove WETH/USDC → Risk <strong style={{color:"var(--rose)"}}>72</strong> → <strong style={{color:"var(--emerald)"}}>28</strong>
                </span>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <span className="mono" style={{ fontSize:10, color:"var(--t2)" }}>~$0.01 gas</span>
                <div className="badge badge-emerald">Tenderly fork</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── What we check ── */}
      <section style={{ padding:"64px 16px", borderTop:"1px solid var(--b0)" }}>
        <div style={{ maxWidth:860, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:40 }}>
            <div className="badge badge-muted" style={{ marginBottom:12 }}>6 Risk Signals</div>
            <h2 style={{ fontSize:"clamp(22px,5vw,36px)", fontWeight:800, letterSpacing:"-1px" }}>
              What WalletGuard checks
            </h2>
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(240px, 1fr))", gap:10 }}>
            {[
              { title:"Wallet Age & History",    desc:"First transaction date, total tx count, activity patterns",        color:"var(--indigo)" },
              { title:"Compromise Status",        desc:"Cross-referenced against Chainabuse reported addresses",           color:"var(--rose)" },
              { title:"ETH Gas Balance",          desc:"Flags if balance is too low to exit LP positions in emergencies",  color:"var(--amber)" },
              { title:"Open Token Approvals",     desc:"Counts unlimited approvals that could drain your wallet",          color:"var(--coral)" },
              { title:"Suspicious Activity",      desc:"Large outflows and unusual contract interaction patterns",         color:"var(--amber)" },
              { title:"LP Position Risk",         desc:"Concentration, IL exposure, and volatile pair analysis",           color:"var(--emerald)" },
            ].map((item, i) => (
              <div key={i} style={{ background:"var(--s1)", border:"1px solid var(--b0)", borderRadius:"var(--r-lg)", padding:"18px 16px", transition:"border-color .2s" }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = "var(--b1)")}
                onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--b0)")}>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
                  <div style={{ width:6, height:6, borderRadius:"50%", background:item.color, flexShrink:0 }} />
                  <span style={{ fontWeight:700, fontSize:13 }}>{item.title}</span>
                </div>
                <p style={{ color:"var(--t1)", fontSize:12, lineHeight:1.65 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section style={{ padding:"64px 16px", borderTop:"1px solid var(--b0)", background:"var(--s0)" }}>
        <div style={{ maxWidth:700, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:48 }}>
            <div className="badge badge-muted" style={{ marginBottom:12 }}>Simple Process</div>
            <h2 style={{ fontSize:"clamp(22px,5vw,36px)", fontWeight:800, letterSpacing:"-1px" }}>
              Scan to fix in 30 seconds
            </h2>
          </div>

          <div style={{ display:"flex", flexDirection:"column", gap:0 }}>
            {[
              { n:"01", color:"var(--indigo)",  title:"Connect wallet", desc:"One click with MetaMask or any browser wallet. We read-only — nothing sent without your signature." },
              { n:"02", color:"var(--emerald)", title:"Scan wallet",    desc:"6 risk checks run in parallel. Wallet age, compromise status, approvals, activity, balances, LP positions." },
              { n:"03", color:"var(--amber)",   title:"AI insights",    desc:"Cerebras and Groq LLMs explain your exact risk in plain English with specific actions to take." },
              { n:"04", color:"var(--coral)",   title:"Fix & simulate", desc:"Preview the outcome on a Tenderly fork before signing. Execute safely via ERC-4337 smart account." },
            ].map((step, i) => (
              <div key={i} style={{ display:"flex", gap:16, padding:"24px 0", borderBottom: i < 3 ? "1px solid var(--b0)" : "none" }}>
                <div style={{ width:36, height:36, borderRadius:10, background:`${step.color}18`, border:`1px solid ${step.color}33`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                  <span className="mono" style={{ fontSize:11, fontWeight:600, color:step.color }}>{step.n}</span>
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700, fontSize:15, marginBottom:5 }}>{step.title}</div>
                  <div style={{ color:"var(--t1)", fontSize:13, lineHeight:1.65 }}>{step.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Wallet check preview ── */}
      <section style={{ padding:"64px 16px", borderTop:"1px solid var(--b0)" }}>
        <div style={{ maxWidth:500, margin:"0 auto", textAlign:"center" }}>
          <div className="badge badge-muted" style={{ marginBottom:12 }}>Sample Analysis</div>
          <h2 style={{ fontSize:"clamp(20px,5vw,32px)", fontWeight:800, letterSpacing:"-0.8px", marginBottom:32 }}>
            What your report looks like
          </h2>
          <div style={{ background:"var(--s1)", border:"1px solid var(--b1)", borderRadius:"var(--r-xl)", padding:"20px", textAlign:"left" }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
              <div>
                <div style={{ fontWeight:700, fontSize:15, marginBottom:4 }}>Wallet Analysis</div>
                <div className="mono" style={{ fontSize:11, color:"var(--t2)" }}>0xDbAC…aB5e · Base Sepolia</div>
              </div>
              <div style={{ textAlign:"right" }}>
                <div className="mono" style={{ fontSize:32, fontWeight:700, color:"var(--amber)", lineHeight:1 }}>42</div>
                <div className="mono" style={{ fontSize:10, color:"var(--t2)", marginTop:2 }}>Medium Risk</div>
              </div>
            </div>
            <div style={{ height:3, background:"var(--s3)", borderRadius:2, overflow:"hidden", marginBottom:18 }}>
              <div style={{ height:"100%", width:"42%", background:"linear-gradient(90deg,var(--emerald),var(--amber))", borderRadius:2 }} />
            </div>
            <CheckRow label="Wallet age: 142 days — established" ok={true} />
            <CheckRow label="Not flagged on Chainabuse" ok={true} />
            <CheckRow label="ETH balance sufficient for gas" ok={true} />
            <CheckRow label="6 unlimited approvals detected" ok={false} />
            <CheckRow label="High LP concentration (68% in one pool)" ok={false} />
            <div style={{ borderBottom:"none", paddingBottom:0 }}>
              <CheckRow label="No suspicious outflows detected" ok={true} />
            </div>
            <div style={{ marginTop:16, padding:"12px 14px", background:"var(--indigo-dim)", border:"1px solid rgba(91,110,245,.2)", borderRadius:"var(--r-sm)" }}>
              <div className="mono" style={{ fontSize:11, color:"var(--indigo)", lineHeight:1.65 }}>
                → Revoke unused approvals at revoke.cash to reduce wallet exposure risk
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section style={{ padding:"0 16px 64px" }}>
        <div style={{ maxWidth:860, margin:"0 auto" }}>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(2, 1fr)", gap:1, background:"var(--b0)", borderRadius:"var(--r-lg)", overflow:"hidden", border:"1px solid var(--b1)" }}>
            {[
              { val:"6",     unit:"",     label:"Risk Signals" },
              { val:"Free",  unit:"",     label:"To Use" },
              { val:"Base",  unit:"",     label:"Network" },
              { val:"AI",    unit:"",     label:"Insights" },
            ].map(s => (
              <div key={s.label} style={{ background:"var(--s1)", padding:"22px 16px", textAlign:"center" }}>
                <div className="mono" style={{ fontSize:"clamp(22px,5vw,28px)", fontWeight:600, letterSpacing:"-1px", lineHeight:1 }}>
                  {s.val}<span style={{ fontSize:14, color:"var(--t2)", fontWeight:400 }}>{s.unit}</span>
                </div>
                <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".08em", textTransform:"uppercase", marginTop:8 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section style={{ padding:"64px 16px", borderTop:"1px solid var(--b0)", textAlign:"center", background:"var(--s0)" }}>
        <h2 style={{ fontSize:"clamp(24px,6vw,44px)", fontWeight:800, letterSpacing:"-1.2px", marginBottom:16 }}>
          Ready to check your wallet?
        </h2>
        <p style={{ color:"var(--t1)", fontSize:"clamp(13px,3vw,16px)", marginBottom:32, lineHeight:1.7 }}>
          Free, instant, no sign-up needed.
        </p>
        <ConnectButton />
      </section>

      {/* ── Footer ── */}
      <footer style={{ padding:"20px 16px", borderTop:"1px solid var(--b0)", display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:10 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <div style={{ width:20, height:20, background:"var(--indigo)", borderRadius:5, display:"flex", alignItems:"center", justifyContent:"center" }}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          </div>
          <span className="mono" style={{ fontSize:11, color:"var(--t2)" }}>WalletGuard · {new Date().getFullYear()}</span>
        </div>
        <div style={{ display:"flex", gap:16, flexWrap:"wrap" }}>
          {["Alchemy","Aerodrome","Tenderly","Pimlico"].map(p => (
            <span key={p} className="mono" style={{ fontSize:11, color:"var(--t2)" }}>{p}</span>
          ))}
        </div>
      </footer>
    </div>
  );
}