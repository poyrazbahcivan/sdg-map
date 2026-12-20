/**
 * Small, dependency-free SVG line chart, rendered at build time.
 * Several series share one axis; each series has its own ink and a direct label at its end.
 */
export interface Series {
  label: string;
  color: string;
  points: [number, number | null][];
  width?: number;
}

export default function LineChart({
  series,
  height = 220,
  yLabel,
  ariaLabel,
  domain,
  integer = false,
  invert = false,
}: {
  series: Series[];
  height?: number;
  yLabel?: string;
  ariaLabel: string;
  domain?: [number, number];
  integer?: boolean;
  /** Ranks: smaller is better, so draw 1 at the top. */
  invert?: boolean;
}) {
  const W = 640;
  const H = height;
  const m = { t: 14, r: 128, b: 26, l: 40 };
  const pts = series.flatMap((s) => s.points.filter((p) => p[1] != null)) as [number, number][];
  if (!pts.length) return null;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  let [y0, y1] = domain ?? [Math.min(...ys), Math.max(...ys)];
  if (!domain) {
    const pad = Math.max((y1 - y0) * 0.15, integer ? 2 : 1);
    y0 = Math.max(0, Math.floor((y0 - pad) / 5) * 5);
    y1 = Math.ceil((y1 + pad) / 5) * 5;
  }
  const sx = (x: number) => m.l + ((x - x0) / Math.max(1, x1 - x0)) * (W - m.l - m.r);
  const sy = (y: number) => {
    const f = (y - y0) / Math.max(1e-9, y1 - y0);
    return invert ? m.t + f * (H - m.t - m.b) : H - m.b - f * (H - m.t - m.b);
  };
  const step = niceStep((y1 - y0) / 4);
  const ticks: number[] = [];
  for (let v = Math.ceil(y0 / step) * step; v <= y1 + 1e-9; v += step) ticks.push(+v.toFixed(6));
  const xticks = [x0, ...[2005, 2010, 2015, 2020].filter((y) => y > x0 + 1 && y < x1 - 1), x1];

  // Direct labels: nudge apart so they never collide.
  const ends = series
    .map((s) => {
      const last = [...s.points].reverse().find((p) => p[1] != null) as [number, number] | undefined;
      return last ? { s, y: sy(last[1]), v: last[1], x: sx(last[0]) } : null;
    })
    .filter(Boolean) as { s: Series; y: number; v: number; x: number }[];
  ends.sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 15) ends[i].y = ends[i - 1].y + 15;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={m.l} x2={W - m.r} y1={sy(t)} y2={sy(t)} stroke="var(--color-rule)" strokeWidth={1} />
          <text x={m.l - 8} y={sy(t) + 4} textAnchor="end" className="num" fontSize="11" fill="var(--color-ink-muted)">
            {integer ? Math.round(t) : t}
          </text>
        </g>
      ))}
      {xticks.map((t) => (
        <text key={t} x={sx(t)} y={H - 6} textAnchor="middle" className="num" fontSize="11" fill="var(--color-ink-muted)">
          {t}
        </text>
      ))}
      {yLabel && (
        <text x={m.l} y={m.t - 4} fontSize="11" fill="var(--color-ink-muted)">
          {yLabel}
        </text>
      )}
      {series.map((s) => (
        <path
          key={s.label}
          d={toPath(s.points, sx, sy)}
          fill="none"
          stroke={s.color}
          strokeWidth={s.width ?? 2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}
      {ends.map((e) => (
        <g key={e.s.label}>
          <circle cx={e.x} cy={sy(e.v)} r={3} fill={e.s.color} />
          <text x={W - m.r + 8} y={e.y + 4} fontSize="12" fill="var(--color-ink)">
            <tspan className="num" fontWeight={500}>
              {integer ? Math.round(e.v) : e.v.toFixed(1)}
            </tspan>
            {series.length > 1 && <tspan fill="var(--color-ink-muted)"> {truncate(e.s.label, 15)}</tspan>}
          </text>
        </g>
      ))}
    </svg>
  );
}

function toPath(points: [number, number | null][], sx: (x: number) => number, sy: (y: number) => number) {
  let d = "";
  let pen = false;
  for (const [x, y] of points) {
    if (y == null) {
      pen = false;
      continue;
    }
    d += `${pen ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`;
    pen = true;
  }
  return d;
}

function niceStep(raw: number) {
  const p = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  const n = raw / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

function truncate(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}
