/* eslint-disable @next/next/no-img-element */
export default function Flag({ iso2, size = 24, className = "" }: { iso2: string; size?: number; className?: string }) {
  const h = Math.round((size * 3) / 4);
  return (
    <img
      src={`/flags/${iso2}.svg`}
      alt=""
      width={size}
      height={h}
      loading="lazy"
      decoding="async"
      className={`inline-block shrink-0 object-cover ring-1 ring-rule ${className}`}
      style={{ width: size, height: h }}
    />
  );
}
