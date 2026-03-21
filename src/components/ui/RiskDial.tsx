"use client";

interface Props { score: number; label: string; }

const colorFor = (score: number) => {
  if (score < 25) return "var(--green)";
  if (score < 50) return "var(--yellow)";
  if (score < 75) return "var(--orange)";
  return "var(--red)";
};

const bgFor = (score: number) => {
  if (score < 25) return "var(--green-dim)";
  if (score < 50) return "var(--yellow-dim)";
  if (score < 75) return "rgba(255,107,53,0.08)";
  return "var(--red-dim)";
};

export function RiskDial({ score, label }: Props) {
  const color = colorFor(score);
  const bg    = bgFor(score);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      {/* Big number */}
      <div style={{
        fontFamily: "var(--font-mono)",
        fontSize: 72,
        fontWeight: 600,
        lineHeight: 1,
        color,
        letterSpacing: "-2px",
        animation: "countup 0.6s ease both",
      }}>
        {score}
      </div>
      <div style={{
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        letterSpacing: "0.12em",
        color: "var(--text-3)",
        textTransform: "uppercase",
        marginBottom: 10,
      }}>
        / 100
      </div>
      {/* Label pill */}
      <div style={{
        background: bg,
        border: `1px solid ${color}33`,
        borderRadius: 4,
        padding: "4px 14px",
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: "0.1em",
        textTransform: "uppercase",
        color,
      }}>
        {label}
      </div>
      {/* Bar */}
      <div style={{ width: "100%", height: 3, background: "var(--surface-3)", borderRadius: 2, marginTop: 14, overflow: "hidden" }}>
        <div style={{
          height: "100%",
          width: `${score}%`,
          background: color,
          borderRadius: 2,
          transition: "width 0.8s cubic-bezier(0.16, 1, 0.3, 1)",
          boxShadow: `0 0 8px ${color}66`,
        }} />
      </div>
    </div>
  );
}