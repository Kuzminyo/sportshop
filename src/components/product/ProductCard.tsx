"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { Star } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/lib/format";
import type { CatalogProduct } from "@/lib/products";
import { WishlistButton } from "@/components/wishlist/WishlistButton";

export function ProductCard({
  product,
  index = 0,
}: {
  product: CatalogProduct;
  index?: number;
}) {
  const t = useTranslations("Product");
  const discount =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round((1 - product.price / product.oldPrice) * 100)
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.03, 0.3) }}
    >
      <Link
        href={`/product/${product.slug}`}
        className="group block overflow-hidden rounded-2xl border border-border bg-surface transition-colors hover:border-accent/50"
      >
        {/* Image */}
        <div className="relative aspect-square overflow-hidden bg-surface-2">
          {product.image ? (
            <Image
              src={product.image}
              alt={product.name}
              fill
              sizes="(max-width: 768px) 50vw, 25vw"
              className="object-cover transition-transform duration-500 group-hover:scale-110"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-6xl">
              👟
            </div>
          )}

          {/* Badges */}
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {discount > 0 && (
              <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground">
                −{discount}%
              </span>
            )}
            {!product.inStock && (
              <span className="rounded-full bg-surface/90 px-2.5 py-1 text-xs font-semibold text-muted backdrop-blur">
                {t("outOfStock")}
              </span>
            )}
          </div>

          {/* Wishlist heart */}
          <div className="absolute right-3 top-3 opacity-0 transition-opacity group-hover:opacity-100">
            <WishlistButton
              item={{
                productId: product.id,
                slug: product.slug,
                name: product.name,
                brand: product.brand,
                image: product.image,
                price: product.price,
                oldPrice: product.oldPrice,
                onSale: product.onSale,
                rating: product.rating,
                reviewCount: product.reviewCount,
              }}
            />
          </div>
        </div>

        {/* Info */}
        <div className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">
              {product.brand}
            </span>
            {product.reviewCount > 0 && (
              <span className="flex items-center gap-1 text-xs text-muted">
                <Star size={12} className="fill-accent text-accent" />
                {product.rating.toFixed(1)}
              </span>
            )}
          </div>

          <h3 className="mt-1 line-clamp-1 text-sm font-medium text-foreground">
            {product.name}
          </h3>

          {/* Colors */}
          {product.colors.length > 0 && (
            <div className="mt-2 flex items-center gap-1">
              {product.colors.slice(0, 5).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  className="h-3.5 w-3.5 rounded-full border border-border"
                  style={{ backgroundColor: c.hex ?? "#888" }}
                />
              ))}
              {product.colors.length > 5 && (
                <span className="text-xs text-muted">
                  +{product.colors.length - 5}
                </span>
              )}
            </div>
          )}

          {/* Price */}
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-lg text-foreground">
              {formatPrice(product.price)}
            </span>
            {product.oldPrice && product.oldPrice > product.price && (
              <span className="text-sm text-muted line-through">
                {formatPrice(product.oldPrice)}
              </span>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
