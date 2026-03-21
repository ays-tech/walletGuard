type Severity = "low"|"medium"|"high"|"critical";
const cfg: Record<Severity,{cls:string;label:string}> = {
  low:      { cls:"badge-emerald", label:"Low" },
  medium:   { cls:"badge-amber",   label:"Medium" },
  high:     { cls:"badge-coral",   label:"High" },
  critical: { cls:"badge-rose",    label:"Critical" },
};
export function SeverityBadge({ severity }: { severity: Severity }) {
  const { cls, label } = cfg[severity];
  return <span className={`badge ${cls}`}>{label}</span>;
}