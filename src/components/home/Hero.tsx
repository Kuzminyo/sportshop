"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";

export function Hero() {
  const t = useTranslations("Hero");

  const stats = [
    { n: "1000+", l: t("statProducts") },
    { n: "50+", l: t("statBrands") },
    { n: t("deliveryValue"), l: t("statDelivery") },
  ];

  return (
    <section className="relative overflow-hidden bg-background">
      {/* Background glow */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-accent/20 blur-[140px] animate-glow" />
        <div className="absolute bottom-0 right-0 h-[400px] w-[400px] rounded-full bg-accent/10 blur-[120px]" />
      </div>

      {/* Giant background word */}
      <motion.h2
        aria-hidden
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 0.04, y: 0 }}
        transition={{ duration: 1.2 }}
        className="font-display pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none text-center text-[22vw] leading-none text-foreground"
      >
        JUST MOVE
      </motion.h2>

      <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:py-28">
        {/* Copy */}
        <div className="relative z-10">
          <motion.span
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-accent"
          >
            ● {t("badge")}
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="font-display mt-5 text-5xl leading-[0.92] sm:text-7xl xl:text-8xl"
          >
            {t("titleLine1")} <br />
            <span className="text-accent">{t("titleLine2")}</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-6 max-w-md text-lg font-medium text-zinc-200 [text-shadow:0_1px_16px_rgba(0,0,0,0.6)]"
          >
            {t("subtitle")}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-8 flex flex-wrap items-center gap-4"
          >
            <Link
              href="/catalog"
              className="group inline-flex h-13 items-center gap-2 rounded-full bg-accent px-7 py-3.5 font-semibold text-accent-foreground transition-transform hover:scale-105"
            >
              {t("ctaCatalog")}
              <ArrowRight
                size={18}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
            <Link
              href="/catalog?category=sneakers"
              className="inline-flex h-13 items-center rounded-full border border-border px-7 py-3.5 font-semibold transition-colors hover:border-accent hover:text-accent"
            >
              {t("ctaSneakers")}
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-12 flex gap-8"
          >
            {stats.map((s) => (
              <div key={s.l}>
                <div className="font-display text-3xl text-foreground">
                  {s.n}
                </div>
                <div className="text-sm text-muted">{s.l}</div>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Sneaker showcase */}
        <div className="relative z-10 flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.85, x: 40 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={{ type: "spring", stiffness: 60, damping: 14 }}
            className="relative w-full max-w-xl"
          >
            <div className="absolute left-1/2 top-1/2 h-[62%] w-[82%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/30 blur-[90px]" />
            <Image
              src="/hero-shox.png"
              alt="Nike Shox TL"
              width={787}
              height={606}
              priority
              className="animate-float-soft relative h-auto w-full drop-shadow-[0_30px_55px_rgba(0,0,0,0.55)]"
            />

            {/* Floating badges */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="glass absolute right-0 top-4 rounded-2xl border border-border px-5 py-4"
            >
              <div className="text-sm text-muted">{t("from")}</div>
              <div className="font-display text-2xl text-accent">2 499 ₴</div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="glass absolute bottom-6 -left-2 rounded-2xl border border-border px-5 py-4 sm:-left-6"
            >
              <div className="flex items-center gap-1 text-base text-accent">
                ★★★★★
              </div>
              <div className="mt-0.5 text-sm text-muted">{t("reviews")}</div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
