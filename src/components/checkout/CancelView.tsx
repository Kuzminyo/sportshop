"use client";

import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { XCircle, ArrowRight, ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";

export function CancelView({ orderNumber }: { orderNumber: string }) {
  const t = useTranslations("OrderCancel");

  return (
    <div className="text-center">
      <motion.div
        initial={{ scale: 0, rotate: -30 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 15 }}
        className="relative mx-auto flex h-24 w-24 items-center justify-center"
      >
        <div className="absolute inset-0 -z-10 blur-3xl">
          <div className="h-full w-full rounded-full bg-red-500/30" />
        </div>
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-surface text-red-400">
          <XCircle size={56} strokeWidth={1.8} />
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
      >
        <h1 className="font-display mt-8 text-4xl leading-tight sm:text-5xl">
          {t("title")}
        </h1>
        {orderNumber && (
          <p className="mt-3 text-base text-muted">
            {t("subtitle", { number: orderNumber })}
          </p>
        )}
        <p className="mx-auto mt-5 max-w-md text-sm text-muted">{t("text")}</p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/checkout"
            className="inline-flex items-center gap-2 rounded-full bg-accent px-7 py-4 text-sm font-bold uppercase tracking-wider text-accent-foreground transition-transform hover:scale-[1.03] active:scale-[0.97]"
          >
            {t("tryAgain")} <ArrowRight size={16} />
          </Link>
          <Link
            href="/cart"
            className="inline-flex items-center gap-2 rounded-full border border-border px-7 py-3.5 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <ArrowLeft size={16} /> {t("backToCart")}
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
