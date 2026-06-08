"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type WishlistItem = {
  productId: string;
  slug: string;
  name: string;
  brand: string;
  image: string | null;
  price: number;
  oldPrice: number | null;
  onSale: boolean;
  rating: number;
  reviewCount: number;
  addedAt: number;
};

type WishlistState = {
  items: WishlistItem[];
  toggle: (item: Omit<WishlistItem, "addedAt">) => void;
  add: (item: Omit<WishlistItem, "addedAt">) => void;
  remove: (productId: string) => void;
  clear: () => void;
  has: (productId: string) => boolean;
  count: () => number;
};

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: (item) =>
        set((state) => {
          const exists = state.items.some((i) => i.productId === item.productId);
          if (exists) {
            return {
              items: state.items.filter((i) => i.productId !== item.productId),
            };
          }
          return { items: [{ ...item, addedAt: Date.now() }, ...state.items] };
        }),
      add: (item) =>
        set((state) => {
          if (state.items.some((i) => i.productId === item.productId))
            return state;
          return { items: [{ ...item, addedAt: Date.now() }, ...state.items] };
        }),
      remove: (productId) =>
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        })),
      clear: () => set({ items: [] }),
      has: (productId) =>
        get().items.some((i) => i.productId === productId),
      count: () => get().items.length,
    }),
    { name: "sportshop-wishlist" },
  ),
);
