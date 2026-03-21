"use client";
import { useAccount, useConnect, useDisconnect, useChainId, useSwitchChain } from "wagmi";
import { baseSepolia, base } from "wagmi/chains";

export default function ConnectButtonInner() {
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  const isWrongNetwork = isConnected && chainId !== baseSepolia.id && chainId !== base.id;

  if (isConnected && address) {
    return (
      <div style={{ display:"flex", alignItems:"center", gap:8 }}>
        {isWrongNetwork && (
          <button onClick={() => switchChain({ chainId: baseSepolia.id })}
            className="btn" style={{ background:"var(--rose-dim)", color:"var(--rose)", border:"1px solid rgba(244,63,94,.25)", padding:"7px 12px", fontSize:12, borderRadius:"var(--r-xs)" }}>
            Switch to Base
          </button>
        )}
        <div style={{ display:"flex", alignItems:"center", gap:8, background:"var(--s2)", border:"1px solid var(--b1)", borderRadius:"var(--r-sm)", padding:"7px 12px" }}>
          <div style={{ width:6, height:6, borderRadius:"50%", background: isWrongNetwork ? "var(--rose)" : "var(--emerald)", flexShrink:0, animation: isWrongNetwork ? "none" : "pulse 2.5s ease infinite" }} />
          <span className="mono" style={{ fontSize:12, color:"var(--t1)", letterSpacing:".02em" }}>
            {address.slice(0,6)}…{address.slice(-4)}
          </span>
        </div>
        <button onClick={() => disconnect()} className="btn btn-ghost" style={{ padding:"7px 12px", fontSize:12 }}>Disconnect</button>
      </div>
    );
  }

  const injected = connectors.find(c => c.id === "injected") ?? connectors[0];
  return (
    <button onClick={() => injected && connect({ connector: injected })} disabled={isPending} className="btn btn-primary" style={{ padding:"8px 18px", fontSize:13 }}>
      {isPending
        ? <><div style={{ width:13, height:13, border:"2px solid rgba(255,255,255,.3)", borderTopColor:"#fff", borderRadius:"50%", animation:"spin .7s linear infinite" }} />Connecting</>
        : "Connect Wallet"}
    </button>
  );
}