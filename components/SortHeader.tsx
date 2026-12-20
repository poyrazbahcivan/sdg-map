"use client";

export interface Sort {
  key: string;
  dir: "asc" | "desc";
}

export default function SortHeader({
  k,
  label,
  sort,
  setSort,
  align = "left",
  className = "",
  defaultDir = "desc",
}: {
  k: string;
  label: string;
  sort: Sort;
  setSort: (s: Sort) => void;
  align?: "left" | "right";
  className?: string;
  defaultDir?: "asc" | "desc";
}) {
  const active = sort.key === k;
  return (
    <th
      scope="col"
      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
      className={`py-0 font-normal ${align === "right" ? "pr-3 text-right" : "pl-3 pr-3 text-left"} ${className}`}
    >
      <button
        type="button"
        onClick={() => setSort({ key: k, dir: active ? (sort.dir === "asc" ? "desc" : "asc") : k === "name" ? "asc" : defaultDir })}
        className={`inline-flex h-9 items-center gap-1 hover:text-ink ${active ? "text-ink" : ""}`}
      >
        {label}
        <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true" className={active ? "" : "opacity-30"}>
          {active && sort.dir === "asc" ? <path d="M5 2l4 6H1z" fill="currentColor" /> : <path d="M5 8L1 2h8z" fill="currentColor" />}
        </svg>
      </button>
    </th>
  );
}
