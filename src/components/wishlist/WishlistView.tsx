"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Trash2, ArrowRight, Star } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useWishlist } from "@/store/wishlist";
import { formatPrice } from "@/lib/format";

const EASE = [0.22, 1, 0.36, 1] as const;

export function WishlistView() {
  const t = useTranslations("Wishlist");
  const items = useWishlist((s) => s.items);
  const remove = useWishlist((s) => s.remove);
  const clear = useWishlist((s) => s.clear);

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
    return <Empty />;
  }

  return (
    <div>
      {/* Heading */}
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
            — {t("subtitle")}
          </span>
          <h1 className="font-display mt-3 text-5xl leading-none sm:text-6xl">
            {t("title")}
          </h1>
          <p className="mt-3 text-sm text-muted">
            {t("items", { count: items.length })}
          </p>
        </div>
        <button
          onClick={clear}
          className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-medium text-muted transition-colors hover:border-red-400/50 hover:text-red-400"
        >
          <Trash2 size={16} /> {t("clearAll")}
        </button>
      </div>

      {/* Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <AnimatePresence initial={false}>
          {items.map((item, i) => {
            const discount =
              item.oldPrice && item.oldPrice > item.price
                ? Math.round((1 - item.price / item.oldPrice) * 100)
                : 0;

            return (
              <motion.div
                key={item.productId}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{
                  duration: 0.4,
                  delay: Math.min(i * 0.03, 0.25),
                  ease: EASE,
                }}
              >
                <article className="group relative overflow-hidden rounded-2xl border border-border bg-surface transition-colors hover:border-accent/40">
                  <Link
                    href={`/product/${item.slug}`}
                    className="block"
                  >
                    {/* Image */}
                    <div className="relative aspect-square overflow-hidden bg-zinc-100">
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="(max-width: 768px) 50vw, 25vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-6xl">
                          👟
                        </div>
                      )}
                      {/* Badge */}
                      {discount > 0 && (
                        <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground">
                          −{discount}%
                        </span>
                      )}
                    </div>

                    {/* Info */}
                    <div className="p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                          {item.brand}
                        </span>
                        {item.reviewCount > 0 && (
                          <span className="flex items-center gap-1 text-xs text-muted">
                            <Star
                              size={12}
                              className="fill-accent text-accent"
                            />
                            {item.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 line-clamp-1 text-sm font-medium">
                        {item.name}
                      </h3>
                      <div className="mt-3 flex items-baseline gap-2">
                        <span className="font-display text-lg">
                          {formatPrice(item.price)}
                        </span>
                        {item.oldPrice && item.oldPrice > item.price && (
                          <span className="text-sm text-muted line-through">
                            {formatPrice(item.oldPrice)}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>

                  {/* Remove */}
                  <button
                    onClick={() => remove(item.productId)}
                    aria-label={t("remove")}
                    className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-background/80 text-red-400 opacity-0 backdrop-blur transition-all hover:scale-110 group-hover:opacity-100"
                  >
                    <Trash2 size={16} />
                  </button>
                </article>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Empty() {
  const t = useTranslations("Wishlist");
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="flex min-h-[60vh] flex-col items-center justify-center text-center"
    >
      <div className="relative">
        <div className="absolute inset-0 -z-10 blur-3xl">
          <div className="mx-auto h-48 w-48 rounded-full bg-red-500/20" />
        </div>
        <span className="flex h-24 w-24 items-center justify-center rounded-3xl bg-surface text-red-400">
          <Heart size={40} strokeWidth={1.5} />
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
