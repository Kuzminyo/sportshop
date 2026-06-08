"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart } from "lucide-react";
import { useWishlist, type WishlistItem } from "@/store/wishlist";

type Props = {
  item: Omit<WishlistItem, "addedAt">;
  variant?: "icon" | "pill";
  className?: string;
};

/**
 * Heart toggle. Two variants:
 *  - icon: floating circular button (for ProductCard overlay)
 *  - pill: text button (for ProductDetail next to "Add to cart")
 */
export function WishlistButton({ item, variant = "icon", className }: Props) {
  const has = useWishlist((s) => s.has(item.productId));
  const toggle = useWishlist((s) => s.toggle);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const active = mounted && has;

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    toggle(item);
  }

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={`group inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-medium transition-all ${
          active
            ? "border-accent bg-accent/10 text-accent"
            : "border-border bg-surface text-muted hover:text-foreground"
        } ${className ?? ""}`}
      >
        <HeartIcon active={active} size={18} />
        <span>{active ? "У бажаному" : "У бажане"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Wishlist"
      className={`relative flex h-9 w-9 items-center justify-center rounded-full bg-background/80 text-foreground backdrop-blur transition-all hover:scale-110 ${
        active ? "text-red-400" : "text-muted"
      } ${className ?? ""}`}
    >
      <HeartIcon active={active} size={18} />
    </button>
  );
}

function HeartIcon({ active, size }: { active: boolean; size: number }) {
  return (
    <span className="relative flex items-center justify-center">
      <Heart
        size={size}
        strokeWidth={2}
        className={active ? "fill-red-500 text-red-500" : ""}
      />
      <AnimatePresence>
        {active && (
          <motion.span
            key="burst"
            initial={{ scale: 0.4, opacity: 0.9 }}
            animate={{ scale: 2.2, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="pointer-events-none absolute inset-0 rounded-full bg-red-500/40"
          />
        )}
      </AnimatePresence>
    </span>
  );
}
