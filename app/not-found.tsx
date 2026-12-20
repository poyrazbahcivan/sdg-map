import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-24 sm:px-6">
      <p className="num text-caption text-ink-muted">404</p>
      <h1 className="mt-2 text-h1 font-medium">This page is not on the map</h1>
      <p className="mt-4 text-body text-ink-muted">The address may be mistyped, or the page may have moved in the rebuild.</p>
      <div className="mt-8 flex flex-wrap gap-2">
        <Link href="/" className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-label text-on-primary hover:bg-ink">
          Back to the world map
        </Link>
        <Link href="/rankings/" className="inline-flex h-10 items-center rounded-full border border-rule px-5 text-label hover:border-ink/40">
          All countries
        </Link>
      </div>
    </div>
  );
}
