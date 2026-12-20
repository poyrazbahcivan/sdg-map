/** Inline history for one indicator: the real series, first and last year as text beside it. */
export default function MiniSeries({ points, label }: { points: [number, number][]; label: string }) {
  if (points.length < 2) return <span className="text-caption text-ink-muted">Single year</span>;
  const W = 84;
  const H = 22;
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const sx = (x: number) => 2 + ((x - x0) / Math.max(1, x1 - x0)) * (W - 4);
  const sy = (y: number) => (y1 === y0 ? H / 2 : H - 3 - ((y - y0) / (y1 - y0)) * (H - 6));
  const d = points.map((p, i) => `${i ? "L" : "M"}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join("");
  const last = points[points.length - 1];
  return (
    <span className="inline-flex items-center gap-2">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}, ${x0} to ${x1}`}>
        <path d={d} fill="none" stroke="var(--color-ink)" strokeWidth="1.3" strokeLinejoin="round" />
        <circle cx={sx(last[0])} cy={sy(last[1])} r="2" fill="var(--color-primary)" />
      </svg>
      <span className="num text-micro text-ink-muted">
        {String(x0).slice(2)}–{String(x1).slice(2)}
      </span>
    </span>
  );
}
