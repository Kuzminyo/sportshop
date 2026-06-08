"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  Dumbbell,
  Shirt,
  Target,
  Watch,
  type LucideIcon,
} from "lucide-react";
import { Link } from "@/i18n/navigation";

type CatKey = "sneakers" | "clothing" | "balls" | "accessories" | "gear";

const CATEGORIES: { key: CatKey; href: string; icon: LucideIcon }[] = [
  { key: "sneakers", href: "/catalog?category=sneakers", icon: Activity },
  { key: "clothing", href: "/catalog?category=clothing", icon: Shirt },
  { key: "balls", href: "/catalog?category=balls", icon: Target },
  { key: "accessories", href: "/catalog?category=accessories", icon: Watch },
  { key: "gear", href: "/catalog?category=gear", icon: Dumbbell },
];

const TOTAL = CATEGORIES.length;
const CENTER = (TOTAL - 1) / 2; // 2 для 5 карт
const SPREAD = 220; // px між сусідніми картами при розкритті
// Smooth ease-out (Vercel-style). Плавніше за spring у міжкартних переходах.
const EASE = [0.22, 1, 0.36, 1] as const;

// Хаотична "купа карт" у спокої — щоб виступали і зверху, і знизу
type Rest = { x: number; y: number; rotate: number; z: number };
const RESTING: Rest[] = [
  { x: -8, y: -10, rotate: -3.5, z: 1 },
  { x: -3, y: 6, rotate: 1.6, z: 3 },
  { x: 0, y: 0, rotate: -0.8, z: 5 }, // центральна — зверху
  { x: 5, y: 7, rotate: -2.2, z: 4 },
  { x: 7, y: -8, rotate: 3.2, z: 2 },
];

export function CategoryGrid() {
  const t = useTranslations("Categories");
  const [hovered, setHovered] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
      {/* Heading */}
      <div className="mb-12 flex items-end justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
            — {t("subtitle")}
          </span>
          <h2 className="font-display mt-3 text-5xl leading-none sm:text-6xl">
            {t("title")}
          </h2>
        </div>
        <Link
          href="/catalog"
          className="hidden items-center gap-1 text-sm font-medium text-muted transition-colors hover:text-accent sm:flex"
        >
          {t("viewAll")} <ArrowUpRight size={16} />
        </Link>
      </div>

      {/* Hint */}
      <p className="mb-6 hidden text-center text-xs uppercase tracking-[0.25em] text-muted lg:block">
        ↳ {hovered ? t("subtitle") : t("hoverHint")}
      </p>

      {/* Desktop: stack → fan-out on hover */}
      <div className="hidden lg:block">
        <div
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => {
            setHovered(false);
            setActiveIndex(null);
          }}
          className="relative mx-auto grid h-[320px] w-full max-w-7xl place-items-center"
        >
          {CATEGORIES.map((cat, i) => {
            const offset = i - CENTER;
            const isActive = activeIndex === i;
            const rest = RESTING[i];
            const baseZ = rest.z;

            return (
              <motion.div
                key={cat.key}
                onMouseEnter={() => setActiveIndex(i)}
                className="col-start-1 row-start-1"
                style={{
                  zIndex: isActive ? 100 : baseZ,
                  willChange: "transform",
                  backfaceVisibility: "hidden",
                }}
                animate={{
                  x: hovered ? offset * SPREAD : rest.x,
                  y: hovered ? (isActive ? -18 : 0) : rest.y,
                  rotate: hovered ? (isActive ? 0 : offset * 4) : rest.rotate,
                  scale: hovered ? (isActive ? 1.05 : 1) : 1,
                }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : {
                        // Розклад — швидше і чіткіше; збирання — довше і плавніше
                        duration: hovered ? 0.5 : 0.7,
                        ease: EASE,
                        // Активна картка серед уже розкладених — ще швидше
                        ...(hovered && isActive && { duration: 0.35 }),
                      }
                }
              >
                <Card cat={cat} highlighted={isActive} />
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Mobile / tablet: simple stack of cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:hidden">
        {CATEGORIES.map((cat) => (
          <Card key={cat.key} cat={cat} compact />
        ))}
      </div>
    </section>
  );
}

function Card({
  cat,
  compact,
  highlighted,
}: {
  cat: { key: CatKey; href: string; icon: LucideIcon };
  compact?: boolean;
  highlighted?: boolean;
}) {
  const t = useTranslations("Categories");
  const Icon = cat.icon;

  return (
    <Link href={cat.href} className="block">
      <article
        className={`group/card relative flex flex-col justify-between rounded-3xl border bg-zinc-50 p-7 text-zinc-900 transition-all duration-300 ${
          highlighted
            ? "border-accent shadow-[0_55px_100px_-25px_rgba(215,252,3,0.45),0_30px_60px_-20px_rgba(0,0,0,0.7)]"
            : "border-zinc-200 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.55),0_8px_24px_-12px_rgba(0,0,0,0.4)] hover:shadow-[0_40px_80px_-20px_rgba(215,252,3,0.18),0_30px_60px_-20px_rgba(0,0,0,0.6)]"
        } ${compact ? "h-full min-h-[200px]" : "h-[230px] w-[340px]"}`}
      >
        {/* Subtle top highlight */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-px rounded-t-3xl bg-gradient-to-r from-transparent via-white to-transparent"
        />

        {/* Top row */}
        <div className="flex items-start justify-between">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-900 text-zinc-50 shadow-sm transition-colors group-hover/card:bg-accent group-hover/card:text-accent-foreground">
            <Icon size={20} strokeWidth={2.2} />
          </span>
          <span className="rounded-full bg-zinc-200 px-3 py-1 text-xs font-medium text-zinc-700">
            {t(`cards.${cat.key}.tag`)}
          </span>
        </div>

        {/* Bottom: title + desc */}
        <div>
          <h3 className="text-3xl font-bold tracking-tight text-zinc-900">
            {t(cat.key)}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-zinc-500">
            {t(`cards.${cat.key}.desc`)}
          </p>

          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-900 opacity-0 transition-opacity duration-300 group-hover/card:opacity-100">
            {t("viewAll")}
            <ArrowUpRight size={16} />
          </span>
        </div>
      </article>
    </Link>
  );
}
