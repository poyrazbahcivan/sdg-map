"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useIsMac } from "@/lib/use-search";
import { onColor } from "@/lib/format";

export interface SearchCountry {
  iso3: string;
  iso2: string;
  name: string;
  rank: number | null;
  region: string;
}
export interface SearchGoal {
  id: number;
  title: string;
  color: string;
}

type Item =
  | { kind: "country"; key: string; label: string; sub: string; href: string; iso2: string }
  | { kind: "goal"; key: string; label: string; sub: string; href: string; color: string; id: number };

function fold(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export default function SearchDialog({ countries, goals }: { countries: SearchCountry[]; goals: SearchGoal[] }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const mac = useIsMac();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      } else if (e.key === "/" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function open() {
    if (!dialog.current?.open) {
      dialog.current?.showModal();
      setQ("");
      setActive(0);
      requestAnimationFrame(() => input.current?.focus());
    }
  }
  function close() {
    dialog.current?.close();
  }

  const items: Item[] = useMemo(() => {
    const f = fold(q.trim());
    const cs: Item[] = countries
      .filter((c) => !f || fold(c.name).includes(f) || c.iso3.toLowerCase() === f)
      .sort((a, b) => {
        if (!f) return (a.rank ?? 999) - (b.rank ?? 999);
        const as = fold(a.name).startsWith(f) ? 0 : 1;
        const bs = fold(b.name).startsWith(f) ? 0 : 1;
        return as - bs || a.name.localeCompare(b.name);
      })
      .slice(0, f ? 8 : 6)
      .map((c) => ({
        kind: "country",
        key: c.iso3,
        label: c.name,
        sub: c.rank ? `Rank ${c.rank}` : "Not ranked",
        href: `/country/${c.iso3.toLowerCase()}/`,
        iso2: c.iso2,
      }));
    const gs: Item[] = goals
      .filter((g) => !f || fold(g.title).includes(f) || String(g.id) === f || `goal ${g.id}` === f || `sdg ${g.id}` === f)
      .slice(0, f ? 5 : 0)
      .map((g) => ({ kind: "goal", key: `g${g.id}`, label: g.title, sub: `Goal ${g.id}`, href: `/goals/${g.id}/`, color: g.color, id: g.id }));
    return [...cs, ...gs];
  }, [q, countries, goals]);

  function go(item: Item | undefined) {
    if (!item) return;
    close();
    router.push(item.href);
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="group inline-flex h-9 items-center gap-2 rounded-full border border-rule bg-paper pl-3 pr-2 text-label text-ink-muted transition-colors duration-150 hover:border-ink/40 hover:text-ink"
        aria-haspopup="dialog"
      >
        <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M11 11l3.5 3.5" stroke="currentColor" strokeWidth="1.6" />
        </svg>
        <span className="hidden sm:inline">Find a country</span>
        <span className="sr-only sm:hidden">Find a country</span>
        <kbd className="num ml-1 hidden rounded-sm border border-rule px-1.5 text-micro text-ink-muted sm:inline">
          {mac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>

      <dialog
        ref={dialog}
        aria-label="Search countries and goals"
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
        className="m-0 mx-auto mt-[12vh] w-[min(560px,calc(100vw-24px))] max-w-none rounded-md border border-rule bg-paper p-0 text-ink shadow-[0_18px_48px_-12px_rgba(21,23,26,0.28)] backdrop:bg-ink/25"
      >
        <div className="flex items-center gap-3 border-b border-rule px-4">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0 text-ink-muted">
            <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M11 11l3.5 3.5" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          <input
            ref={input}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, items.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                go(items[active]);
              }
            }}
            placeholder="Country or goal"
            className="h-14 w-full bg-transparent text-body outline-none placeholder:text-ink-muted"
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-activedescendant={items[active] ? `sr-${items[active].key}` : undefined}
            autoComplete="off"
            spellCheck={false}
          />
          <button type="button" onClick={close} className="num rounded-sm border border-rule px-1.5 text-micro text-ink-muted hover:text-ink">
            Esc
          </button>
        </div>
        <ul id="search-results" role="listbox" className="max-h-[60vh] overflow-y-auto p-2">
          {items.length === 0 && <li className="px-3 py-6 text-center text-body-sm text-ink-muted">No country or goal matches “{q}”.</li>}
          {items.map((it, i) => (
            <li
              key={it.key}
              id={`sr-${it.key}`}
              role="option"
              aria-selected={i === active}
              onMouseMove={() => setActive(i)}
              onClick={() => go(it)}
              className={`flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 ${i === active ? "bg-primary-soft" : ""}`}
            >
              {it.kind === "country" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/flags/${it.iso2}.svg`} alt="" width={24} height={18} className="h-[18px] w-6 shrink-0 object-cover ring-1 ring-rule" />
              ) : (
                <span aria-hidden="true" className="num flex h-[18px] w-6 shrink-0 items-center justify-center text-micro font-semibold" style={{ background: it.color, color: onColor(it.color) }}>
                  {it.id}
                </span>
              )}
              <span className="flex-1 text-body-sm">{it.label}</span>
              <span className="text-caption text-ink-muted">{it.sub}</span>
            </li>
          ))}
        </ul>
      </dialog>
    </>
  );
}
