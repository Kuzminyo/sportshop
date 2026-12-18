import Image from "next/image";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  ArrowLeft,
  CreditCard,
  Mail,
  MapPin,
  Package,
  Phone,
  User as UserIcon,
  Wallet,
} from "lucide-react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { restoreOrderStock } from "@/lib/orders";
import { applyBonusOnStatusChange } from "@/lib/bonus";
import { paymentDisplayFromProvider } from "@/lib/payment-methods";
import { sendEmail } from "@/lib/email/client";
import { orderStatusEmail } from "@/lib/email/templates/orderStatus";
import { StatusPill } from "@/components/admin/StatusPill";
import { StatusChanger } from "@/components/admin/StatusChanger";

const VALID_STATUSES = [
  "PENDING",
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
] as const;
type ValidStatus = (typeof VALID_STATUSES)[number];

async function updateOrderStatus(formData: FormData) {
  "use server";
  const session = await auth();
  if (session?.user?.role !== "ADMIN") throw new Error("Forbidden");

  const orderNumber = String(formData.get("orderNumber") ?? "");
  const status = String(formData.get("status") ?? "");

  if (!VALID_STATUSES.includes(status as ValidStatus)) {
    throw new Error("Invalid status");
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    select: { id: true, status: true },
  });
  if (!order) throw new Error("Order not found");

  // If moving to CANCELLED from a non-cancelled status — restore stock
  if (
    status === "CANCELLED" &&
    order.status !== "CANCELLED" &&
    order.status !== "REFUNDED"
  ) {
    await restoreOrderStock(order.id);
  }

  await prisma.order.update({
    where: { id: order.id },
    data: { status: status as ValidStatus },
  });

  // Credit / return / revoke customer bonuses for the new status
  if (order.status !== status) {
    await applyBonusOnStatusChange(order.id, status as ValidStatus);
  }

  // Notify customer about status change (skip raw PENDING)
  if (status !== "PENDING" && order.status !== status) {
    const fresh = await prisma.order.findUnique({
      where: { id: order.id },
      select: { orderNumber: true, customerName: true, email: true },
    });
    if (fresh) {
      const tpl = orderStatusEmail({
        customerName: fresh.customerName,
        orderNumber: fresh.orderNumber,
        status: status as Exclude<ValidStatus, "PENDING">,
      });
      void sendEmail({
        to: fresh.email,
        subject: tpl.subject,
        html: tpl.html,
        text: tpl.text,
      }).catch((e) => console.error("[admin] status email failed:", e));
    }
  }

  revalidatePath(`/admin/orders/${orderNumber}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
}

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ locale: string; orderNumber: string }>;
}) {
  const { locale, orderNumber } = await params;
  setRequestLocale(locale);

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true, payment: true },
  });

  if (!order) notFound();

  const t = await getTranslations("Admin");
  const tPayment = await getTranslations("Account.paymentStatus");

  const deliveryLabel: Record<string, string> = {
    "np-branch": "Нова Пошта (відділення)",
    "np-courier": "Нова Пошта (кур'єр)",
    ukrposhta: "Укрпошта",
    pickup: "Самовивіз",
    "nova-poshta": "Нова Пошта",
  };
  const payment = paymentDisplayFromProvider(order.payment?.provider);

  return (
    <div className="p-6 sm:p-8 lg:p-10">
      <Link
        href="/admin/orders"
        className="mb-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted transition-colors hover:text-accent"
      >
        <ArrowLeft size={14} /> {t("orders.title")}
      </Link>

      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
            — {t("title")}
          </span>
          <h1 className="font-display mt-2 text-4xl sm:text-5xl">
            {order.orderNumber}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {order.createdAt.toLocaleString(
              locale === "uk" ? "uk-UA" : "en-US",
              {
                day: "2-digit",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              },
            )}
          </p>
        </div>
        <StatusPill status={order.status} paymentProvider={order.payment?.provider} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Items */}
        <div className="lg:col-span-2">
          <h2 className="font-display mb-4 text-2xl">{t("orders.products")}</h2>
          <div className="overflow-hidden rounded-2xl border border-border bg-surface">
            <ul className="divide-y divide-border">
              {order.items.map((it) => (
                <li
                  key={it.id}
                  className="flex items-center gap-4 p-4"
                >
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                    {it.image && (
                      <Image
                        src={it.image}
                        alt={it.productName}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/product/${it.productSlug}`}
                      className="block truncate text-sm font-medium transition-colors hover:text-accent"
                    >
                      {it.productName}
                    </Link>
                    <p className="mt-0.5 text-xs text-muted">
                      {it.size} · {it.color} · ×{it.quantity}
                    </p>
                  </div>
                  <p className="shrink-0 text-right font-semibold tabular-nums">
                    {(it.price * it.quantity).toLocaleString("uk-UA")} ₴
                  </p>
                </li>
              ))}
            </ul>

            <div className="border-t border-border bg-surface-2/50 px-4 py-4">
              <dl className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-muted">Сума</dt>
                  <dd className="tabular-nums">
                    {order.subtotal.toLocaleString("uk-UA")} ₴
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted">{t("orders.delivery")}</dt>
                  <dd className="tabular-nums">
                    {order.shipping === 0
                      ? "Безкоштовно"
                      : `${order.shipping.toLocaleString("uk-UA")} ₴`}
                  </dd>
                </div>
                {order.bonusUsed > 0 && (
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Оплачено бонусами</dt>
                    <dd className="tabular-nums text-accent">
                      −{order.bonusUsed.toLocaleString("uk-UA")} ₴
                    </dd>
                  </div>
                )}
                {order.bonusEarned > 0 && (
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Нараховано бонусів</dt>
                    <dd className="tabular-nums text-accent">
                      +{order.bonusEarned.toLocaleString("uk-UA")}
                    </dd>
                  </div>
                )}
                <div className="flex items-end justify-between border-t border-border pt-3">
                  <span className="text-xs uppercase tracking-wider text-muted">
                    Разом
                  </span>
                  <span className="font-display text-2xl font-bold tabular-nums">
                    {order.total.toLocaleString("uk-UA")} ₴
                  </span>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Status changer */}
          <div className="rounded-2xl border border-border bg-surface p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
              {t("orders.updateStatus")}
            </h3>
            <form action={updateOrderStatus} className="mt-3">
              <input
                type="hidden"
                name="orderNumber"
                value={order.orderNumber}
              />
              <StatusChanger
                currentStatus={order.status}
                isCod={order.payment?.provider === "cod"}
              />
            </form>
          </div>

          {/* Customer */}
          <div className="rounded-2xl border border-border bg-surface p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
              Клієнт
            </h3>
            <div className="mt-3 space-y-2 text-sm">
              <Row icon={UserIcon} value={order.customerName} />
              <Row icon={Mail} value={order.email} />
              <Row icon={Phone} value={order.phone} />
            </div>
          </div>

          {/* Delivery */}
          <div className="rounded-2xl border border-border bg-surface p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
              {t("orders.delivery")}
            </h3>
            <div className="mt-3 space-y-2 text-sm">
              <Row
                icon={Package}
                value={
                  deliveryLabel[order.deliveryMethod] ?? order.deliveryMethod
                }
              />
              <Row
                icon={MapPin}
                value={
                  order.shippingLine && order.shippingLine !== "—"
                    ? `${order.city}, ${order.shippingLine}`
                    : order.city
                }
              />
            </div>
          </div>

          {/* Payment */}
          <div className="rounded-2xl border border-border bg-surface p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
              {t("orders.payment")}
            </h3>
            <div className="mt-3 space-y-2 text-sm">
              <Row
                icon={payment.method === "card" ? CreditCard : Wallet}
                value={payment.providerLabel}
              />
              <p className="text-xs text-muted">{payment.shortDescription}</p>
              <p className="text-xs text-muted">
                Статус оплати:{" "}
                <span className="text-foreground">
                  {order.payment
                    ? tPayment(
                        order.payment.status === "PENDING" &&
                          order.payment.provider === "cod"
                          ? "PENDING_COD"
                          : order.payment.status,
                      )
                    : "—"}
                </span>
              </p>
            </div>
          </div>

          {order.comment && (
            <div className="rounded-2xl border border-border bg-surface p-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                Коментар
              </h3>
              <p className="mt-2 text-sm">{order.comment}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({
  icon: Icon,
  value,
}: {
  icon: typeof UserIcon;
  value: string;
}) {
  return (
    <p className="flex items-start gap-2">
      <Icon size={14} className="mt-0.5 shrink-0 text-muted" />
      <span>{value}</span>
    </p>
  );
}
