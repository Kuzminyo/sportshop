"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { ArrowUpRight, Flame, Package, Tag } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { BrandSummary } from "@/lib/brands";

const EASE = [0.22, 1, 0.36, 1] as const;

export function BrandsView({
  brands,
  stats,
}: {
  brands: BrandSummary[];
  stats: { brandsCount: number; productsCount: number; saleCount: number };
}) {
  const t = useTranslations("Brands");
  const [filter, setFilter] = useState<"all" | "popular">("all");

  const visible =
    filter === "popular" ? brands.slice(0, Math.min(6, brands.length)) : brands;

  return (
    <div>
      {/* Hero */}
      <section className="relative mb-12 overflow-hidden rounded-3xl border border-border bg-surface px-6 py-12 sm:px-12 sm:py-16">
        {/* Background blur */}
        <div className="absolute -top-32 -right-32 h-64 w-64 rounded-full bg-accent/15 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />

        <div className="relative">
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
            — {t("subtitle")}
          </span>
          <h1 className="font-display mt-3 max-w-3xl text-5xl leading-none sm:text-7xl">
            {t("title")}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-muted">{t("lead")}</p>

          {/* Stats */}
          <dl className="mt-8 flex flex-wrap gap-6">
            <Stat
              icon={Package}
              value={stats.brandsCount}
              label={t("statBrands")}
            />
            <Stat
              icon={Tag}
              value={stats.productsCount}
              label={t("statProducts")}
            />
            <Stat
              icon={Flame}
              value={stats.saleCount}
              label={t("statSale")}
              accent
            />
          </dl>
        </div>
      </section>

      {/* Filter tabs */}
      <div className="mb-6 flex items-center gap-2">
        <FilterTab
          active={filter === "all"}
          onClick={() => setFilter("all")}
          label={t("all")}
          count={brands.length}
        />
        <FilterTab
          active={filter === "popular"}
          onClick={() => setFilter("popular")}
          label={t("popular")}
        />
      </div>

      {/* Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((b, i) => (
          <motion.div
            key={b.id}
            layout
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: i * 0.04, ease: EASE }}
          >
            <BrandCard brand={b} t={t} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function Stat({
  icon: Icon,
  value,
  label,
  accent,
}: {
  icon: typeof Package;
  value: number;
  label: string;
  accent?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-xl ${
          accent
            ? "bg-accent text-accent-foreground"
            : "bg-surface-2 text-foreground"
        }`}
      >
        <Icon size={18} />
      </span>
      <div>
        <dt className="text-xs uppercase tracking-wider text-muted">{label}</dt>
        <dd className="font-display text-2xl leading-none">
          {value.toLocaleString("uk-UA")}
        </dd>
      </div>
    </div>
  );
}

function FilterTab({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count?: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-colors ${
        active
          ? "bg-foreground text-background"
          : "bg-surface text-muted hover:bg-surface-2 hover:text-foreground"
      }`}
    >
      {label}
      {count !== undefined && (
        <span
          className={`rounded-full px-1.5 text-[10px] font-bold ${
            active
              ? "bg-background/15 text-background"
              : "bg-surface-2 text-muted"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

function BrandCard({
  brand,
  t,
}: {
  brand: BrandSummary;
  t: ReturnType<typeof useTranslations>;
}) {
  return (
    <Link
      href={`/catalog?brand=${brand.slug}`}
      className="group relative block overflow-hidden rounded-3xl border border-border bg-surface transition-all hover:border-accent/40"
    >
      {/* Background images mosaic */}
      <div className="relative aspect-[16/10] overflow-hidden bg-zinc-900">
        {brand.previewImages.length > 0 ? (
          <div className="absolute inset-0 grid grid-cols-2 gap-px">
            {brand.previewImages.slice(0, 4).map((src, i) => (
              <div
                key={i}
                className="relative overflow-hidden bg-zinc-100"
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 200px, (min-width: 640px) 25vw, 50vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-110"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center text-muted">
            <Package size={32} />
          </div>
        )}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/60 to-transparent" />

        {/* Sale badge */}
        {brand.saleCount > 0 && (
          <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent-foreground">
            <Flame size={12} strokeWidth={2.5} />
            {t("onSale", { n: brand.saleCount })}
          </div>
        )}

        {/* Brand name overlay */}
        <div className="absolute inset-x-0 bottom-0 p-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h3 className="font-display text-3xl leading-tight">
                {brand.name}
              </h3>
              <p className="mt-1 text-xs text-muted">
                {t("products", { count: brand.productCount })}
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground text-background transition-all group-hover:bg-accent group-hover:text-accent-foreground group-hover:rotate-45">
              <ArrowUpRight size={20} />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
