"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { WorldShapes } from "@/lib/types";
import { RATING_LABEL, TREND_SHORT, fmtScore, onColor, ordinal } from "@/lib/format";
import GoalStrip from "../GoalStrip";
import { useSearchString } from "@/lib/use-search";
import TrendGlyph from "../TrendGlyph";
import {
  FIRST_YEAR,
  buildBuckets,
  colorFor,
  usesRatings,
  valueOf,
  viewTitle,
  type ExplorerCountry,
  type ExplorerGoal,
  type History,
  type View,
} from "./model";

const LAST_YEAR = 2024; // last backdated year before the latest edition (2025 equals the 2026 edition)

interface Props {
  countries: ExplorerCountry[];
  goals: ExplorerGoal[];
  edition: number;
  initialMode?: number;
  /** Hide the goal rail (goal pages fix the mode). */
  lockMode?: boolean;
  heading?: React.ReactNode;
  headingLevel?: "h1" | "h2";
}

export default function Explorer({ countries, goals, edition, initialMode = 0, lockMode = false, heading, headingLevel = "h1" }: Props) {
  const router = useRouter();
  const qs = useSearchString();
  const [userView, setUserView] = useState<View | null>(null);
  const urlView = useMemo<View>(() => {
    if (lockMode) return { mode: initialMode, year: null };
    const search = new URLSearchParams(qs);
    const g = Number(search.get("goal"));
    const y = Number(search.get("year"));
    return {
      mode: search.has("goal") && g >= 0 && g <= 17 ? g : initialMode,
      year: y >= FIRST_YEAR && y <= LAST_YEAR ? y : null,
    };
  }, [qs, lockMode, initialMode]);
  const view = userView ?? urlView;
  const setView = useCallback(
    (next: View | ((v: View) => View)) => setUserView((cur) => (typeof next === "function" ? next(cur ?? urlView) : next)),
    [urlView],
  );
  const [world, setWorld] = useState<WorldShapes | null>(null);
  const [hist, setHist] = useState<History | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const byIso = useMemo(() => new Map(countries.map((c) => [c.iso3, c])), [countries]);

  useEffect(() => {
    if (lockMode || !userView) return;
    const p = new URLSearchParams();
    if (view.mode) p.set("goal", String(view.mode));
    if (view.year != null) p.set("year", String(view.year));
    const qs = p.toString();
    const next = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    if (next === window.location.pathname + window.location.search) return;
    // Keep the router's own history state; only the query changes.
    window.history.replaceState(window.history.state, "", next);
  }, [view, lockMode, userView]);

  useEffect(() => {
    let alive = true;
    fetch("/data/world.json")
      .then((r) => r.json())
      .then((w) => alive && setWorld(w))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // History loads only when someone leaves the latest edition.
  const needHist = view.year != null;
  const needGoalHist = needHist && view.mode !== 0;
  useEffect(() => {
    if (!needHist || hist?.index) return;
    fetch("/data/summary.json")
      .then((r) => r.json())
      .then((rows: { iso3: string; hist: (number | null)[] }[]) =>
        setHist((h) => ({ index: Object.fromEntries(rows.map((r) => [r.iso3, r.hist])), goals: h?.goals ?? null })),
      )
      .catch(() => {});
  }, [needHist, hist?.index]);
  useEffect(() => {
    if (!needGoalHist || hist?.goals) return;
    fetch("/data/goal-history.json")
      .then((r) => r.json())
      .then((gh: { countries: Record<string, (number | null)[][]> }) => setHist((h) => ({ index: h?.index ?? {}, goals: gh.countries })))
      .catch(() => {});
  }, [needGoalHist, hist?.goals]);

  // Replay: step one year at a time, then land on the latest edition.
  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => {
      setView((v) => {
        if (v.year == null) return { ...v, year: FIRST_YEAR };
        if (v.year >= LAST_YEAR) {
          setPlaying(false);
          return { ...v, year: null };
        }
        return { ...v, year: v.year + 1 };
      });
    }, view.year == null ? 50 : 650);
    return () => window.clearTimeout(t);
  }, [playing, view.year, setView]);

  const histReady = !needHist || (hist?.index && (!needGoalHist || hist.goals));
  const effective = useMemo<View>(() => (histReady ? view : { ...view, year: null }), [histReady, view]);
  const buckets = useMemo(() => buildBuckets(countries, effective, hist), [countries, effective, hist]);
  const values = useMemo(() => {
    const m = new Map<string, { value: number | null; bucket: string }>();
    for (const c of countries) m.set(c.iso3, valueOf(c, effective, hist));
    return m;
  }, [countries, effective, hist]);
  const ranked = useMemo(
    () =>
      countries
        .map((c) => ({ c, v: values.get(c.iso3)!.value }))
        .filter((x) => x.v != null)
        .sort((a, b) => (b.v as number) - (a.v as number)),
    [countries, values],
  );
  const t = viewTitle(effective, goals, edition);
  const focus = hover ?? pinned;
  const goal = view.mode ? goals[view.mode - 1] : null;
  const accent = goal ? goal.color : "var(--color-primary)";
  const Heading = headingLevel;

  const select = useCallback((iso3: string | null) => setPinned((p) => (p === iso3 ? null : iso3)), []);

  return (
    <section aria-label="World map explorer" className="mx-auto max-w-[1440px] px-4 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pt-6 sm:pt-8">
        <div className="min-w-0">
          {heading ?? (
            <Heading className="text-title font-medium sm:text-h1">How the world is doing on the 17 Global Goals</Heading>
          )}
          <p className="mt-2 text-body-sm text-ink-muted" aria-live="polite">
            <span className="text-ink">{t.title}</span>
            {t.measure ? `, ${t.measure}` : ""}, {t.when}
            {!histReady && " (loading history)"}
          </p>
        </div>
        <YearControl view={view} setView={setView} playing={playing} setPlaying={setPlaying} edition={edition} />
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <MapFigure
            world={world}
            values={values}
            byIso={byIso}
            focus={focus}
            pinned={pinned}
            onHover={setHover}
            onSelect={select}
            onOpen={(iso3) => router.push(`/country/${iso3.toLowerCase()}/`)}
            buckets={buckets}
            ratings={usesRatings(effective)}
          />
          {!lockMode && <GoalRail goals={goals} mode={view.mode} setMode={(mode) => setView((v) => ({ ...v, mode }))} />}
        </div>
        <Panel
          focus={focus ? byIso.get(focus) ?? null : null}
          pinned={pinned}
          onClear={() => setPinned(null)}
          view={effective}
          values={values}
          ranked={ranked}
          goals={goals}
          onHover={setHover}
        />
      </div>

      <UnitRows buckets={buckets} byIso={byIso} focus={focus} accent={accent} onHover={setHover} onSelect={select} total={countries.length} ratings={usesRatings(effective)} />
    </section>
  );
}

/* ------------------------------------------------------------------ */

function YearControl({
  view,
  setView,
  playing,
  setPlaying,
  edition,
}: {
  view: View;
  setView: (next: View | ((v: View) => View)) => void;
  playing: boolean;
  setPlaying: (p: boolean) => void;
  edition: number;
}) {
  const pos = view.year == null ? LAST_YEAR + 1 : view.year;
  return (
    <div className="flex w-full items-center gap-3 sm:w-auto" data-noprint>
      <button
        type="button"
        onClick={() => setPlaying(!playing)}
        className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full bg-ink pl-3 pr-4 text-label text-paper transition-colors duration-150 hover:bg-primary"
        aria-pressed={playing}
      >
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          {playing ? <path d="M3 2h2v8H3zM7 2h2v8H7z" fill="currentColor" /> : <path d="M3 1.5l7 4.5-7 4.5z" fill="currentColor" />}
        </svg>
        {playing ? (
          "Pause"
        ) : (
          <>
            <span className="sm:hidden">Replay</span>
            <span className="hidden sm:inline">Replay 2000 to now</span>
          </>
        )}
      </button>
      <label className="flex min-w-0 flex-1 items-center gap-3 sm:w-72 sm:flex-none">
        <span className="sr-only">Year</span>
        <span className="num text-caption text-ink-muted">2000</span>
        <input
          type="range"
          className="year-range min-w-0 flex-1"
          min={FIRST_YEAR}
          max={LAST_YEAR + 1}
          step={1}
          value={pos}
          aria-valuetext={view.year == null ? `${edition} edition` : String(view.year)}
          onChange={(e) => {
            setPlaying(false);
            const y = Number(e.target.value);
            setView((v) => ({ ...v, year: y > LAST_YEAR ? null : y }));
          }}
        />
        <span className="num w-11 text-right text-data text-ink">{view.year == null ? `${edition}` : view.year}</span>
      </label>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function MapFigure({
  world,
  values,
  byIso,
  focus,
  pinned,
  onHover,
  onSelect,
  onOpen,
  buckets,
  ratings,
}: {
  world: WorldShapes | null;
  values: Map<string, { value: number | null; bucket: string }>;
  byIso: Map<string, ExplorerCountry>;
  focus: string | null;
  pinned: string | null;
  onHover: (iso: string | null) => void;
  onSelect: (iso: string | null) => void;
  onOpen: (iso: string) => void;
  buckets: ReturnType<typeof buildBuckets>;
  ratings: boolean;
}) {
  const W = world?.width ?? 1000;
  const H = world?.height ?? 486;
  const [vb, setVb] = useState({ x: 0, y: 0, w: W });
  const [tip, setTip] = useState<{ x: number; y: number; iso: string; flip: boolean } | null>(null);
  const fig = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean } | null>(null);
  const zoom = W / vb.w;

  const clamp = useCallback(
    (v: { x: number; y: number; w: number }) => {
      const w = Math.min(W, Math.max(W / 8, v.w));
      const h = (w * H) / W;
      return { w, x: Math.min(W - w, Math.max(0, v.x)), y: Math.min(H - h, Math.max(0, v.y)) };
    },
    [W, H],
  );

  const zoomBy = (f: number, cx = vb.x + vb.w / 2, cy = vb.y + (vb.w * H) / W / 2) => {
    const w = vb.w / f;
    setVb(clamp({ w, x: cx - ((cx - vb.x) * w) / vb.w, y: cy - ((cy - vb.y) * w) / vb.w }));
  };

  const toMap = (clientX: number, clientY: number) => {
    const r = fig.current!.getBoundingClientRect();
    return { x: vb.x + ((clientX - r.left) / r.width) * vb.w, y: vb.y + ((clientY - r.top) / r.height) * ((vb.w * H) / W) };
  };

  const isoAt = (el: EventTarget | null) => (el instanceof Element ? el.closest("[data-iso]")?.getAttribute("data-iso") ?? null : null);

  const legend = buckets.filter((b) => b.key !== "na" || b.members.length > 0);

  return (
    <figure className="relative min-w-0">
      <div
        ref={fig}
        className="relative w-full touch-pan-y select-none overflow-hidden bg-paper"
        style={{ aspectRatio: `${W} / ${H}` }}
        onPointerDown={(e) => {
          if (zoom <= 1 || e.button !== 0) return;
          drag.current = { x: e.clientX, y: e.clientY, vx: vb.x, vy: vb.y, moved: false };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d) {
            const r = fig.current!.getBoundingClientRect();
            const dx = ((e.clientX - d.x) / r.width) * vb.w;
            const dy = ((e.clientY - d.y) / r.height) * ((vb.w * H) / W);
            if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 4) d.moved = true;
            setVb((v) => clamp({ ...v, x: d.vx - dx, y: d.vy - dy }));
            return;
          }
          const iso = isoAt(e.target);
          if (e.pointerType === "mouse") {
            onHover(iso);
            const r = fig.current!.getBoundingClientRect();
            setTip(iso ? { x: e.clientX - r.left, y: e.clientY - r.top, iso, flip: e.clientX - r.left > r.width - 240 } : null);
          }
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (d?.moved) return;
          const iso = isoAt(e.target);
          if (e.pointerType === "mouse" && iso && (e.metaKey || e.ctrlKey)) return onOpen(iso);
          onSelect(iso);
        }}
        onPointerLeave={() => {
          onHover(null);
          setTip(null);
        }}
        onDoubleClick={(e) => {
          const p = toMap(e.clientX, e.clientY);
          zoomBy(2, p.x, p.y);
        }}
      >
        {!world && <div className="absolute inset-0 animate-pulse bg-panel" aria-hidden="true" />}
        {world && (
          <svg
            viewBox={`${vb.x} ${vb.y} ${vb.w} ${(vb.w * H) / W}`}
            className="absolute inset-0 h-full w-full"
            role="img"
            aria-label="World map coloured by the selected measure. Use the rankings table for the same data as text."
          >
            <path d={world.other} fill="var(--color-land-empty)" stroke="var(--color-paper)" strokeWidth={0.5 / zoom} />
            {Object.entries(world.countries).map(([iso, s]) => {
              const v = values.get(iso);
              const fill = colorFor(v?.bucket ?? "na");
              const active = iso === focus || iso === pinned;
              return (
                <g key={iso} data-iso={iso} className="cursor-pointer">
                  <path
                    d={s.d}
                    className="map-shape"
                    data-active={active}
                    style={{ fill, ["--d" as string]: `${Math.round((s.c[0] / W) * 320)}ms` }}
                    stroke="var(--color-paper)"
                    strokeWidth={(active ? 1.4 : 0.5) / zoom}
                    vectorEffect="non-scaling-stroke"
                  />
                  {s.dot && (
                    <circle
                      cx={s.c[0]}
                      cy={s.c[1]}
                      r={(active ? 3.6 : 2.6) / Math.sqrt(zoom)}
                      className="map-shape"
                      style={{ fill, ["--d" as string]: `${Math.round((s.c[0] / W) * 320)}ms` }}
                      stroke={active ? "var(--color-ink)" : "var(--color-paper)"}
                      strokeWidth={0.8 / zoom}
                    />
                  )}
                </g>
              );
            })}
            {focus && world.countries[focus] && (
              <path d={world.countries[focus].d} fill="none" stroke="var(--color-ink)" strokeWidth={1.4 / zoom} pointerEvents="none" />
            )}
          </svg>
        )}

        {tip && byIso.get(tip.iso) && (
          <MapTip x={tip.x} y={tip.y} flip={tip.flip} c={byIso.get(tip.iso)!} v={values.get(tip.iso)} ratings={ratings} />
        )}

        <div className="absolute bottom-2 left-2 flex flex-col gap-1" data-noprint>
          <MapButton label="Zoom in" onClick={() => zoomBy(1.6)} disabled={zoom >= 8}>
            <path d="M7 2v10M2 7h10" stroke="currentColor" strokeWidth="1.6" />
          </MapButton>
          <MapButton label="Zoom out" onClick={() => zoomBy(1 / 1.6)} disabled={zoom <= 1}>
            <path d="M2 7h10" stroke="currentColor" strokeWidth="1.6" />
          </MapButton>
          {zoom > 1 && (
            <MapButton label="Reset zoom" onClick={() => setVb({ x: 0, y: 0, w: W })}>
              <path d="M2.5 5.5V2.5h3M11.5 8.5v3h-3M2.5 2.5l3.5 3.5M11.5 11.5L8 8" stroke="currentColor" strokeWidth="1.4" fill="none" />
            </MapButton>
          )}
        </div>
      </div>

      <figcaption className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-caption text-ink-muted">
        {legend.map((b) => (
          <span key={b.key} className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="inline-block h-3 w-3" style={{ background: b.key === "na" ? "var(--color-land-empty)" : b.color }} />
            {b.label}
            <span className="tabular-nums text-ink">{b.members.length}</span>
          </span>
        ))}
        <span className="ml-auto hidden sm:inline">Click a country to pin it. Double-click to zoom.</span>
      </figcaption>
    </figure>
  );
}

function MapButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      className="flex h-8 w-8 items-center justify-center border border-rule bg-paper text-ink transition-colors duration-150 hover:bg-panel disabled:opacity-40"
    >
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

function MapTip({ x, y, flip, c, v, ratings }: { x: number; y: number; flip: boolean; c: ExplorerCountry; v?: { value: number | null; bucket: string }; ratings: boolean }) {
  const left = flip ? x - 232 : x + 16;
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-10 w-[216px] border border-rule bg-paper px-3 py-2.5 shadow-[0_10px_28px_-10px_rgba(21,23,26,0.3)]"
      style={{ left, top: Math.max(8, y - 20) }}
    >
      <div className="flex items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/flags/${c.iso2}.svg`} alt="" width={20} height={15} className="h-[15px] w-5 object-cover ring-1 ring-rule" />
        <span className="truncate text-label">{c.name}</span>
      </div>
      <div className="mt-1.5 flex items-baseline justify-between text-caption text-ink-muted">
        <span>{ratings ? RATING_LABEL[(v?.bucket as keyof typeof RATING_LABEL) ?? "na"] : "Score"}</span>
        <span className="num text-data text-ink">{fmtScore(v?.value)}</span>
      </div>
      {c.rank && <div className="mt-0.5 text-caption text-ink-muted">Index rank {ordinal(c.rank)} of 169</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Panel({
  focus,
  pinned,
  onClear,
  view,
  values,
  ranked,
  goals,
  onHover,
}: {
  focus: ExplorerCountry | null;
  pinned: string | null;
  onClear: () => void;
  view: View;
  values: Map<string, { value: number | null; bucket: string }>;
  ranked: { c: ExplorerCountry; v: number | null }[];
  goals: ExplorerGoal[];
  onHover: (iso: string | null) => void;
}) {
  if (focus) {
    const v = values.get(focus.iso3);
    const pos = ranked.findIndex((r) => r.c.iso3 === focus.iso3);
    const gi = view.mode - 1;
    return (
      <aside className="border-t border-rule pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0" aria-live="polite">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/flags/${focus.iso2}.svg`} alt="" width={32} height={24} className="h-6 w-8 object-cover ring-1 ring-rule" />
            <div>
              <h2 className="text-h3 font-semibold leading-tight">{focus.name}</h2>
              <p className="text-caption text-ink-muted">{focus.region}</p>
            </div>
          </div>
          {pinned === focus.iso3 && (
            <button type="button" onClick={onClear} aria-label="Unpin country" className="rounded-full p-1.5 text-ink-muted hover:bg-panel hover:text-ink">
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" />
              </svg>
            </button>
          )}
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-y border-rule py-4">
          <div>
            <dt className="text-caption text-ink-muted">{view.mode === 0 ? "SDG Index" : `Goal ${view.mode} score`}</dt>
            <dd className="num mt-0.5 text-stat leading-none">{fmtScore(v?.value)}</dd>
          </div>
          <div>
            <dt className="text-caption text-ink-muted">Position</dt>
            <dd className="num mt-0.5 text-stat leading-none">{pos >= 0 ? ordinal(pos + 1) : "n/a"}</dd>
          </div>
          {view.mode > 0 && view.year == null && (
            <div className="col-span-2 flex items-center gap-2 text-body-sm">
              <span>{RATING_LABEL[focus.g[gi][1]]}</span>
              <span className="text-ink-muted">·</span>
              <span className="inline-flex items-center gap-1 text-ink-muted">
                <TrendGlyph trend={focus.g[gi][2]} size={13} title={false} /> {TREND_SHORT[focus.g[gi][2]]}
              </span>
            </div>
          )}
        </dl>

        <p className="mt-4 text-caption text-ink-muted">All 17 goals, {""}latest ratings</p>
        <div className="mt-2">
          <GoalStrip cells={focus.g} size="md" />
        </div>

        <Link
          href={`/country/${focus.iso3.toLowerCase()}/`}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-label text-on-primary transition-colors duration-150 hover:bg-ink"
        >
          Open {focus.name}
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2 6h8M6.5 2.5L10 6l-3.5 3.5" stroke="currentColor" strokeWidth="1.6" fill="none" />
          </svg>
        </Link>
      </aside>
    );
  }

  const top = ranked.slice(0, 5);
  const bottom = ranked.slice(-5).reverse();
  const metric = view.mode === 0 ? "SDG Index" : `Goal ${view.mode} score`;
  return (
    <aside className="border-t border-rule pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
      <RankList title={`Highest ${metric}`} rows={top} start={1} onHover={onHover} />
      <RankList title={`Lowest ${metric}`} rows={bottom} start={ranked.length} descending onHover={onHover} />
      <Link href="/rankings/" className="mt-5 inline-block text-label text-primary underline-offset-4 hover:underline">
        Full rankings
      </Link>
    </aside>
  );
}

function RankList({
  title,
  rows,
  start,
  descending,
  onHover,
}: {
  title: string;
  rows: { c: ExplorerCountry; v: number | null }[];
  start: number;
  descending?: boolean;
  onHover: (iso: string | null) => void;
}) {
  return (
    <div className="mt-4">
      <h2 className="text-h3 font-semibold">{title}</h2>
      <ol className="mt-2 divide-y divide-rule border-y border-rule">
        {rows.map((r, i) => (
          <li key={r.c.iso3}>
            <Link
              href={`/country/${r.c.iso3.toLowerCase()}/`}
              onMouseEnter={() => onHover(r.c.iso3)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(r.c.iso3)}
              onBlur={() => onHover(null)}
              className="flex items-center gap-3 py-2 text-body-sm hover:bg-panel"
            >
              <span className="num w-7 text-right text-caption text-ink-muted">{descending ? start - i : start + i}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/flags/${r.c.iso2}.svg`} alt="" width={20} height={15} className="h-[15px] w-5 object-cover ring-1 ring-rule" loading="lazy" />
              <span className="flex-1 truncate">{r.c.name}</span>
              <span className="num text-data">{fmtScore(r.v)}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function GoalRail({ goals, mode, setMode }: { goals: ExplorerGoal[]; mode: number; setMode: (m: number) => void }) {
  const tabs = [{ id: 0, title: "SDG Index", color: "var(--color-primary)" }, ...goals];
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  return (
    <div className="mt-5" data-noprint>
      <div className="scroll-x rail-fade -mx-4 px-4 sm:mx-0 sm:px-0">
        <div role="tablist" aria-label="Colour the map by" className="flex min-w-max gap-[3px]">
          {tabs.map((g, i) => {
            const sel = g.id === mode;
            return (
              <button
                key={g.id}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                role="tab"
                aria-selected={sel}
                tabIndex={sel ? 0 : -1}
                title={g.id ? `Goal ${g.id}: ${g.title}` : g.title}
                onClick={() => setMode(g.id)}
                onKeyDown={(e) => {
                  const k = e.key;
                  if (k !== "ArrowRight" && k !== "ArrowLeft" && k !== "Home" && k !== "End") return;
                  e.preventDefault();
                  const n = k === "Home" ? 0 : k === "End" ? tabs.length - 1 : (i + (k === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
                  setMode(tabs[n].id);
                  refs.current[n]?.focus();
                }}
                className={`group relative flex h-11 shrink-0 items-center justify-center transition-colors duration-150 ${
                  g.id === 0 ? "min-w-[96px] px-3" : "w-11"
                } ${sel ? "z-10 outline outline-[3px] -outline-offset-[3px] outline-ink" : "opacity-90 hover:opacity-100"}`}
                style={{ background: g.color, color: g.id ? onColor(g.color) : "#fff" }}
              >
                <span className={`${g.id ? "num text-label font-semibold" : "text-label"}`}>{g.id ? g.id : "SDG Index"}</span>
                <span className="sr-only">{g.id ? `: ${g.title}` : ""}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function UnitRows({
  buckets,
  byIso,
  focus,
  accent,
  onHover,
  onSelect,
  total,
  ratings,
}: {
  buckets: ReturnType<typeof buildBuckets>;
  byIso: Map<string, ExplorerCountry>;
  focus: string | null;
  accent: string;
  onHover: (iso: string | null) => void;
  onSelect: (iso: string | null) => void;
  total: number;
  ratings: boolean;
}) {
  const rows = buckets.filter((b) => b.members.length > 0);
  return (
    <div className="mt-8 border-t border-rule pt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-h3 font-semibold">Every country, counted</h2>
        <p className="text-caption text-ink-muted">
          One square is one country, {total} UN member states.{" "}
          <Link href="/rankings/" className="underline hover:text-ink">
            Same data as a table
          </Link>
        </p>
      </div>
      <div
        className="mt-4 grid gap-y-3"
        onMouseLeave={() => onHover(null)}
        style={{ ["--accent" as string]: accent }}
      >
        {rows.map((b) => (
          <div key={b.key} className="grid grid-cols-1 items-start gap-x-6 gap-y-1.5 sm:grid-cols-[200px_minmax(0,1fr)]">
            <div className="flex items-baseline justify-between gap-3 text-body-sm sm:block">
              <span>{b.label}</span>
              <span className="num text-caption text-ink-muted sm:ml-2">{b.members.length}</span>
            </div>
            <ul className="flex flex-wrap gap-[2px]" aria-label={`${b.label}: ${b.members.length} countries`}>
              {b.members.map((m) => {
                const c = byIso.get(m.iso3)!;
                const on = focus === m.iso3;
                return (
                  <li key={m.iso3}>
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={`${c.name}${m.value != null ? `, ${m.value.toFixed(1)}` : ""}`}
                      title={`${c.name}${m.value != null ? `: ${m.value.toFixed(1)}` : ""}`}
                      onMouseEnter={() => onHover(m.iso3)}
                      onFocus={() => onHover(m.iso3)}
                      onBlur={() => onHover(null)}
                      onClick={() => onSelect(m.iso3)}
                      className="block h-[11px] w-[11px] transition-transform duration-150 sm:h-3 sm:w-3"
                      style={{
                        background: b.key === "na" ? "var(--color-land-empty)" : b.color,
                        outline: on ? "2px solid var(--color-ink)" : undefined,
                        outlineOffset: 1,
                        transform: on ? "scale(1.25)" : undefined,
                      }}
                    />
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      {ratings && (
        <p className="mt-4 text-caption text-ink-muted">
          Ratings are the SDR goal dashboard: how far each country is from the 2030 target on that goal.
        </p>
      )}
    </div>
  );
}
