import { motion, useReducedMotion } from "motion/react";

interface DragSparklineProps {
  values: readonly number[];
}

export function DragSparkline({ values }: DragSparklineProps) {
  const prefersReduced = useReducedMotion();
  const width = 220;
  const height = 52;
  const padding = 5;

  if (values.length === 0) {
    return (
      <div className="flex h-[52px] items-center justify-center rounded-xl border border-white/[0.06] bg-black/60 font-sans text-[11px] text-[#7d676b]">
        Awaiting flow telemetry
      </div>
    );
  }

  const samples = values.length === 1 ? [values[0], values[0]] : values;
  const min = Math.min(...samples);
  const max = Math.max(...samples);
  const span = Math.max(0.02, max - min);

  const points = samples.map((val, index) => {
    const x =
      padding +
      (index / Math.max(1, samples.length - 1)) * (width - padding * 2);
    const norm = (val - min) / span;
    const y = height - padding - norm * (height - padding * 2);
    return { x, y };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L${points[points.length - 1].x.toFixed(
    1,
  )},${height} L${points[0].x.toFixed(1)},${height} Z`;

  const last = points[points.length - 1];
  const firstVal = samples[0];
  const latestVal = samples[samples.length - 1];
  const delta = latestVal - firstVal;

  return (
    <div className="space-y-1.5">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[52px] w-full overflow-visible rounded-xl border border-white/[0.08] bg-black/60"
        role="img"
        aria-label="Drag Coefficient History Sparkline"
      >
        <defs>
          <linearGradient id="cdStudioFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e2a396" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#b93b52" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="cdStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#b93b52" />
            <stop offset="100%" stopColor="#f0c8bf" />
          </linearGradient>
        </defs>

        <line
          x1={padding}
          y1={height / 2}
          x2={width - padding}
          y2={height / 2}
          stroke="rgba(226, 163, 150, 0.12)"
          strokeDasharray="2 4"
        />

        <path d={areaPath} fill="url(#cdStudioFill)" />
        <path
          d={linePath}
          fill="none"
          stroke="url(#cdStroke)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {!prefersReduced && (
          <motion.circle
            cx={last.x}
            cy={last.y}
            r="6.5"
            fill="none"
            stroke="rgba(226, 163, 150, 0.72)"
            strokeWidth="1.2"
            initial={{ scale: 0.65, opacity: 0.85 }}
            animate={{ scale: [0.7, 1.65], opacity: [0.85, 0] }}
            transition={{ repeat: Infinity, duration: 1.8, ease: "easeOut" }}
          />
        )}
        <circle
          cx={last.x}
          cy={last.y}
          r="3"
          fill="#ede4e6"
          stroke="#e2a396"
          strokeWidth="1.3"
        />
      </svg>

      <div className="flex justify-between font-mono text-[10px] text-[#9c8489] tabular-nums">
        <span>Low {min.toFixed(3)}</span>
        <span
          className={
            delta <= -0.002
              ? "text-[#90b8a3] font-medium"
              : delta >= 0.002
                ? "text-[#e56e83] font-medium"
                : "text-[#9c8489]"
          }
        >
          {delta > 0 ? `+${delta.toFixed(3)}` : delta.toFixed(3)} ΔCd
        </span>
      </div>
    </div>
  );
}
