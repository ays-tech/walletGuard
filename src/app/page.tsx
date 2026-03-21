"use client";
import { ConnectButton } from "@/components/ui/ConnectButton";
import dynamic from "next/dynamic";

const AutoRedirect = dynamic(() => import("@/components/ui/AutoRedirect"), { ssr: false });

/* ── Inline SVG risk gauge visual ── */
function RiskGaugeDemo() {
  const score = 72;
  const r = 54, cx = 70, cy = 70;
  const arc = Math.PI * r;
  const progress = (score / 100) * arc;
  return (
    <div style={{ position:"relative", display:"inline-block" }}>
      <svg width={140} height={90} viewBox="0 0 140 90">
        <defs>
          <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#F43F5E" />
          </linearGradient>
        </defs>
        {/* Track */}
        <path d={`M ${cx-r} ${cy} A ${r} ${r} 0 0 1 ${cx+r} ${cy}`} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" strokeLinecap="round" />
        {/* Fill */}
        <path d={`M ${cx-r} ${cy} A ${r} ${r} 0 0 1 ${cx+r} ${cy}`} fill="none" stroke="url(#gaugeGrad)" strokeWidth="10" strokeLinecap="round"
          strokeDasharray={`${progress} ${arc}`} style={{ filter:"drop-shadow(0 0 6px rgba(249,115,22,.6))" }} />
        <text x={cx} y={cy-10} textAnchor="middle" fill="#F97316" fontSize="28" fontWeight="700" fontFamily="JetBrains Mono,monospace">{score}</text>
        <text x={cx} y={cy+8} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="10" fontFamily="JetBrains Mono,monospace">HIGH RISK</text>
      </svg>
    </div>
  );
}

/* ── Mini position card ── */
function PositionCard({ pool, pct, value, risk }: { pool:string; pct:string; value:string; risk:"low"|"med"|"high" }) {
  const colors = { low:"var(--emerald)", med:"var(--amber)", high:"var(--rose)" };
  const bgs    = { low:"var(--emerald-dim)", med:"var(--amber-dim)", high:"var(--rose-dim)" };
  const labels = { low:"Low", med:"Medium", high:"High" };
  return (
    <div style={{ display:"flex", alignItems:"center", gap:12, padding:"10px 14px", background:"var(--s2)", border:"1px solid var(--b1)", borderRadius:"var(--r-sm)" }}>
      <div style={{ width:34, height:34, borderRadius:8, background:"var(--s3)", border:"1px solid var(--b1)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
        <div style={{ width:16, height:16, borderRadius:"50%", background:"linear-gradient(135deg,var(--indigo),var(--emerald))" }} />
      </div>
      <div style={{ flex:1 }}>
        <div style={{ fontWeight:600, fontSize:13, marginBottom:2 }}>{pool}</div>
        <div className="mono" style={{ fontSize:11, color:"var(--t1)" }}>{pct} of portfolio · {value}</div>
      </div>
      <span className="badge" style={{ color:colors[risk], background:bgs[risk], borderColor:`${colors[risk]}33` }}>
        {labels[risk]}
      </span>
    </div>
  );
}

/* ── How it works step ── */
function Step({ n, title, desc, color }: { n:string; title:string; desc:string; color:string }) {
  return (
    <div style={{ display:"flex", gap:16, alignItems:"flex-start" }}>
      <div style={{ width:36, height:36, borderRadius:10, background:`${color}18`, border:`1px solid ${color}33`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, marginTop:2 }}>
        <span className="mono" style={{ fontSize:12, fontWeight:600, color }}>{n}</span>
      </div>
      <div>
        <div style={{ fontWeight:700, fontSize:15, marginBottom:4 }}>{title}</div>
        <div style={{ color:"var(--t1)", fontSize:13, lineHeight:1.65 }}>{desc}</div>
      </div>
    </div>
  );
}

export default function Landing() {
  return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column" }}>
      <AutoRedirect />

      {/* ── Nav ── */}
      <nav style={{ height:56, padding:"0 28px", display:"flex", justifyContent:"space-between", alignItems:"center", borderBottom:"1px solid var(--b0)", background:"rgba(9,9,11,.85)", backdropFilter:"blur(16px)", position:"sticky", top:0, zIndex:50 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:28, height:28, background:"var(--indigo)", borderRadius:7, display:"flex", alignItems:"center", justifyContent:"center" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
          </div>
          <span style={{ fontWeight:800, fontSize:15, letterSpacing:"-0.4px" }}>WalletGuard</span>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <span className="badge badge-indigo">Base Network</span>
          <ConnectButton />
        </div>
      </nav>

      {/* ── Hero ── */}
      <section style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"100px 24px 80px", textAlign:"center" }}>

        {/* Trust badge */}
        <div className="fu" style={{ display:"inline-flex", alignItems:"center", gap:8, background:"var(--s2)", border:"1px solid var(--b1)", borderRadius:100, padding:"6px 14px 6px 8px", marginBottom:36 }}>
          <div style={{ display:"flex", gap:3 }}>
            {["var(--emerald)","var(--indigo)","var(--amber)"].map((c,i) => (
              <div key={i} style={{ width:18, height:18, borderRadius:"50%", background:c, border:"2px solid var(--s1)", marginLeft: i > 0 ? -6 : 0 }} />
            ))}
          </div>
          <span className="mono" style={{ fontSize:11, color:"var(--t1)" }}>Trusted by DeFi users on Base</span>
          <div style={{ width:5, height:5, borderRadius:"50%", background:"var(--emerald)", animation:"pulse 2s ease infinite" }} />
        </div>

        {/* Headline */}
        <h1 className="fu1" style={{ fontSize:"clamp(38px,6vw,72px)", fontWeight:800, lineHeight:1.06, letterSpacing:"-2px", maxWidth:720, marginBottom:22 }}>
          Protect your DeFi wealth<br />
          <span style={{ color:"var(--indigo)", position:"relative" }}>
            before risk finds you
            <svg style={{ position:"absolute", bottom:-4, left:0, width:"100%" }} viewBox="0 0 300 8" fill="none" preserveAspectRatio="none">
              <path d="M0 6 Q75 1 150 5 Q225 9 300 4" stroke="var(--indigo)" strokeWidth="2.5" strokeLinecap="round" opacity=".5"/>
            </svg>
          </span>
        </h1>

        <p className="fu2" style={{ fontSize:17, color:"var(--t1)", maxWidth:500, lineHeight:1.75, marginBottom:44, fontWeight:400 }}>
          WalletGuard scans your Aerodrome LP positions, scores your risk with a deterministic engine, and gives you AI-powered actions to fix issues — with simulation before any signature.
        </p>

        {/* CTA */}
        <div className="fu3" style={{ display:"flex", gap:12, marginBottom:96, flexWrap:"wrap", justifyContent:"center" }}>
          <ConnectButton />
          <a href="https://sepolia.basescan.org/address/0x5705Eb65685Cb915D37E438d260B92a2eC7aaA66" target="_blank" rel="noreferrer"
            className="btn btn-secondary" style={{ fontSize:14, textDecoration:"none" }}>
            View Contract
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15,3 21,3 21,9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          </a>
        </div>

        {/* ── Visual demo section ── */}
        <div className="fu4" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:1, maxWidth:860, width:"100%", background:"var(--b0)", borderRadius:"var(--r-xl)", overflow:"hidden", border:"1px solid var(--b1)" }}>

          {/* Left: Risk score demo */}
          <div style={{ background:"var(--s1)", padding:"28px 24px" }}>
            <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".1em", textTransform:"uppercase", marginBottom:20 }}>Live Risk Score</div>
            <div style={{ display:"flex", alignItems:"center", gap:20, marginBottom:20 }}>
              <RiskGaugeDemo />
              <div>
                <div className="mono" style={{ fontSize:11, color:"var(--t2)", marginBottom:6 }}>3 issues found</div>
                <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                  {[
                    { label:"LP Concentration", color:"var(--rose)" },
                    { label:"Volatile Pair Exposure", color:"var(--amber)" },
                    { label:"Undiversified", color:"var(--amber)" },
                  ].map(item => (
                    <div key={item.label} style={{ display:"flex", alignItems:"center", gap:6 }}>
                      <div style={{ width:5, height:5, borderRadius:"50%", background:item.color, flexShrink:0 }} />
                      <span style={{ fontSize:11, color:"var(--t1)" }}>{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div style={{ height:3, background:"var(--s3)", borderRadius:2, overflow:"hidden" }}>
              <div style={{ height:"100%", width:"72%", background:"linear-gradient(90deg, var(--emerald), var(--amber), var(--rose))", borderRadius:2 }} />
            </div>
          </div>

          {/* Right: Positions demo */}
          <div style={{ background:"var(--s1)", padding:"28px 24px" }}>
            <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".1em", textTransform:"uppercase", marginBottom:16 }}>Your Positions</div>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              <PositionCard pool="WETH/USDC" pct="68%" value="$4,200" risk="high" />
              <PositionCard pool="AERO/ETH"  pct="22%" value="$1,350" risk="med" />
              <PositionCard pool="USDC/USDbC" pct="10%" value="$620" risk="low" />
            </div>
          </div>
        </div>

        {/* Simulation preview strip */}
        <div className="fu5" style={{ maxWidth:860, width:"100%", marginTop:1, background:"var(--b0)", borderRadius:"0 0 var(--r-xl) var(--r-xl)", overflow:"hidden" }}>
          <div style={{ background:"var(--s0)", border:"1px solid var(--b0)", borderTop:"none", padding:"16px 24px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <span className="badge badge-indigo">Simulation</span>
              <span style={{ fontSize:13, color:"var(--t1)" }}>Remove WETH/USDC position → Risk drops from <strong style={{color:"var(--rose)"}}>72</strong> to <strong style={{color:"var(--emerald)"}}>28</strong></span>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <span className="mono" style={{ fontSize:11, color:"var(--t2)" }}>~0.0012 ETH gas</span>
              <div className="badge badge-emerald">Tenderly fork</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section style={{ padding:"80px 24px", borderTop:"1px solid var(--b0)" }}>
        <div style={{ maxWidth:860, margin:"0 auto" }}>
          <div style={{ textAlign:"center", marginBottom:56 }}>
            <div className="badge badge-muted" style={{ marginBottom:14 }}>How it works</div>
            <h2 style={{ fontSize:"clamp(24px,4vw,40px)", fontWeight:800, letterSpacing:"-1px" }}>
              From scan to fix in seconds
            </h2>
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:40 }}>
            <div style={{ display:"flex", flexDirection:"column", gap:28 }}>
              <Step n="01" color="var(--indigo)"
                title="Connect your wallet"
                desc="One click with MetaMask or any injected browser wallet. We read your positions — nothing is ever sent without your signature." />
              <Step n="02" color="var(--emerald)"
                title="Scan positions"
                desc="Alchemy fetches all your Aerodrome LP positions instantly. Our deterministic engine scores concentration, volatility, and IL risk." />
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:28 }}>
              <Step n="03" color="var(--amber)"
                title="Get AI insights"
                desc="Cerebras and Groq LLMs explain your risk in plain English — no jargon. You understand exactly what's wrong and why." />
              <Step n="04" color="var(--coral)"
                title="Simulate & execute"
                desc="See the exact outcome on a Tenderly fork before signing. One click executes via ERC-4337 smart account on Base." />
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section style={{ padding:"0 24px 80px", borderBottom:"1px solid var(--b0)" }}>
        <div style={{ maxWidth:860, margin:"0 auto", display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:1, background:"var(--b0)", borderRadius:"var(--r-lg)", overflow:"hidden", border:"1px solid var(--b1)" }}>
          {[
            { val:"3",    unit:"",     label:"Free scans" },
            { val:"0.50", unit:"USDC", label:"Per scan after" },
            { val:"100",  unit:"%",    label:"Refundable" },
            { val:"Base", unit:"",     label:"Network" },
          ].map(s => (
            <div key={s.label} style={{ background:"var(--s1)", padding:"24px 20px", textAlign:"center" }}>
              <div className="mono" style={{ fontSize:28, fontWeight:600, letterSpacing:"-1px", color:"var(--t0)", lineHeight:1 }}>
                {s.val}<span style={{ fontSize:14, color:"var(--t2)", fontWeight:400 }}>{s.unit}</span>
              </div>
              <div className="mono" style={{ fontSize:10, color:"var(--t2)", letterSpacing:".08em", textTransform:"uppercase", marginTop:8 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Footer ── */}
      <footer style={{ padding:"20px 28px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <div style={{ width:20, height:20, background:"var(--indigo)", borderRadius:5, display:"flex", alignItems:"center", justifyContent:"center" }}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          </div>
          <span className="mono" style={{ fontSize:11, color:"var(--t2)" }}>WalletGuard · {new Date().getFullYear()}</span>
        </div>
        <div style={{ display:"flex", gap:20 }}>
          {["Alchemy","Aerodrome","Tenderly","Pimlico"].map(p => (
            <span key={p} className="mono" style={{ fontSize:11, color:"var(--t2)" }}>{p}</span>
          ))}
        </div>
      </footer>
    </div>
  );
}