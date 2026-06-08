"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations, useLocale } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import {
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Truck,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useCart, type CartItem } from "@/store/cart";

const FREE_SHIPPING_THRESHOLD = 2000;

export function CartView() {
  const t = useTranslations("Cart");
  const locale = useLocale();
  const items = useCart((s) => s.items);
  const removeItem = useCart((s) => s.removeItem);
  const setQuantity = useCart((s) => s.setQuantity);
  const totalItems = useCart((s) => s.totalItems());
  const totalPrice = useCart((s) => s.totalPrice());

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  if (items.length === 0) {
    return <EmptyCart />;
  }

  const shippingFree = totalPrice >= FREE_SHIPPING_THRESHOLD;
  const remainingForFree = FREE_SHIPPING_THRESHOLD - totalPrice;
  const progress = Math.min(
    100,
    (totalPrice / FREE_SHIPPING_THRESHOLD) * 100
  );

  return (
    <div>
      {/* Heading */}
      <div className="mb-10 flex items-end justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
            — {t("summary")}
          </span>
          <h1 className="font-display mt-3 text-5xl leading-none sm:text-6xl">
            {t("title")}
          </h1>
          <p className="mt-3 text-sm text-muted">
            {totalItems} {pluralize(totalItems, locale, t)}
          </p>
        </div>
        <Link
          href="/catalog"
          className="hidden items-center gap-1 text-sm font-medium text-muted transition-colors hover:text-accent sm:flex"
        >
          <ArrowLeft size={16} /> {t("continueShopping")}
        </Link>
      </div>

      {/* Free shipping progress */}
      <div className="mb-8 rounded-2xl border border-border bg-surface p-4">
        <div className="flex items-center gap-3">
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              shippingFree
                ? "bg-accent text-accent-foreground"
                : "bg-surface-2 text-muted"
            }`}
          >
            <Truck size={18} />
          </span>
          <div className="flex-1">
            <p className="text-sm font-medium">
              {shippingFree
                ? t("freeShippingHint")
                : t("freeShippingProgress", {
                    amount: remainingForFree.toLocaleString("uk-UA"),
                  })}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <motion.div
                className="h-full rounded-full bg-accent"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        {/* Items */}
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {items.map((item) => (
              <motion.li
                key={item.variantId}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -40, transition: { duration: 0.25 } }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                <CartRow
                  item={item}
                  onRemove={() => removeItem(item.variantId)}
                  onQty={(q) => setQuantity(item.variantId, q)}
                  t={t}
                />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        {/* Summary */}
        <CartSummary
          subtotal={totalPrice}
          shippingFree={shippingFree}
          t={t}
        />
      </div>
    </div>
  );
}

function CartRow({
  item,
  onRemove,
  onQty,
  t,
}: {
  item: CartItem;
  onRemove: () => void;
  onQty: (q: number) => void;
  t: ReturnType<typeof useTranslations>;
}) {
  return (
    <article className="flex gap-4 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-zinc-700">
      {/* Image */}
      <Link
        href={`/product/${item.slug}`}
        className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-zinc-100 sm:h-32 sm:w-32"
      >
        <Image
          src={item.image}
          alt={item.name}
          fill
          sizes="128px"
          className="object-cover transition-transform duration-500 hover:scale-105"
        />
      </Link>

      {/* Info */}
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-wider text-muted">
                {item.brand}
              </p>
              <Link
                href={`/product/${item.slug}`}
                className="block truncate text-base font-semibold transition-colors hover:text-accent"
              >
                {item.name}
              </Link>
              <p className="mt-1 text-xs text-muted">
                {t("size")}: <span className="text-foreground">{item.size}</span>
                <span className="mx-2 opacity-30">·</span>
                {t("color")}: <span className="text-foreground">{item.color}</span>
              </p>
            </div>

            <button
              onClick={onRemove}
              aria-label={t("remove")}
              className="rounded-lg p-2 text-muted transition-colors hover:bg-surface-2 hover:text-red-400"
            >
              <Trash2 size={16} />
            </button>
          </div>

          {item.maxStock <= 3 && item.maxStock > 0 && (
            <p className="mt-2 inline-flex rounded-full bg-orange-500/10 px-2 py-0.5 text-[11px] font-medium text-orange-400">
              {t("lowStock", { n: item.maxStock })}
            </p>
          )}
        </div>

        {/* Bottom row: quantity + price */}
        <div className="mt-3 flex items-center justify-between gap-3">
          <QuantityStepper
            value={item.quantity}
            max={item.maxStock}
            onChange={onQty}
          />
          <p className="font-display text-xl font-semibold tabular-nums">
            {(item.price * item.quantity).toLocaleString("uk-UA")} ₴
          </p>
        </div>
      </div>
    </article>
  );
}

function QuantityStepper({
  value,
  max,
  onChange,
}: {
  value: number;
  max: number;
  onChange: (q: number) => void;
}) {
  return (
    <div className="flex items-center rounded-full border border-border bg-surface-2">
      <button
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        className="flex h-9 w-9 items-center justify-center rounded-l-full text-muted transition-colors hover:bg-surface hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
        aria-label="−"
      >
        <Minus size={14} />
      </button>
      <span className="min-w-7 text-center text-sm font-semibold tabular-nums">
        {value}
      </span>
      <button
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        className="flex h-9 w-9 items-center justify-center rounded-r-full text-muted transition-colors hover:bg-surface hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
        aria-label="+"
      >
        <Plus size={14} />
      </button>
    </div>
  );
}

function CartSummary({
  subtotal,
  shippingFree,
  t,
}: {
  subtotal: number;
  shippingFree: boolean;
  t: ReturnType<typeof useTranslations>;
}) {
  const total = subtotal; // shipping is calculated at checkout (free if over threshold)

  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-2xl">{t("summary")}</h2>

        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-muted">{t("subtotal")}</dt>
            <dd className="font-semibold tabular-nums">
              {subtotal.toLocaleString("uk-UA")} ₴
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted">{t("shipping")}</dt>
            <dd
              className={`font-semibold tabular-nums ${
                shippingFree ? "text-accent" : "text-muted"
              }`}
            >
              {shippingFree ? t("shippingFree") : t("shippingCalc")}
            </dd>
          </div>
        </dl>

        <div className="my-5 h-px bg-border" />

        <div className="flex items-end justify-between">
          <span className="text-sm uppercase tracking-wider text-muted">
            {t("total")}
          </span>
          <span className="font-display text-3xl font-bold tabular-nums">
            {total.toLocaleString("uk-UA")} ₴
          </span>
        </div>

        <Link
          href="/checkout"
          className="mt-6 flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-4 text-sm font-bold uppercase tracking-wider text-accent-foreground transition-transform hover:scale-[1.02] active:scale-[0.98]"
        >
          {t("checkout")} <ArrowRight size={16} />
        </Link>

        <Link
          href="/catalog"
          className="mt-3 flex items-center justify-center gap-2 rounded-full border border-border px-6 py-3 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground sm:hidden"
        >
          <ArrowLeft size={14} /> {t("continueShopping")}
        </Link>
      </div>
    </aside>
  );
}

function EmptyCart() {
  const t = useTranslations("Cart");
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="flex min-h-[60vh] flex-col items-center justify-center text-center"
    >
      <div className="relative">
        <div className="absolute inset-0 -z-10 blur-3xl">
          <div className="mx-auto h-48 w-48 rounded-full bg-accent/20" />
        </div>
        <span className="flex h-24 w-24 items-center justify-center rounded-3xl bg-surface text-muted">
          <ShoppingBag size={40} strokeWidth={1.5} />
        </span>
      </div>
      <h1 className="font-display mt-8 text-4xl sm:text-5xl">{t("empty")}</h1>
      <p className="mt-3 max-w-md text-base text-muted">{t("emptyText")}</p>
      <Link
        href="/catalog"
        className="mt-8 inline-flex items-center gap-2 rounded-full bg-accent px-7 py-4 text-sm font-bold uppercase tracking-wider text-accent-foreground transition-transform hover:scale-[1.03] active:scale-[0.97]"
      >
        {t("goShopping")} <ArrowRight size={16} />
      </Link>
    </motion.div>
  );
}

function pluralize(
  n: number,
  locale: string,
  t: ReturnType<typeof useTranslations<"Cart">>
) {
  if (locale === "uk") {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return t("item");
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14))
      return t("items");
    return t("itemsMany");
  }
  return n === 1 ? t("item") : t("items");
}
