type Severity = "low" | "medium" | "high" | "critical";

const map: Record<Severity, string> = {
  low:      "tag tag-green",
  medium:   "tag tag-yellow",
  high:     "tag tag-orange",
  critical: "tag tag-red",
};

const labels: Record<Severity, string> = {
  low: "Low", medium: "Medium", high: "High", critical: "Critical",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return <span className={map[severity]}>{labels[severity]}</span>;
}