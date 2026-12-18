"use client";

import { useEffect } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  CreditCard,
  Mail,
  MapPin,
  Package,
  Truck,
  Wallet,
  ArrowRight,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useCart } from "@/store/cart";
import { paymentDisplayFromProvider } from "@/lib/payment-methods";

type Item = {
  name: string;
  slug: string;
  image: string | null;
  size: string;
  color: string;
  price: number;
  quantity: number;
};

export function SuccessView({
  orderNumber,
  email,
  customerName,
  city,
  shippingLine,
  deliveryMethod,
  paymentProvider,
  subtotal,
  shipping,
  total,
  bonusUsed = 0,
  bonusEarned = 0,
  items,
  clearCartOnMount = true,
}: {
  orderNumber: string;
  email: string;
  customerName: string;
  city: string;
  shippingLine: string;
  deliveryMethod: string;
  paymentProvider: string;
  subtotal: number;
  shipping: number;
  total: number;
  bonusUsed?: number;
  bonusEarned?: number;
  items: Item[];
  clearCartOnMount?: boolean;
}) {
  const t = useTranslations("OrderSuccess");
  const tAccount = useTranslations("Account");
  const clear = useCart((s) => s.clear);
  const payment = paymentDisplayFromProvider(paymentProvider);
  const isCard = payment.method === "card";

  // Clear cart on mount (only on the post-purchase success page)
  useEffect(() => {
    if (clearCartOnMount) clear();
  }, [clear, clearCartOnMount]);

  const deliveryLabel: Record<string, string> = {
    "np-branch": "Нова Пошта (відділення)",
    "np-courier": "Нова Пошта (кур'єр)",
    "ukrposhta": "Укрпошта",
    "pickup": "Самовивіз",
    "nova-poshta": "Нова Пошта",
  };

  return (
    <div className="text-center">
      {/* Success icon with glow */}
      <motion.div
        initial={{ scale: 0, rotate: -30 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 15 }}
        className="relative mx-auto flex h-24 w-24 items-center justify-center"
      >
        <div className="absolute inset-0 -z-10 animate-glow blur-3xl">
          <div className="h-full w-full rounded-full bg-accent/50" />
        </div>
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <CheckCircle2 size={48} strokeWidth={2.2} />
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
        <p className="mt-3 text-base text-muted">
          {t("subtitle", { number: orderNumber })}
        </p>
        <p className="mt-2 text-sm text-foreground">
          {isCard ? t("card") : t("cod")}
        </p>
        <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted">
          <Mail size={12} /> {t("emailSent", { email })}
        </p>
      </motion.div>

      {/* Order details */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="mt-10 rounded-2xl border border-border bg-surface p-6 text-left"
      >
        <h2 className="font-display mb-5 text-xl">{t("orderDetails")}</h2>

        {/* Items */}
        <ul className="space-y-3">
          {items.map((it, i) => (
            <li key={i} className="flex items-center gap-3">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                {it.image && (
                  <Image
                    src={it.image}
                    alt={it.name}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                )}
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground">
                  {it.quantity}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/product/${it.slug}`}
                  className="block truncate text-sm font-medium transition-colors hover:text-accent"
                >
                  {it.name}
                </Link>
                <p className="text-xs text-muted">
                  {it.size} · {it.color}
                </p>
              </div>
              <p className="shrink-0 text-sm font-semibold tabular-nums">
                {(it.price * it.quantity).toLocaleString("uk-UA")} ₴
              </p>
            </li>
          ))}
        </ul>

        <div className="my-5 h-px bg-border" />

        {/* Delivery + Payment cards */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-background p-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
              <Truck size={14} /> {t("delivery")}
            </p>
            <p className="mt-2 text-sm font-semibold">{customerName}</p>
            <p className="mt-0.5 text-xs text-muted">
              {deliveryLabel[deliveryMethod] ?? deliveryMethod}
            </p>
            <p className="mt-2 flex items-start gap-1.5 text-xs text-muted">
              <MapPin size={12} className="mt-0.5 shrink-0" />
              {city}
              {shippingLine && shippingLine !== "—" && `, ${shippingLine}`}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-background p-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
              {isCard ? <CreditCard size={14} /> : <Wallet size={14} />}{" "}
              {t("payment")}
            </p>
            <p className="mt-2 text-sm font-semibold">
              {payment.providerLabel}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {payment.shortDescription}
            </p>
          </div>
        </div>

        <div className="my-5 h-px bg-border" />

        {/* Totals */}
        <dl className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-muted">Сума</dt>
            <dd className="tabular-nums">
              {subtotal.toLocaleString("uk-UA")} ₴
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted">{t("delivery")}</dt>
            <dd className={`tabular-nums ${shipping === 0 ? "text-accent" : ""}`}>
              {shipping === 0
                ? "Безкоштовно"
                : `${shipping.toLocaleString("uk-UA")} ₴`}
            </dd>
          </div>
          {bonusUsed > 0 && (
            <div className="flex items-center justify-between">
              <dt className="text-muted">{tAccount("bonusUsed")}</dt>
              <dd className="tabular-nums text-accent">
                −{bonusUsed.toLocaleString("uk-UA")} ₴
              </dd>
            </div>
          )}
          <div className="mt-3 flex items-end justify-between border-t border-border pt-3">
            <span className="text-sm uppercase tracking-wider text-muted">
              {t("total")}
            </span>
            <span className="font-display text-2xl font-bold tabular-nums">
              {total.toLocaleString("uk-UA")} ₴
            </span>
          </div>
          {bonusEarned > 0 && (
            <div className="flex items-center justify-between pt-1">
              <dt className="text-muted">{tAccount("bonusEarned")}</dt>
              <dd className="font-semibold tabular-nums text-accent">
                +{bonusEarned.toLocaleString("uk-UA")}
              </dd>
            </div>
          )}
        </dl>
      </motion.div>

      {/* Actions */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.45 }}
        className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
      >
        <Link
          href="/catalog"
          className="inline-flex items-center gap-2 rounded-full bg-accent px-7 py-4 text-sm font-bold uppercase tracking-wider text-accent-foreground transition-transform hover:scale-[1.03] active:scale-[0.97]"
        >
          {t("continueShopping")} <ArrowRight size={16} />
        </Link>
        <Link
          href="/account"
          className="inline-flex items-center gap-2 rounded-full border border-border px-7 py-3.5 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
        >
          <Package size={16} /> {t("trackOrder")}
        </Link>
      </motion.div>
    </div>
  );
}
