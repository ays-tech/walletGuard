"use client";
import { useEffect, useState } from "react";
import { ConnectButton } from "@/components/ui/ConnectButton";
import dynamic from "next/dynamic";

// This inner component uses wagmi hooks — only rendered client-side
const AutoRedirect = dynamic(() => import("@/components/ui/AutoRedirect"), { ssr: false });

export default function Landing() {
  return (
    <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <AutoRedirect />

      <nav style={{ padding: "24px 32px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2.5">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
          </div>
          <span style={{ fontWeight: 800, fontSize: 18, letterSpacing: "-0.5px" }}>WalletGuard</span>
        </div>
        <ConnectButton />
      </nav>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "80px 24px", textAlign: "center", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: "20%", left: "50%", transform: "translateX(-50%)", width: 600, height: 600, borderRadius: "50%", background: "radial-gradient(circle, rgba(0,255,135,0.06) 0%, transparent 70%)", pointerEvents: "none" }} />

        <div className="animate-fade-up" style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "var(--accent-dim)", border: "1px solid rgba(0,255,135,0.25)", borderRadius: 100, padding: "6px 16px", marginBottom: 32, fontSize: 13, color: "var(--accent)", fontFamily: "var(--font-mono)" }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--accent)", display: "inline-block", animation: "pulse-glow 2s ease infinite" }} />
          Live on Base Sepolia · Mainnet Ready
        </div>

        <h1 className="animate-fade-up-1" style={{ fontSize: "clamp(42px, 8vw, 80px)", fontWeight: 800, lineHeight: 1.05, letterSpacing: "-2px", maxWidth: 720, marginBottom: 24 }}>
          Guard your DeFi<br />
          <span style={{ color: "var(--accent)" }}>before it burns</span>
        </h1>

        <p className="animate-fade-up-2" style={{ fontSize: 18, color: "var(--text-muted)", maxWidth: 480, lineHeight: 1.7, marginBottom: 48, fontWeight: 400 }}>
          AI-powered risk scanner for Aerodrome positions. Get a risk score, plain-English insights, and one-click fixes — with simulation before execution.
        </p>

        <div className="animate-fade-up-3" style={{ marginBottom: 80 }}>
          <ConnectButton />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, maxWidth: 800, width: "100%" }}>
          {[
            { icon: "🔍", title: "AI Risk Score",   desc: "Claude analyzes your Aerodrome LP exposure and rates risk 0–100" },
            { icon: "⚡", title: "One-Click Fix",   desc: "Auto-rebalance or remove risky positions via ERC-4337 smart account" },
            { icon: "🔮", title: "Simulate First",  desc: "See exact outcome via Tenderly fork before any real tx is signed" },
            { icon: "🔐", title: "Freemium",        desc: "3 free scans — then pay-per-scan from your on-chain escrow" },
          ].map((f, i) => (
            <div key={i} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "24px 20px", textAlign: "left" }}>
              <div style={{ fontSize: 28, marginBottom: 12 }}>{f.icon}</div>
              <div style={{ fontWeight: 700, marginBottom: 8, fontSize: 15 }}>{f.title}</div>
              <div style={{ color: "var(--text-muted)", fontSize: 13, lineHeight: 1.6 }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </div>

      <footer style={{ padding: "24px 32px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", color: "var(--text-dim)", fontSize: 13, fontFamily: "var(--font-mono)" }}>
        <span>Smart Wallet Guard · Base + Base Sepolia</span>
        <span>Powered by Aerodrome + Claude AI</span>
      </footer>
    </main>
  );
}