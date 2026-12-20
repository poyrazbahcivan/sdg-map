"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import Logo from "./Logo";
import SearchDialog, { type SearchCountry, type SearchGoal } from "./SearchDialog";

const NAV = [
  { href: "/rankings/", label: "Rankings" },
  { href: "/goals/", label: "Goals" },
  { href: "/compare/", label: "Compare" },
  { href: "/methodology/", label: "Methodology" },
  { href: "/data/", label: "Data" },
];

export default function SiteHeader({ countries, goals }: { countries: SearchCountry[]; goals: SearchGoal[] }) {
  const pathname = usePathname() || "/";
  const [menu, setMenu] = useState(false);

  return (
    <header data-site className="sticky top-0 z-30 border-b border-rule bg-paper/95 backdrop-blur-[2px]">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-medium tracking-[-0.01em]" aria-label="SDG Map, home">
          <Logo />
          <span className="text-body">SDG Map</span>
        </Link>

        <nav aria-label="Main" className="ml-6 hidden md:block">
          <ul className="flex items-center gap-1">
            {NAV.map((n) => {
              const active = pathname.startsWith(n.href);
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-full px-3 py-1.5 text-label transition-colors duration-150 ${
                      active ? "bg-primary-soft text-primary" : "text-ink-muted hover:bg-panel hover:text-ink"
                    }`}
                  >
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <SearchDialog countries={countries} goals={goals} />
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-panel md:hidden"
            aria-expanded={menu}
            aria-controls="mobile-nav"
            aria-label={menu ? "Close menu" : "Open menu"}
            onClick={() => setMenu((m) => !m)}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              {menu ? (
                <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.6" />
              ) : (
                <path d="M2 5h14M2 9h14M2 13h14" stroke="currentColor" strokeWidth="1.6" />
              )}
            </svg>
          </button>
        </div>
      </div>
      {menu && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-rule md:hidden">
          <ul className="mx-auto grid max-w-[1440px] grid-cols-2 gap-1 px-4 py-3">
            {NAV.concat([{ href: "/about/", label: "About" }]).map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  onClick={() => setMenu(false)}
                  aria-current={pathname.startsWith(n.href) ? "page" : undefined}
                  className="block rounded-md px-3 py-2.5 text-body-sm hover:bg-panel aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary"
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
