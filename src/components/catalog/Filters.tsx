"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import { SlidersHorizontal, X, Check } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { formatPrice } from "@/lib/format";

export type FilterMeta = {
  categories: { name: string; slug: string }[];
  brands: { name: string; slug: string }[];
  sizes: string[];
  colors: { name: string; hex: string | null }[];
  priceMin: number;
  priceMax: number;
};

export type CurrentFilters = {
  category?: string;
  brand: string[];
  size: string[];
  color: string[];
  sale: boolean;
  minPrice?: number;
  maxPrice?: number;
  q?: string;
  sort?: string;
};

function buildQuery(c: CurrentFilters): string {
  const sp = new URLSearchParams();
  if (c.category) sp.set("category", c.category);
  for (const b of c.brand) sp.append("brand", b);
  for (const s of c.size) sp.append("size", s);
  for (const col of c.color) sp.append("color", col);
  if (c.sale) sp.set("sale", "true");
  if (c.minPrice != null) sp.set("minPrice", String(c.minPrice));
  if (c.maxPrice != null) sp.set("maxPrice", String(c.maxPrice));
  if (c.q) sp.set("q", c.q);
  if (c.sort) sp.set("sort", c.sort);
  // page скидається при зміні фільтрів
  return sp.toString();
}

export function Filters({
  meta,
  current,
}: {
  meta: FilterMeta;
  current: CurrentFilters;
}) {
  const t = useTranslations("Catalog");
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const apply = (next: CurrentFilters) => {
    const qs = buildQuery(next);
    router.push(qs ? `/catalog?${qs}` : "/catalog");
  };

  const toggleArr = (key: "brand" | "size" | "color", value: string) => {
    const arr = current[key];
    const next = arr.includes(value)
      ? arr.filter((v) => v !== value)
      : [...arr, value];
    apply({ ...current, [key]: next });
  };

  const setCategory = (slug?: string) =>
    apply({ ...current, category: slug, size: [] });

  const activeCount =
    current.brand.length +
    current.size.length +
    current.color.length +
    (current.category ? 1 : 0) +
    (current.sale ? 1 : 0) +
    (current.minPrice != null || current.maxPrice != null ? 1 : 0);

  const clearAll = () =>
    apply({ brand: [], size: [], color: [], sale: false, sort: current.sort });

  const panel = (
    <div className="space-y-7">
      {/* Categories */}
      <FilterSection title={t("category")}>
        <div className="space-y-1">
          <FilterRadio
            label={t("all")}
            checked={!current.category}
            onClick={() => setCategory(undefined)}
          />
          {meta.categories.map((c) => (
            <FilterRadio
              key={c.slug}
              label={c.name}
              checked={current.category === c.slug}
              onClick={() => setCategory(c.slug)}
            />
          ))}
        </div>
      </FilterSection>

      {/* Brands */}
      <FilterSection title={t("brand")}>
        <div className="max-h-52 space-y-1 overflow-y-auto pr-1">
          {meta.brands.map((b) => (
            <FilterCheck
              key={b.slug}
              label={b.name}
              checked={current.brand.includes(b.slug)}
              onClick={() => toggleArr("brand", b.slug)}
            />
          ))}
        </div>
      </FilterSection>

      {/* Sizes */}
      {meta.sizes.length > 0 && (
        <FilterSection title={t("size")}>
          <div className="flex flex-wrap gap-2">
            {meta.sizes.map((s) => {
              const active = current.size.includes(s);
              return (
                <button
                  key={s}
                  onClick={() => toggleArr("size", s)}
                  className={`min-w-10 rounded-lg border px-2.5 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border text-foreground hover:border-accent/60"
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </FilterSection>
      )}

      {/* Colors */}
      <FilterSection title={t("color")}>
        <div className="flex flex-wrap gap-2.5">
          {meta.colors.map((c) => {
            const active = current.color.includes(c.name);
            return (
              <button
                key={c.name}
                title={c.name}
                onClick={() => toggleArr("color", c.name)}
                className={`relative h-8 w-8 rounded-full border-2 transition-transform hover:scale-110 ${
                  active ? "border-accent" : "border-border"
                }`}
                style={{ backgroundColor: c.hex ?? "#888" }}
              >
                {active && (
                  <Check
                    size={14}
                    className="absolute inset-0 m-auto text-white mix-blend-difference"
                  />
                )}
              </button>
            );
          })}
        </div>
      </FilterSection>

      {/* Price */}
      <FilterSection title={t("price")}>
        <div className="flex items-center gap-2">
          <input
            type="number"
            aria-label={`${t("price")} min`}
            defaultValue={current.minPrice ?? ""}
            placeholder={String(meta.priceMin)}
            onBlur={(e) =>
              apply({
                ...current,
                minPrice: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-accent"
          />
          <span className="text-muted">—</span>
          <input
            type="number"
            aria-label={`${t("price")} max`}
            defaultValue={current.maxPrice ?? ""}
            placeholder={String(meta.priceMax)}
            onBlur={(e) =>
              apply({
                ...current,
                maxPrice: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-accent"
          />
        </div>
        <p className="mt-2 text-xs text-muted">
          {formatPrice(meta.priceMin)} – {formatPrice(meta.priceMax)}
        </p>
      </FilterSection>

      {/* Sale */}
      <label className="flex cursor-pointer items-center justify-between">
        <span className="text-sm font-medium">{t("onlySale")}</span>
        <button
          aria-label={t("onlySale")}
          aria-pressed={current.sale}
          onClick={() => apply({ ...current, sale: !current.sale })}
          className={`relative h-6 w-11 rounded-full transition-colors ${
            current.sale ? "bg-accent" : "bg-surface-2"
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
              current.sale ? "translate-x-5" : "translate-x-0.5"
            }`}
          />
        </button>
      </label>

      {activeCount > 0 && (
        <button
          onClick={clearAll}
          className="w-full rounded-full border border-border py-2.5 text-sm font-medium text-muted transition-colors hover:border-accent hover:text-accent"
        >
          {t("clearAll")}
        </button>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-28">{panel}</div>
      </aside>

      {/* Mobile trigger */}
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium lg:hidden"
      >
        <SlidersHorizontal size={16} />
        {t("filters")}
        {activeCount > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-xs font-bold text-accent-foreground">
            {activeCount}
          </span>
        )}
      </button>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-50 bg-black/60 lg:hidden"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="fixed left-0 top-0 z-50 flex h-full w-80 max-w-[85vw] flex-col bg-surface lg:hidden"
            >
              <div className="flex items-center justify-between border-b border-border p-4">
                <span className="font-display text-lg">{t("filters")}</span>
                <button
                  onClick={() => setOpen(false)}
                  className="rounded-full p-2 text-muted hover:bg-surface-2"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">{panel}</div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function FilterSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-foreground">
        {title}
      </h3>
      {children}
    </div>
  );
}

type FilterOptionProps = {
  label: string;
  checked: boolean;
  onClick: () => void;
};

function FilterRadio({ label, checked, onClick }: FilterOptionProps) {
  return (
    <button
      onClick={onClick}
      className={`block w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${
        checked
          ? "bg-surface-2 font-medium text-accent"
          : "text-muted hover:bg-surface-2 hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function FilterCheck({ label, checked, onClick }: FilterOptionProps) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-sm text-foreground transition-colors hover:bg-surface-2"
    >
      <span
        className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
          checked ? "border-accent bg-accent" : "border-border"
        }`}
      >
        {checked && <Check size={12} className="text-accent-foreground" />}
      </span>
      {label}
    </button>
  );
}
