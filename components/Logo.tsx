/** Four counted units: the Isotype grain as a mark. */
export default function Logo({ size = 20 }: { size?: number }) {
  const u = size / 2 - 1;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" focusable="false">
      <rect x="0" y="0" width={u} height={u} fill="var(--color-ink)" />
      <rect x={u + 2} y="0" width={u} height={u} fill="var(--color-ink)" />
      <rect x="0" y={u + 2} width={u} height={u} fill="var(--color-ink)" />
      <rect x={u + 2} y={u + 2} width={u} height={u} fill="var(--color-primary)" />
    </svg>
  );
}
