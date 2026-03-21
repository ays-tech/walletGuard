"use client";
import type { SimulationResult, Action } from "@/types";

interface Props {
  action: Action;
  simulation: SimulationResult | null;
  loading: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function SimulationModal({ action, simulation, loading, onConfirm, onClose }: Props) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", backdropFilter: "blur(6px)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div className="fade-up" style={{ background: "var(--surface)", border: "1px solid var(--border-2)", borderRadius: "var(--radius-lg)", padding: 28, maxWidth: 460, width: "100%" }}>

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
          <div>
            <div className="tag tag-blue" style={{ marginBottom: 8 }}>Simulation Preview</div>
            <div style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-0.3px" }}>{action.label}</div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-3)", cursor: "pointer", fontSize: 20, lineHeight: 1, padding: 4 }}>✕</button>
        </div>

        <p style={{ color: "var(--text-2)", fontSize: 13, lineHeight: 1.65, marginBottom: 20 }}>{action.description}</p>

        {loading ? (
          <div style={{ padding: "36px 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <div style={{ width: 28, height: 28, border: "2px solid var(--border-2)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-3)" }}>Forking chain · simulating outcome…</span>
          </div>
        ) : simulation && (
          <>
            {/* Before / After */}
            <div style={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 16, marginBottom: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 24px 1fr", gap: 8, alignItems: "center" }}>
                <div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-3)", letterSpacing: "0.08em", marginBottom: 10 }}>BEFORE</div>
                  <StatRow label="Risk" value={`${simulation.before.riskScore}`} />
                  <StatRow label="LP%" value={`${simulation.before.lpExposure}%`} />
                  <StatRow label="Value" value={`$${simulation.before.totalValueUSD.toFixed(0)}`} />
                </div>
                <div style={{ color: "var(--text-3)", fontSize: 14, textAlign: "center" }}>→</div>
                <div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--accent)", letterSpacing: "0.08em", marginBottom: 10 }}>AFTER</div>
                  <StatRow label="Risk" value={`${simulation.after.riskScore}`} accent />
                  <StatRow label="LP%" value={`${simulation.after.lpExposure}%`} accent />
                  <StatRow label="Value" value={`$${simulation.after.totalValueUSD.toFixed(0)}`} />
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-3)" }}>Est. gas: {simulation.gasEstimate}</span>
              <span className={`tag ${simulation.engine === "tenderly" ? "tag-green" : "tag-yellow"}`}>
                {simulation.engine === "tenderly" ? "Tenderly fork" : "Estimated"}
              </span>
            </div>

            {simulation.warnings.map((w, i) => (
              <div key={i} style={{ background: "var(--yellow-dim)", border: "1px solid rgba(245,166,35,0.15)", borderRadius: "var(--radius-sm)", padding: "9px 12px", fontSize: 12, color: "var(--yellow)", marginBottom: 10, fontFamily: "var(--font-mono)" }}>
                {w}
              </div>
            ))}
          </>
        )}

        <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
          <button onClick={onClose} className="btn btn-ghost" style={{ flex: 1 }}>Cancel</button>
          <button onClick={onConfirm} disabled={!simulation} className="btn btn-primary" style={{ flex: 2 }}>
            Confirm & Execute
          </button>
        </div>
      </div>
    </div>
  );
}

function StatRow({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-3)" }}>{label}</span>
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 500, color: accent ? "var(--accent)" : "var(--text)" }}>{value}</span>
    </div>
  );
}