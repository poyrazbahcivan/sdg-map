import Link from "next/link";
import type { Meta } from "@/lib/types";
import Logo from "./Logo";

export default function SiteFooter({ meta }: { meta: Meta }) {
  return (
    <footer data-site className="mt-24 border-t border-rule bg-panel">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-md">
          <div className="flex items-center gap-2.5 font-medium">
            <Logo />
            SDG Map
          </div>
          <p className="mt-4 text-body-sm text-ink-muted">
            Data: {meta.title}, {meta.publisher}. Licensed{" "}
            <a className="underline hover:text-ink" href={meta.licenseUrl} rel="license noopener" target="_blank">
              {meta.license}
            </a>
            . Shown as published, for non-commercial use.
          </p>
          <p className="mt-3 text-caption text-ink-muted">
            Country shapes: Natural Earth. Flags: flag-icons. Data built {meta.built}.
          </p>
        </div>
        <nav aria-label="Explore" className="text-body-sm">
          <ul className="space-y-2">
            <li><Link className="hover:underline" href="/">World map</Link></li>
            <li><Link className="hover:underline" href="/rankings/">Rankings</Link></li>
            <li><Link className="hover:underline" href="/goals/">The 17 goals</Link></li>
            <li><Link className="hover:underline" href="/compare/">Compare countries</Link></li>
          </ul>
        </nav>
        <nav aria-label="About" className="text-body-sm">
          <ul className="space-y-2">
            <li><Link className="hover:underline" href="/methodology/">Methodology</Link></li>
            <li><Link className="hover:underline" href="/data/">Open data and API</Link></li>
            <li><Link className="hover:underline" href="/about/">About this project</Link></li>
            <li>
              <a className="hover:underline" href={meta.sourceUrl} target="_blank" rel="noopener">
                SDSN dashboards
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
