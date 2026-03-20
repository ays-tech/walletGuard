"use client";

interface Props { score: number; label: string; size?: number; }

const colorFor = (score: number) => {
  if (score < 25) return "#00ff87";
  if (score < 50) return "#ffd166";
  if (score < 75) return "#ff8c42";
  return "#ff4d6d";
};

export function RiskDial({ score, label, size = 180 }: Props) {
  const r = (size / 2) - 20;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = Math.PI * r; // half circle
  const progress = (score / 100) * circumference;
  const color = colorFor(score);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <svg width={size} height={size / 2 + 20} viewBox={`0 0 ${size} ${size / 2 + 20}`}>
        {/* Track */}
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Progress */}
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${progress} ${circumference}`}
          style={{ transition: "stroke-dasharray 1s ease, stroke 0.5s ease", filter: `drop-shadow(0 0 8px ${color}88)` }}
        />
        {/* Score */}
        <text x={cx} y={cy - 8} textAnchor="middle" fill={color} fontSize="38" fontWeight="800" fontFamily="Syne, sans-serif">
          {score}
        </text>
        <text x={cx} y={cy + 16} textAnchor="middle" fill="rgba(255,255,255,0.5)" fontSize="13" fontFamily="DM Mono, monospace">
          {label}
        </text>
      </svg>
    </div>
  );
}
