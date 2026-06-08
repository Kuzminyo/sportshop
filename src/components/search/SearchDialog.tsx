"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Loader2,
  Package,
  Search as SearchIcon,
  Tag,
  X,
} from "lucide-react";
import { useRouter } from "@/i18n/navigation";

type SearchResults = {
  products: {
    id: string;
    name: string;
    slug: string;
    brand: string;
    price: number;
    oldPrice: number | null;
    onSale: boolean;
    image: string | null;
  }[];
  brands: { name: string; slug: string }[];
  categories: { name: string; slug: string }[];
};

const POPULAR = [
  { label: "Nike", q: "nike" },
  { label: "Adidas Samba", q: "samba" },
  { label: "Кросівки на знижці", q: "sale" },
  { label: "Бігові", q: "running" },
];

export function SearchDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("Search");
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);

  // Focus + lock body scroll while open
  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 100);
      document.body.style.overflow = "hidden";
      return () => {
        window.clearTimeout(id);
        document.body.style.overflow = "";
      };
    }
  }, [open]);

  // Escape closes
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Debounced fetch
  useEffect(() => {
    if (!open) return;
    const trimmed = q.trim();
    if (trimmed.length < 2) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const ctrl = new AbortController();
    const id = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}`,
          { signal: ctrl.signal },
        );
        if (!res.ok) throw new Error("search failed");
        const data = (await res.json()) as SearchResults;
        setResults(data);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setResults(null);
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => {
      window.clearTimeout(id);
      ctrl.abort();
    };
  }, [q, open]);

  function navigateTo(href: string) {
    onClose();
    setQ("");
    router.push(href);
  }

  function submitFull(e: React.FormEvent) {
    e.preventDefault();
    if (q.trim().length < 2) return;
    navigateTo(`/catalog?q=${encodeURIComponent(q.trim())}`);
  }

  const hasQuery = q.trim().length >= 2;
  const isEmpty =
    hasQuery &&
    !loading &&
    results &&
    results.products.length === 0 &&
    results.brands.length === 0 &&
    results.categories.length === 0;

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm"
          />

          {/* Panel */}
          <motion.div
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 top-0 z-[70] flex justify-center px-4 pt-6 sm:pt-16"
          >
            <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-border bg-surface shadow-2xl">
              {/* Input */}
              <form
                onSubmit={submitFull}
                className="flex items-center gap-3 border-b border-border px-5 py-4"
              >
                {loading ? (
                  <Loader2
                    size={20}
                    className="shrink-0 animate-spin text-accent"
                  />
                ) : (
                  <SearchIcon size={20} className="shrink-0 text-muted" />
                )}
                <input
                  ref={inputRef}
                  type="search"
                  aria-label={t("placeholder")}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t("placeholder")}
                  className="flex-1 bg-transparent text-base outline-none placeholder:text-muted/70"
                />
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t("close")}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
                >
                  <X size={16} />
                </button>
              </form>

              {/* Body */}
              <div className="max-h-[70vh] overflow-y-auto px-2 py-3">
                {!hasQuery && (
                  <div className="px-3 pb-2">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
                      {t("popular")}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {POPULAR.map((p) => (
                        <button
                          key={p.q}
                          onClick={() => setQ(p.q)}
                          className="rounded-full border border-border bg-background px-4 py-2 text-sm text-muted transition-colors hover:border-accent/40 hover:text-foreground"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {isEmpty && (
                  <div className="px-3 py-12 text-center">
                    <p className="font-display text-xl">{t("noResults")}</p>
                    <p className="mt-1 text-sm text-muted">
                      {t("noResultsHint")}
                    </p>
                  </div>
                )}

                {hasQuery && results && (
                  <div className="space-y-1">
                    {results.brands.length > 0 && (
                      <Section title={t("brands")}>
                        {results.brands.map((b) => (
                          <ResultRow
                            key={`b-${b.slug}`}
                            icon={<Tag size={16} />}
                            label={b.name}
                            hint={t("brands")}
                            onClick={() =>
                              navigateTo(`/catalog?brand=${b.slug}`)
                            }
                          />
                        ))}
                      </Section>
                    )}

                    {results.categories.length > 0 && (
                      <Section title={t("categories")}>
                        {results.categories.map((c) => (
                          <ResultRow
                            key={`c-${c.slug}`}
                            icon={<Package size={16} />}
                            label={c.name}
                            hint={t("categories")}
                            onClick={() =>
                              navigateTo(`/catalog?category=${c.slug}`)
                            }
                          />
                        ))}
                      </Section>
                    )}

                    {results.products.length > 0 && (
                      <Section title={t("products")}>
                        <div className="grid grid-cols-1 gap-1">
                          {results.products.map((p) => (
                            <button
                              key={p.id}
                              onClick={() =>
                                navigateTo(`/product/${p.slug}`)
                              }
                              className="flex items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface-2"
                            >
                              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                                {p.image && (
                                  <Image
                                    src={p.image}
                                    alt={p.name}
                                    fill
                                    sizes="56px"
                                    className="object-cover"
                                  />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-[10px] uppercase tracking-wider text-muted">
                                  {p.brand}
                                </p>
                                <p className="truncate text-sm font-medium">
                                  {p.name}
                                </p>
                              </div>
                              <div className="shrink-0 text-right">
                                <p className="font-display text-sm font-semibold tabular-nums">
                                  {p.price.toLocaleString("uk-UA")} ₴
                                </p>
                                {p.oldPrice && p.oldPrice > p.price && (
                                  <p className="text-[11px] text-muted line-through">
                                    {p.oldPrice.toLocaleString("uk-UA")} ₴
                                  </p>
                                )}
                              </div>
                            </button>
                          ))}
                        </div>
                      </Section>
                    )}

                    {/* View all CTA */}
                    {(results.products.length > 0 ||
                      results.brands.length > 0 ||
                      results.categories.length > 0) && (
                      <button
                        onClick={() =>
                          navigateTo(`/catalog?q=${encodeURIComponent(q)}`)
                        }
                        className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 py-3 text-sm font-medium text-muted transition-colors hover:border-accent/40 hover:text-foreground"
                      >
                        {t("viewAll")} <ArrowRight size={14} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-1">
      <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
        {title}
      </p>
      {children}
    </section>
  );
}

function ResultRow({
  icon,
  label,
  hint,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-surface-2"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-2 text-muted">
        {icon}
      </span>
      <span className="flex-1 truncate text-sm font-medium">{label}</span>
      <span className="text-xs text-muted">{hint}</span>
      <ArrowRight size={14} className="text-muted" />
    </button>
  );
}
