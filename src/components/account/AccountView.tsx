"use client";

import Image from "next/image";
import { useTranslations, useLocale } from "next-intl";
import { motion } from "framer-motion";
import {
  ArrowRight,
  LogOut,
  Package,
  ShoppingBag,
  User as UserIcon,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { signOut } from "next-auth/react";
import { BonusCard, type BonusTxRow } from "@/components/account/BonusCard";

type OrderStatus =
  | "PENDING"
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";

type OrderRow = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  total: number;
  paymentProvider: string | null;
  createdAt: string;
  itemCount: number;
  previews: { id: string; name: string; image: string | null }[];
};

export function AccountView({
  user,
  orders,
  bonus,
}: {
  user: { name: string; email: string; image: string | null };
  orders: OrderRow[];
  bonus: {
    balance: number;
    transactions: BonusTxRow[];
    rules: { earnPercent: number; maxSpendPercent: number };
  };
}) {
  const t = useTranslations("Account");
  const locale = useLocale();

  return (
    <div>
      {/* Header */}
      <div className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative h-16 w-16 overflow-hidden rounded-full border border-border bg-surface">
            {user.image ? (
              <Image
                src={user.image}
                alt={user.name || user.email}
                fill
                sizes="64px"
                className="object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-muted">
                <UserIcon size={28} />
              </span>
            )}
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
              — {t("title")}
            </span>
            <h1 className="font-display mt-1 text-3xl leading-none sm:text-4xl">
              {user.name || user.email.split("@")[0]}
            </h1>
            <p className="mt-1 text-sm text-muted">{user.email}</p>
          </div>
        </div>

        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
        >
          <LogOut size={16} /> {t("signOut")}
        </button>
      </div>

      {/* Bonus program */}
      <BonusCard {...bonus} />

      {/* Orders heading */}
      <div className="mb-6 flex items-center justify-between">
        <h2 className="font-display text-2xl">{t("orders")}</h2>
        <span className="text-sm text-muted">{orders.length}</span>
      </div>

      {/* Orders list */}
      {orders.length === 0 ? (
        <EmptyOrders />
      ) : (
        <ul className="space-y-3">
          {orders.map((order, i) => (
            <motion.li
              key={order.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.4,
                delay: i * 0.04,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <OrderRow order={order} locale={locale} t={t} />
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  );
}

function OrderRow({
  order,
  locale,
  t,
}: {
  order: OrderRow;
  locale: string;
  t: ReturnType<typeof useTranslations>;
}) {
  const date = new Date(order.createdAt);
  const formatted = date.toLocaleDateString(locale === "uk" ? "uk-UA" : "en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <article className="group flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-zinc-700 sm:flex-row sm:items-center">
      {/* Item previews (stacked) */}
      <div className="relative flex -space-x-3">
        {order.previews.map((p, i) => (
          <div
            key={p.id}
            className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 border-surface bg-zinc-100"
            style={{ zIndex: order.previews.length - i }}
          >
            {p.image && (
              <Image
                src={p.image}
                alt={p.name}
                fill
                sizes="56px"
                className="object-cover"
              />
            )}
          </div>
        ))}
        {order.itemCount > order.previews.length && (
          <div className="relative z-0 flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-surface bg-surface-2 text-xs font-bold text-muted">
            +{order.itemCount - order.previews.length}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-3">
          <span className="font-display text-lg">
            {t("orderNumber", { number: order.orderNumber })}
          </span>
          <StatusPill
            status={order.status}
            isCod={order.paymentProvider === "cod"}
            t={t}
          />
        </div>
        <p className="mt-1 text-xs text-muted">
          {formatted} ·{" "}
          {t("itemsCount", { count: order.itemCount })}
        </p>
      </div>

      {/* Total + CTA */}
      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-2">
        <p className="font-display text-xl font-bold tabular-nums">
          {order.total.toLocaleString("uk-UA")} ₴
        </p>
        <Link
          href={`/account/orders/${order.orderNumber}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted transition-colors hover:text-accent"
        >
          {t("viewOrder")} <ArrowRight size={12} />
        </Link>
      </div>
    </article>
  );
}

function StatusPill({
  status,
  isCod,
  t,
}: {
  status: OrderStatus;
  isCod: boolean;
  t: ReturnType<typeof useTranslations>;
}) {
  const styles: Record<OrderStatus, string> = {
    PENDING: "bg-orange-500/10 text-orange-400 border-orange-500/30",
    PAID: "bg-accent/15 text-accent border-accent/40",
    PROCESSING: "bg-blue-500/10 text-blue-400 border-blue-500/30",
    SHIPPED: "bg-blue-500/10 text-blue-400 border-blue-500/30",
    DELIVERED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    CANCELLED: "bg-red-500/10 text-red-400 border-red-500/30",
    REFUNDED: "bg-zinc-500/10 text-zinc-400 border-zinc-500/30",
  };
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${styles[status]}`}
    >
      {t(`orderStatus.${status === "PENDING" && isCod ? "PENDING_COD" : status}`)}
    </span>
  );
}

function EmptyOrders() {
  const t = useTranslations("Account");
  const tCart = useTranslations("Cart");
  return (
    <div className="rounded-2xl border border-border bg-surface p-12 text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-2 text-muted">
        <Package size={28} strokeWidth={1.5} />
      </span>
      <h3 className="font-display mt-5 text-2xl">{t("noOrders")}</h3>
      <p className="mt-2 text-sm text-muted">{t("noOrdersText")}</p>
      <Link
        href="/catalog"
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-bold uppercase tracking-wider text-accent-foreground transition-transform hover:scale-[1.03]"
      >
        <ShoppingBag size={16} /> {tCart("goShopping")}
      </Link>
    </div>
  );
}
