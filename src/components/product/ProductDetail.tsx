"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { Check, ShoppingBag, Star, Truck, RotateCcw, Shield } from "lucide-react";
import { useCart } from "@/store/cart";
import { formatPrice } from "@/lib/format";
import { WishlistButton } from "@/components/wishlist/WishlistButton";

export type DetailVariant = {
  id: string;
  size: string;
  color: string;
  colorHex: string | null;
  price: number | null;
  stock: number;
};

export type DetailProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  brand: string;
  basePrice: number;
  oldPrice: number | null;
  onSale: boolean;
  rating: number;
  reviewCount: number;
  images: { url: string; alt: string | null }[];
  variants: DetailVariant[];
};

export function ProductDetail({ product }: { product: DetailProduct }) {
  const addItem = useCart((s) => s.addItem);

  // distinct colors (preserve order)
  const colors = useMemo(() => {
    const map = new Map<string, string | null>();
    for (const v of product.variants)
      if (!map.has(v.color)) map.set(v.color, v.colorHex);
    return [...map.entries()].map(([name, hex]) => ({ name, hex }));
  }, [product.variants]);

  const [activeImg, setActiveImg] = useState(0);
  const [color, setColor] = useState(colors[0]?.name ?? "");
  const [size, setSize] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  // sizes for selected color
  const sizes = useMemo(() => {
    const seen = new Map<string, number>();
    for (const v of product.variants)
      if (v.color === color) seen.set(v.size, v.stock);
    return [...seen.entries()].map(([s, stock]) => ({ size: s, stock }));
  }, [product.variants, color]);

  const selected = useMemo(
    () =>
      product.variants.find((v) => v.color === color && v.size === size) ??
      null,
    [product.variants, color, size]
  );

  const price = selected?.price ?? product.basePrice;
  const canAdd = !!selected && selected.stock > 0;

  const handleAdd = () => {
    if (!selected) return;
    addItem({
      variantId: selected.id,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      image: product.images[0]?.url ?? "",
      size: selected.size,
      color: selected.color,
      price,
      quantity: 1,
      maxStock: selected.stock,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const discount =
    product.oldPrice && product.oldPrice > product.basePrice
      ? Math.round((1 - product.basePrice / product.oldPrice) * 100)
      : 0;

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <ProductGallery
        images={product.images}
        activeImg={activeImg}
        onThumbClick={setActiveImg}
        productName={product.name}
        discount={discount}
      />
      <ProductInfo
        product={product}
        colors={colors}
        color={color}
        onColorChange={(c) => { setColor(c); setSize(null); }}
        sizes={sizes}
        size={size}
        onSizeChange={setSize}
        selected={selected}
        price={price}
        canAdd={canAdd}
        added={added}
        onAdd={handleAdd}
      />
    </div>
  );
}

function ProductGallery({
  images,
  activeImg,
  onThumbClick,
  productName,
  discount,
}: {
  images: { url: string; alt: string | null }[];
  activeImg: number;
  onThumbClick: (i: number) => void;
  productName: string;
  discount: number;
}) {
  return (
    <div className="flex flex-col-reverse gap-4 sm:flex-row">
      {images.length > 1 && (
        <div className="flex gap-3 sm:flex-col">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => onThumbClick(i)}
              className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-colors ${
                i === activeImg ? "border-accent" : "border-border"
              }`}
            >
              <Image
                src={img.url}
                alt={img.alt ?? productName}
                fill
                sizes="80px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
      <div className="relative aspect-square flex-1 overflow-hidden rounded-3xl border border-border bg-surface-2">
        {images[activeImg] && (
          <motion.div
            key={activeImg}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0"
          >
            <Image
              src={images[activeImg].url}
              alt={productName}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </motion.div>
        )}
        {discount > 0 && (
          <span className="absolute left-4 top-4 rounded-full bg-accent px-3 py-1 text-sm font-bold text-accent-foreground">
            −{discount}%
          </span>
        )}
      </div>
    </div>
  );
}

function ProductInfo({
  product,
  colors,
  color,
  onColorChange,
  sizes,
  size,
  onSizeChange,
  selected,
  price,
  canAdd,
  added,
  onAdd,
}: {
  product: DetailProduct;
  colors: { name: string; hex: string | null }[];
  color: string;
  onColorChange: (c: string) => void;
  sizes: { size: string; stock: number }[];
  size: string | null;
  onSizeChange: (s: string) => void;
  selected: DetailVariant | null;
  price: number;
  canAdd: boolean;
  added: boolean;
  onAdd: () => void;
}) {
  const t = useTranslations("Product");
  return (
    <div>
      <span className="text-sm font-semibold uppercase tracking-wider text-muted">
        {product.brand}
      </span>
      <h1 className="font-display mt-1 text-3xl sm:text-4xl">{product.name}</h1>

      {product.reviewCount > 0 && (
        <div className="mt-3 flex items-center gap-2 text-sm text-muted">
          <span className="flex items-center gap-0.5 text-accent">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                size={15}
                className={
                  i < Math.round(product.rating)
                    ? "fill-accent text-accent"
                    : "text-border"
                }
              />
            ))}
          </span>
          {product.rating.toFixed(1)} · {product.reviewCount} {t("reviews")}
        </div>
      )}

      <div className="mt-5 flex items-baseline gap-3">
        <span className="font-display text-4xl text-foreground">
          {formatPrice(price)}
        </span>
        {product.oldPrice && product.oldPrice > product.basePrice && (
          <span className="text-xl text-muted line-through">
            {formatPrice(product.oldPrice)}
          </span>
        )}
      </div>

      <div className="mt-8">
        <div className="mb-2 text-sm font-medium">
          {t("color")}: <span className="text-muted">{color}</span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {colors.map((c) => (
            <button
              key={c.name}
              title={c.name}
              onClick={() => onColorChange(c.name)}
              className={`relative h-9 w-9 rounded-full border-2 transition-transform hover:scale-110 ${
                c.name === color ? "border-accent" : "border-border"
              }`}
              style={{ backgroundColor: c.hex ?? "#888" }}
            >
              {c.name === color && (
                <Check
                  size={15}
                  className="absolute inset-0 m-auto text-white mix-blend-difference"
                />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <div className="mb-2 text-sm font-medium">{t("size")}</div>
        <div className="flex flex-wrap gap-2">
          {sizes.map(({ size: s, stock }) => {
            const active = s === size;
            const disabled = stock === 0;
            return (
              <button
                key={s}
                disabled={disabled}
                onClick={() => onSizeChange(s)}
                className={`min-w-12 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "border-accent bg-accent text-accent-foreground"
                    : disabled
                      ? "cursor-not-allowed border-border text-muted/40 line-through"
                      : "border-border hover:border-accent"
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>
      </div>

      {selected && (
        <p className="mt-4 text-sm">
          {selected.stock > 0 ? (
            <span className="text-success">
              ● {t("inStock")}
              {selected.stock <= 5 && ` — ${t("lowStock", { n: selected.stock })}`}
            </span>
          ) : (
            <span className="text-danger">● {t("outOfStock")}</span>
          )}
        </p>
      )}

      <div className="mt-6 flex gap-3">
        <button
          onClick={onAdd}
          disabled={!canAdd}
          className={`flex h-14 flex-1 items-center justify-center gap-2 rounded-full text-base font-semibold transition-all ${
            added
              ? "bg-success text-black"
              : canAdd
                ? "bg-accent text-accent-foreground hover:scale-[1.02]"
                : "cursor-not-allowed bg-surface-2 text-muted"
          }`}
        >
          {added ? (
            <>
              <Check size={20} /> {t("added")}
            </>
          ) : (
            <>
              <ShoppingBag size={20} />
              {!size ? t("selectSize") : t("addToCart")}
            </>
          )}
        </button>
        <WishlistButton
          variant="icon"
          className="h-14 w-14 shrink-0 bg-surface text-muted hover:text-foreground"
          item={{
            productId: product.id,
            slug: product.slug,
            name: product.name,
            brand: product.brand,
            image: product.images[0]?.url ?? null,
            price: product.basePrice,
            oldPrice: product.oldPrice,
            onSale: product.onSale,
            rating: product.rating,
            reviewCount: product.reviewCount,
          }}
        />
      </div>

      <div className="mt-8 grid grid-cols-3 gap-3 border-t border-border pt-6 text-center">
        {[
          { icon: Truck, label: t("perkDelivery") },
          { icon: RotateCcw, label: t("perkReturns") },
          { icon: Shield, label: t("perkOriginal") },
        ].map((p, i) => (
          <div key={i} className="flex flex-col items-center gap-2">
            <p.icon size={22} className="text-accent" />
            <span className="text-xs text-muted">{p.label}</span>
          </div>
        ))}
      </div>

      <div className="mt-8">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider">
          {t("description")}
        </h2>
        <p className="text-sm leading-relaxed text-muted">
          {product.description}
        </p>
      </div>
    </div>
  );
}
