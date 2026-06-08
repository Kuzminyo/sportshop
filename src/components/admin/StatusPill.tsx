import { getTranslations } from "next-intl/server";

type OrderStatus =
  | "PENDING"
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";

const STYLES: Record<OrderStatus, string> = {
  PENDING: "bg-orange-500/10 text-orange-400 border-orange-500/30",
  PAID: "bg-accent/15 text-accent border-accent/40",
  PROCESSING: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  SHIPPED: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  DELIVERED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  CANCELLED: "bg-red-500/10 text-red-400 border-red-500/30",
  REFUNDED: "bg-zinc-500/10 text-zinc-400 border-zinc-500/30",
};

export async function StatusPill({ status }: { status: OrderStatus }) {
  const t = await getTranslations("Account.orderStatus");
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${STYLES[status]}`}
    >
      {t(status)}
    </span>
  );
}
