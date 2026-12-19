import React from 'react';

// ─── Circular Score Ring ──────────────────────────────────────────────────────

export function ScoreGauge({ score, size = 110 }: { score: number; size?: number }) {
  const circ = 283;
  const clamped = Math.min(100, Math.max(0, score));
  const offset = circ - (circ * clamped) / 100;
  const isHigh = score >= 80;
  const isMid = score >= 55 && score < 80;
  const gradId = isHigh ? 'scoreGradHigh' : isMid ? 'scoreGradMid' : 'scoreGradLow';

  return (
    <div
      className="relative shrink-0 rounded-full flex items-center justify-center p-1"
      style={{ width: size, height: size }}
    >
      <svg className="size-full" viewBox="0 0 36 36" aria-hidden="true">
        <defs>
          <linearGradient id="scoreGradHigh" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--accent-lime)" />
            <stop offset="100%" stopColor="var(--status-pass)" />
          </linearGradient>
          <linearGradient id="scoreGradMid" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--status-warn)" />
            <stop offset="100%" stopColor="var(--accent-ember)" />
          </linearGradient>
          <linearGradient id="scoreGradLow" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--status-danger)" />
            <stop offset="100%" stopColor="var(--accent-ember)" />
          </linearGradient>
        </defs>
        <path
          strokeWidth="2.5"
          fill="none"
          stroke="var(--glass-track)"
          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
        />
        <path
          className="progress-circle"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
          stroke={`url(#${gradId})`}
          style={{ '--offset': offset } as React.CSSProperties}
          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-semibold tabular-nums text-foreground leading-none">
          {Math.round(score)}
        </span>
        <span className="text-[11px] font-normal text-muted-foreground leading-none mt-1">
          / 100
        </span>
      </div>
    </div>
  );
}

// ─── Feature Breakdown Progress Bar ───────────────────────────────────────────

export function FeatureBar({
  label,
  value,
  colorVar,
  weightPct,
  warningBadge,
  icon,
}: {
  label: string;
  value: number;
  colorVar: string;
  weightPct?: number;
  warningBadge?: string;
  icon?: React.ReactNode;
}) {
  const ratio = Math.min(1, Math.max(0, value));
  const pct = Math.round(ratio * 100);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between items-center text-xs gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {icon && (
            <span className="shrink-0 flex items-center" style={{ color: colorVar }}>
              {icon}
            </span>
          )}
          <span className="font-normal text-muted-foreground truncate">{label}</span>
          {weightPct !== undefined && (
            <span className="text-[11px] font-normal text-muted-foreground glass-subsurface px-2 py-0.5 rounded-full shrink-0">
              {weightPct}% wt
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {warningBadge && (
            <span className="text-[11px] font-semibold status-danger-badge px-2 py-0.5 rounded-full">
              {warningBadge}
            </span>
          )}
          <span className="font-semibold text-foreground tabular-nums">{pct}%</span>
        </div>
      </div>
      <div className="h-2 w-full rounded-full glass-subsurface overflow-hidden">
        <div
          className="h-full w-full rounded-full origin-left transition-transform duration-500 ease-out"
          style={{
            transform: `scaleX(${ratio})`,
            backgroundColor: colorVar,
          }}
        />
      </div>
    </div>
  );
}

// ─── Smooth Cubic Spline Builder ──────────────────────────────────────────────

function buildSmoothPath(coords: { x: number; y: number }[]): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

// ─── Overview Dual-Line Accuracy & Retention Curve ────────────────────────────

const ABLATION_CURVE_POINTS = [
  { label: 'Full', acc: 74.2, f1: 71.8 },
  { label: '-Form', acc: 75.1, f1: 72.6 },
  { label: '-Gram', acc: 72.9, f1: 70.3 },
  { label: '-LLM', acc: 71.9, f1: 69.5 },
  { label: '-Cov', acc: 69.8, f1: 67.4 },
  { label: '-NLI', acc: 68.4, f1: 66.1 },
  { label: '-Sem', acc: 61.1, f1: 58.9 },
];

export function EvaluationTrendChart({ sessionAvg }: { sessionAvg: number }) {
  const width = 340;
  const height = 136;
  const padLeft = 28;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 24;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const minVal = 54;
  const maxVal = 80;

  const mapX = (idx: number) =>
    padLeft + (idx / (ABLATION_CURVE_POINTS.length - 1)) * plotW;
  const mapY = (v: number) =>
    padTop + ((maxVal - v) / (maxVal - minVal)) * plotH;

  const primaryCoords = ABLATION_CURVE_POINTS.map((p, i) => ({
    x: mapX(i),
    y: mapY(p.acc),
  }));
  const secondaryCoords = ABLATION_CURVE_POINTS.map((p, i) => ({
    x: mapX(i),
    y: mapY(p.f1),
  }));

  const primaryLine = buildSmoothPath(primaryCoords);
  const secondaryLine = buildSmoothPath(secondaryCoords);
  const primaryArea = `${primaryLine} L ${primaryCoords[primaryCoords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${primaryCoords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  // Highlight Full Model baseline at index 0 or peak at index 1
  const highlightIdx = 0;
  const hx = primaryCoords[highlightIdx].x;
  const hy = primaryCoords[highlightIdx].y;

  const yTicks = [75, 68, 60];

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-normal text-muted-foreground">
          SemEval ablation accuracy vs Macro F1
        </span>
        <span className="text-xs font-semibold tabular-nums px-2.5 py-0.5 rounded-full glass-subsurface text-[var(--accent-lime)]">
          Session {sessionAvg}%
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-36 overflow-visible"
        role="img"
        aria-label="SemEval ablation benchmark accuracy and Macro F1 curve across model variants"
      >
        <defs>
          <linearGradient id="trendAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-lime)" stopOpacity="0.24" />
            <stop offset="100%" stopColor="var(--accent-lime)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="peakBeam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-lime)" stopOpacity="0.16" />
            <stop offset="100%" stopColor="var(--accent-lime)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => {
          const ty = mapY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={ty}
                x2={width - padRight}
                y2={ty}
                stroke="var(--glass-track)"
                strokeDasharray="2 4"
                strokeWidth="1"
              />
              <text
                x={padLeft - 6}
                y={ty + 3}
                textAnchor="end"
                fill="var(--muted-foreground)"
                fontSize="9"
                fontFamily="var(--font-mono)"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Vertical peak beam behind Full Model */}
        <rect
          x={hx - 10}
          y={hy}
          width={20}
          height={padTop + plotH - hy}
          rx={10}
          fill="url(#peakBeam)"
        />

        {/* Secondary Macro F1 curve */}
        <path
          d={secondaryLine}
          fill="none"
          stroke="var(--muted-foreground)"
          strokeOpacity="0.42"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Primary Accuracy area + spline */}
        <path d={primaryArea} fill="url(#trendAreaFill)" />
        <path
          d={primaryLine}
          fill="none"
          stroke="var(--accent-lime)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Highlighted point + floating glass pill */}
        <circle
          cx={hx}
          cy={hy}
          r="3.5"
          fill="var(--accent-lime)"
          stroke="var(--glass-surface)"
          strokeWidth="1.5"
        />
        <g transform={`translate(${hx + 8}, ${hy - 14})`}>
          <rect
            x="0"
            y="0"
            width="44"
            height="18"
            rx="9"
            fill="var(--primary)"
            stroke="var(--glass-border)"
            strokeWidth="1"
          />
          <text
            x="22"
            y="12"
            textAnchor="middle"
            fill="var(--primary-foreground)"
            fontSize="9.5"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            74.2%
          </text>
        </g>

        {/* X-Axis Labels */}
        {ABLATION_CURVE_POINTS.map((p, idx) => (
          <text
            key={p.label}
            x={mapX(idx)}
            y={height - 4}
            textAnchor="middle"
            fill="var(--muted-foreground)"
            fontSize="9"
            fontFamily="var(--font-sans)"
          >
            {p.label}
          </text>
        ))}
      </svg>
    </div>
  );
}

// ─── Pipeline Row Mini Sparkline ──────────────────────────────────────────────

export function MiniSparkline({
  points,
  tone = 'lime',
  label,
}: {
  points: number[];
  tone?: 'lime' | 'ember';
  label: string;
}) {
  const width = 84;
  const height = 28;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;

  const coords = points.map((val, i) => ({
    x: 4 + (i / (points.length - 1)) * (width - 8),
    y: 4 + ((max - val) / span) * (height - 8),
  }));
  const d = buildSmoothPath(coords);
  const strokeColor = tone === 'ember' ? 'var(--accent-ember)' : 'var(--accent-lime)';

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-20 h-7 shrink-0"
      role="img"
      aria-label={label}
    >
      <path
        d={d}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
