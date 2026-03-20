"use client";
import { useAccount, useConnect, useDisconnect } from "wagmi";

export default function ConnectButtonInner() {
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();

  if (isConnected && address) {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 8, padding: "7px 14px", color: "var(--text-muted)" }}>
          {address.slice(0, 6)}…{address.slice(-4)}
        </div>
        <button onClick={() => disconnect()} style={{ background: "var(--red-dim)", border: "1px solid rgba(255,77,109,0.3)", borderRadius: 8, padding: "7px 14px", color: "var(--red)", fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
          Disconnect
        </button>
      </div>
    );
  }

  const injectedConnector = connectors.find(c => c.id === "injected") ?? connectors[0];

  return (
    <button
      onClick={() => injectedConnector && connect({ connector: injectedConnector })}
      disabled={isPending}
      style={{ background: "var(--accent)", border: "none", borderRadius: 10, padding: "9px 22px", color: "#000", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14, cursor: isPending ? "not-allowed" : "pointer", opacity: isPending ? 0.7 : 1, transition: "all 0.2s", boxShadow: "var(--accent-glow)" }}
      onMouseEnter={e => !isPending && (e.currentTarget.style.transform = "scale(1.03)")}
      onMouseLeave={e => (e.currentTarget.style.transform = "scale(1)")}
    >
      {isPending ? "Connecting…" : "Connect Wallet"}
    </button>
  );
}