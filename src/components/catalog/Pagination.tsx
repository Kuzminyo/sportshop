"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";

function pageList(page: number, total: number): (number | "…")[] {
  const out: (number | "…")[] = [];
  const add = (n: number) => out.push(n);
  const range = (a: number, b: number) => {
    for (let i = a; i <= b; i++) add(i);
  };
  if (total <= 7) {
    range(1, total);
    return out;
  }
  add(1);
  if (page > 3) out.push("…");
  range(Math.max(2, page - 1), Math.min(total - 1, page + 1));
  if (page < total - 2) out.push("…");
  add(total);
  return out;
}

export function Pagination({
  page,
  pageCount,
  baseQuery,
}: {
  page: number;
  pageCount: number;
  baseQuery: string;
}) {
  if (pageCount <= 1) return null;

  const href = (n: number) => {
    const sp = new URLSearchParams(baseQuery);
    if (n > 1) sp.set("page", String(n));
    else sp.delete("page");
    const qs = sp.toString();
    return qs ? `/catalog?${qs}` : "/catalog";
  };

  const items = pageList(page, pageCount);

  return (
    <nav className="mt-12 flex items-center justify-center gap-1.5">
      <Link
        href={href(Math.max(1, page - 1))}
        aria-disabled={page === 1}
        className={`flex h-10 w-10 items-center justify-center rounded-lg border border-border transition-colors hover:border-accent ${
          page === 1 ? "pointer-events-none opacity-40" : ""
        }`}
      >
        <ChevronLeft size={18} />
      </Link>

      {items.map((it, i) =>
        it === "…" ? (
          <span key={`e${i}`} className="px-2 text-muted">
            …
          </span>
        ) : (
          <Link
            key={it}
            href={href(it)}
            className={`flex h-10 min-w-10 items-center justify-center rounded-lg border px-2 text-sm font-medium transition-colors ${
              it === page
                ? "border-accent bg-accent text-accent-foreground"
                : "border-border hover:border-accent"
            }`}
          >
            {it}
          </Link>
        )
      )}

      <Link
        href={href(Math.min(pageCount, page + 1))}
        aria-disabled={page === pageCount}
        className={`flex h-10 w-10 items-center justify-center rounded-lg border border-border transition-colors hover:border-accent ${
          page === pageCount ? "pointer-events-none opacity-40" : ""
        }`}
      >
        <ChevronRight size={18} />
      </Link>
    </nav>
  );
}
