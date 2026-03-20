type Severity = "low" | "medium" | "high" | "critical";

const config: Record<Severity, { color: string; bg: string; label: string }> = {
  low:      { color: "#00ff87", bg: "rgba(0,255,135,0.1)",    label: "LOW" },
  medium:   { color: "#ffd166", bg: "rgba(255,209,102,0.1)",  label: "MED" },
  high:     { color: "#ff8c42", bg: "rgba(255,140,66,0.1)",   label: "HIGH" },
  critical: { color: "#ff4d6d", bg: "rgba(255,77,109,0.1)",   label: "CRIT" },
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  const { color, bg, label } = config[severity];
  return (
    <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 500, color, background: bg, border: `1px solid ${color}33`, borderRadius: 4, padding: "2px 7px", letterSpacing: "0.05em" }}>
      {label}
    </span>
  );
}
