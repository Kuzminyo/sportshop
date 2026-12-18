import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { StatusPill } from "@/components/admin/StatusPill";
import { ArrowRight } from "lucide-react";

const STATUSES = [
  "all",
  "PENDING",
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;

export default async function AdminOrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { locale } = await params;
  const { status } = await searchParams;
  setRequestLocale(locale);

  const t = await getTranslations("Admin");
  const tStatus = await getTranslations("Account.orderStatus");

  const where =
    status && STATUSES.includes(status as (typeof STATUSES)[number]) && status !== "all"
      ? { status: status as Exclude<(typeof STATUSES)[number], "all"> }
      : undefined;

  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      items: { select: { quantity: true } },
      payment: { select: { provider: true } },
    },
  });

  return (
    <div className="p-6 sm:p-8 lg:p-10">
      <div className="mb-8">
        <span className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
          — {t("title")}
        </span>
        <h1 className="font-display mt-2 text-4xl sm:text-5xl">
          {t("orders.title")}
        </h1>
      </div>

      {/* Status filter */}
      <div className="mb-6 flex flex-wrap gap-2">
        {STATUSES.map((s) => {
          const active = (status ?? "all") === s;
          return (
            <Link
              key={s}
              href={s === "all" ? "/admin/orders" : `/admin/orders?status=${s}`}
              className={`rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                active
                  ? "bg-foreground text-background"
                  : "bg-surface text-muted hover:bg-surface-2 hover:text-foreground"
              }`}
            >
              {s === "all"
                ? t("orders.all")
                : s === "PENDING"
                  ? t("orders.filterPending")
                  : tStatus(s)}
            </Link>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-surface-2 text-left text-[10px] font-bold uppercase tracking-wider text-muted">
                <th className="px-4 py-3">№</th>
                <th className="px-4 py-3">{t("orders.table.customer")}</th>
                <th className="px-4 py-3 text-center">
                  {t("orders.table.items")}
                </th>
                <th className="px-4 py-3 text-right">
                  {t("orders.table.total")}
                </th>
                <th className="px-4 py-3">{t("orders.table.status")}</th>
                <th className="px-4 py-3">{t("orders.table.date")}</th>
                <th className="px-4 py-3 text-right">
                  {t("orders.table.actions")}
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-16 text-center text-sm text-muted"
                  >
                    {t("orders.empty")}
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr
                    key={o.id}
                    className="border-b border-border/60 last:border-b-0 transition-colors hover:bg-surface-2/50"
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
                      <p className="text-sm font-medium">{o.customerName}</p>
                      <p className="text-xs text-muted">{o.email}</p>
                    </td>
                    <td className="px-4 py-3 text-center text-sm tabular-nums">
                      {o.items.reduce((s, i) => s + i.quantity, 0)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {o.total.toLocaleString("uk-UA")} ₴
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill status={o.status} paymentProvider={o.payment?.provider} />
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {o.createdAt.toLocaleDateString(
                        locale === "uk" ? "uk-UA" : "en-US",
                        { day: "2-digit", month: "short", year: "numeric" },
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/orders/${o.orderNumber}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted transition-colors hover:text-accent"
                      >
                        Деталі <ArrowRight size={12} />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
