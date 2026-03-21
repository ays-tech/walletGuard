"use client";
import type { SimulationResult, Action } from "@/types";

interface Props { action:Action; simulation:SimulationResult|null; loading:boolean; onConfirm:()=>void; onClose:()=>void; }

export function SimulationModal({ action, simulation, loading, onConfirm, onClose }: Props) {
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.75)", backdropFilter:"blur(8px)", zIndex:100, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
      <div className="fu" style={{ background:"var(--s1)", border:"1px solid var(--b2)", borderRadius:"var(--r-xl)", padding:28, maxWidth:460, width:"100%", boxShadow:"0 24px 80px rgba(0,0,0,.6)" }}>

        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:20 }}>
          <div>
            <span className="badge badge-indigo" style={{ marginBottom:10, display:"block", width:"fit-content" }}>Simulation Preview</span>
            <h3 style={{ fontSize:17, fontWeight:700, letterSpacing:"-.3px" }}>{action.label}</h3>
          </div>
          <button onClick={onClose} style={{ background:"none", border:"none", color:"var(--t2)", cursor:"pointer", fontSize:20, lineHeight:1, padding:4 }}>✕</button>
        </div>

        <p style={{ color:"var(--t1)", fontSize:13, lineHeight:1.65, marginBottom:22 }}>{action.description}</p>

        {loading ? (
          <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:14, padding:"36px 0" }}>
            <div style={{ width:28, height:28, border:"2px solid var(--b2)", borderTopColor:"var(--indigo)", borderRadius:"50%", animation:"spin .8s linear infinite" }} />
            <span className="mono" style={{ fontSize:12, color:"var(--t2)" }}>Forking Base Sepolia · running simulation…</span>
          </div>
        ) : simulation && (
          <>
            {/* Before → After */}
            <div style={{ background:"var(--s2)", border:"1px solid var(--b1)", borderRadius:"var(--r)", padding:16, marginBottom:14 }}>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 32px 1fr", alignItems:"center", gap:8 }}>
                <BeforeAfter title="Before" score={simulation.before.riskScore} lp={simulation.before.lpExposure} val={simulation.before.totalValueUSD} />
                <div className="mono" style={{ textAlign:"center", color:"var(--t2)", fontSize:16 }}>→</div>
                <BeforeAfter title="After" score={simulation.after.riskScore} lp={simulation.after.lpExposure} val={simulation.after.totalValueUSD} accent />
              </div>
            </div>

            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
              <span className="mono" style={{ fontSize:11, color:"var(--t2)" }}>Gas: {simulation.gasEstimate}</span>
              <span className={`badge ${simulation.engine==="tenderly"?"badge-emerald":"badge-amber"}`}>
                {simulation.engine==="tenderly" ? "Tenderly Fork" : "Estimated"}
              </span>
            </div>

            {simulation.warnings.map((w,i) => (
              <div key={i} style={{ background:"var(--amber-dim)", border:"1px solid rgba(245,158,11,.15)", borderRadius:"var(--r-sm)", padding:"9px 12px", fontSize:12, color:"var(--amber)", marginBottom:10, fontFamily:"var(--mono)" }}>{w}</div>
            ))}
          </>
        )}

        <div style={{ display:"flex", gap:10, marginTop:6 }}>
          <button onClick={onClose} className="btn btn-ghost" style={{ flex:1 }}>Cancel</button>
          <button onClick={onConfirm} disabled={!simulation} className="btn btn-primary" style={{ flex:2 }}>Confirm & Execute</button>
        </div>
      </div>
    </div>
  );
}

function BeforeAfter({ title, score, lp, val, accent }: { title:string; score:number; lp:number; val:number; accent?:boolean }) {
  const c = accent ? "var(--indigo)" : "var(--t2)";
  return (
    <div>
      <div className="mono" style={{ fontSize:10, color: accent ? "var(--indigo)" : "var(--t2)", letterSpacing:".08em", marginBottom:10 }}>{title.toUpperCase()}</div>
      {[["Risk Score", score], ["LP Exposure", `${lp}%`], ["Value", `$${Number(val).toFixed(0)}`]].map(([k,v]) => (
        <div key={String(k)} style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
          <span className="mono" style={{ fontSize:11, color:"var(--t2)" }}>{k}</span>
          <span className="mono" style={{ fontSize:11, fontWeight:500, color: accent ? c : "var(--t0)" }}>{String(v)}</span>
        </div>
      ))}
    </div>
  );
}