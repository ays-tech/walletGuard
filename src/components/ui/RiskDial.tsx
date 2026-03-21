"use client";
interface Props { score: number; label: string; }

function colorFor(s: number) {
  if (s < 25) return "var(--emerald)";
  if (s < 50) return "var(--amber)";
  if (s < 75) return "var(--coral)";
  return "var(--rose)";
}

export function RiskDial({ score, label }: Props) {
  const color = colorFor(score);
  const r = 52, cx = 68, cy = 72;
  const arc = Math.PI * r;
  const progress = (score / 100) * arc;

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:10 }}>
      <div style={{ position:"relative" }}>
        <svg width={136} height={84} viewBox="0 0 136 84">
          <defs>
            <linearGradient id="riskGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%"   stopColor="var(--emerald)" />
              <stop offset="50%"  stopColor="var(--amber)" />
              <stop offset="100%" stopColor="var(--rose)" />
            </linearGradient>
          </defs>
          {/* Track */}
          <path d={`M ${cx-r} ${cy} A ${r} ${r} 0 0 1 ${cx+r} ${cy}`}
            fill="none" stroke="var(--s3)" strokeWidth="9" strokeLinecap="round" />
          {/* Progress */}
          <path d={`M ${cx-r} ${cy} A ${r} ${r} 0 0 1 ${cx+r} ${cy}`}
            fill="none" stroke="url(#riskGrad)" strokeWidth="9" strokeLinecap="round"
            strokeDasharray={`${progress} ${arc}`}
            style={{ filter:`drop-shadow(0 0 8px ${color}66)`, transition:"stroke-dasharray .8s cubic-bezier(.16,1,.3,1)" }} />
        </svg>
        {/* Score overlay */}
        <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"flex-end", paddingBottom:4 }}>
          <span className="mono" style={{ fontSize:40, fontWeight:600, lineHeight:1, color, letterSpacing:"-1px", animation:"count .5s ease both" }}>{score}</span>
        </div>
      </div>
      {/* Label */}
      <div style={{ background:`${color}18`, border:`1px solid ${color}33`, borderRadius:"var(--r-xs)", padding:"3px 12px" }}>
        <span className="mono" style={{ fontSize:10, fontWeight:600, letterSpacing:".1em", textTransform:"uppercase", color }}>{label} Risk</span>
      </div>
      {/* Bar */}
      <div style={{ width:136, height:2, background:"var(--s3)", borderRadius:1, overflow:"hidden" }}>
        <div style={{ height:"100%", width:`${score}%`, background:`linear-gradient(90deg,var(--emerald),var(--amber),var(--rose))`, transition:"width .8s cubic-bezier(.16,1,.3,1)" }} />
      </div>
    </div>
  );
}