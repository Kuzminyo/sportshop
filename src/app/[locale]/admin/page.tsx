import Image from "next/image";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  Activity,
  ArrowUpRight,
  Banknote,
  Clock4,
  Package2,
  ShoppingCart,
} from "lucide-react";
import { getDashboardStats, getRecentOrders, getTopProducts } from "@/lib/admin";
import { StatusPill } from "@/components/admin/StatusPill";

export default async function AdminDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("Admin");

  const [stats, orders, topProducts] = await Promise.all([
    getDashboardStats(),
    getRecentOrders(8),
    getTopProducts(5),
  ]);

  const statCards = [
    {
      icon: ShoppingCart,
      label: t("stats.todayOrders"),
      value: stats.todayOrders.toLocaleString("uk-UA"),
      tone: "accent" as const,
    },
    {
      icon: Banknote,
      label: t("stats.weekRevenue"),
      value: `${stats.weekRevenue.toLocaleString("uk-UA")} ₴`,
      tone: "default" as const,
    },
    {
      icon: Clock4,
      label: t("stats.pending"),
      value: stats.pendingCount.toLocaleString("uk-UA"),
      tone: "warn" as const,
    },
    {
      icon: Package2,
      label: t("stats.lowStock"),
      value: stats.lowStockCount.toLocaleString("uk-UA"),
      tone: "danger" as const,
    },
  ];

  return (
    <div className="p-6 sm:p-8 lg:p-10">
      {/* Heading */}
      <div className="mb-8">
        <span className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
          — {t("title")}
        </span>
        <h1 className="font-display mt-2 text-4xl sm:text-5xl">
          {t("nav.dashboard")}
        </h1>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((s, i) => (
          <StatCard key={i} {...s} />
        ))}
      </div>

      {/* Bottom: recent orders + top products */}
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Recent orders */}
        <div className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl">{t("recentOrders")}</h2>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted transition-colors hover:text-accent"
            >
              {t("viewAll")} <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-surface">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-surface-2 text-left text-[10px] font-bold uppercase tracking-wider text-muted">
                  <th className="px-4 py-3">№</th>
                  <th className="px-4 py-3">{t("orders.table.customer")}</th>
                  <th className="px-4 py-3 text-right">
                    {t("orders.table.total")}
                  </th>
                  <th className="px-4 py-3">{t("orders.table.status")}</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-12 text-center text-sm text-muted"
                    >
                      {t("orders.empty")}
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr
                      key={o.id}
                      className="border-b border-border/60 last:border-b-0"
                    >
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/orders/${o.orderNumber}`}
                          className="font-mono text-xs transition-colors hover:text-accent"
                        >
                          {o.orderNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm">{o.customerName}</p>
                        <p className="text-xs text-muted">{o.email}</p>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {o.total.toLocaleString("uk-UA")} ₴
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill status={o.status} paymentProvider={o.payment?.provider} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top products */}
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl">{t("topProducts")}</h2>
          </div>
          <div className="space-y-2">
            {topProducts.length === 0 ? (
              <div className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-muted">
                <Activity size={20} className="mx-auto mb-2 opacity-60" />
                Поки немає продажів
              </div>
            ) : (
              topProducts.map((p, i) => (
                <Link
                  key={p.slug}
                  href={`/product/${p.slug}`}
                  className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 transition-colors hover:border-accent/40"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-accent-foreground">
                    {i + 1}
                  </span>
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                    {p.image && (
                      <Image
                        src={p.image}
                        alt={p.name}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[10px] uppercase tracking-wider text-muted">
                      {p.brand}
                    </p>
                    <p className="truncate text-sm font-medium">{p.name}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs text-muted">{p.qty} шт.</p>
                    <p className="font-display text-sm font-semibold tabular-nums">
                      {p.revenue.toLocaleString("uk-UA")} ₴
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Activity;
  label: string;
  value: string;
  tone: "default" | "accent" | "warn" | "danger";
}) {
  const toneClasses: Record<typeof tone, string> = {
    default: "bg-surface-2 text-foreground",
    accent: "bg-accent text-accent-foreground",
    warn: "bg-orange-500/15 text-orange-400",
    danger: "bg-red-500/15 text-red-400",
  };
  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between">
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${toneClasses[tone]}`}>
          <Icon size={18} />
        </span>
      </div>
      <p className="mt-4 text-xs uppercase tracking-wider text-muted">
        {label}
      </p>
      <p className="font-display mt-1 text-3xl leading-none tabular-nums">
        {value}
      </p>
    </div>
  );
}
