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
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div className="animate-fade-up" style={{ background: "var(--surface)", border: "1px solid var(--border-bright)", borderRadius: "var(--radius-lg)", padding: 32, maxWidth: 480, width: "100%" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
          <div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>SIMULATION PREVIEW</div>
            <h2 style={{ fontSize: 20, fontWeight: 700 }}>{action.label}</h2>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: 22, lineHeight: 1 }}>×</button>
        </div>

        <p style={{ color: "var(--text-muted)", fontSize: 14, marginBottom: 24, lineHeight: 1.6 }}>{action.description}</p>

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text-muted)", fontFamily: "var(--font-mono)", fontSize: 13 }}>
            <div style={{ width: 32, height: 32, border: "2px solid var(--border)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 16px" }} />
            Forking chain & simulating…
          </div>
        ) : simulation && (
          <>
            <div style={{ background: "var(--surface-2)", borderRadius: "var(--radius)", padding: 20, marginBottom: 20 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: 16, alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--text-muted)", marginBottom: 8 }}>BEFORE</div>
                  <StatRow label="Risk Score" value={`${simulation.before.riskScore}`} />
                  <StatRow label="LP Exposure" value={`${simulation.before.lpExposure}%`} />
                  <StatRow label="Value" value={`$${simulation.before.totalValueUSD.toFixed(0)}`} />
                </div>
                <div style={{ color: "var(--accent)", fontSize: 24, fontWeight: 800 }}>→</div>
                <div>
                  <div style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--accent)", marginBottom: 8 }}>AFTER</div>
                  <StatRow label="Risk Score" value={`${simulation.after.riskScore}`} highlight />
                  <StatRow label="LP Exposure" value={`${simulation.after.lpExposure}%`} highlight />
                  <StatRow label="Value" value={`$${simulation.after.totalValueUSD.toFixed(0)}`} />
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-muted)" }}>
              <span>Est. gas: {simulation.gasEstimate}</span>
              <span style={{ color: simulation.engine === "tenderly" ? "var(--accent)" : "var(--yellow)" }}>
                {simulation.engine === "tenderly" ? "✓ Tenderly fork" : "~ Estimated"}
              </span>
            </div>

            {simulation.warnings.map((w, i) => (
              <div key={i} style={{ background: "var(--yellow-dim)", border: "1px solid rgba(255,209,102,0.2)", borderRadius: 8, padding: "10px 14px", fontSize: 12, color: "var(--yellow)", marginBottom: 12 }}>
                ⚠ {w}
              </div>
            ))}
          </>
        )}

        <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
          <button onClick={onClose} style={{ flex: 1, background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: "12px", fontSize: 14, fontWeight: 600, cursor: "pointer", color: "var(--text)", fontFamily: "var(--font-display)" }}>
            Cancel
          </button>
          <button onClick={onConfirm} disabled={!simulation} style={{ flex: 2, background: "var(--accent)", border: "none", borderRadius: "var(--radius-sm)", padding: "12px", fontSize: 14, fontWeight: 700, cursor: simulation ? "pointer" : "not-allowed", color: "#000", fontFamily: "var(--font-display)", opacity: simulation ? 1 : 0.5, transition: "opacity 0.2s" }}>
            Confirm & Execute →
          </button>
        </div>
      </div>
    </div>
  );
}

function StatRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 13 }}>
      <span style={{ color: "var(--text-muted)" }}>{label}</span>
      <span style={{ fontFamily: "var(--font-mono)", fontWeight: 500, color: highlight ? "var(--accent)" : "var(--text)" }}>{value}</span>
    </div>
  );
}
