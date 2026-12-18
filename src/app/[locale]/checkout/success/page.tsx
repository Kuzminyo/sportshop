import { setRequestLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SuccessView } from "@/components/checkout/SuccessView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "OrderSuccess" });
  return { title: t("title") };
}

export default async function SuccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ ref?: string }>;
}) {
  const { locale } = await params;
  const { ref } = await searchParams;
  setRequestLocale(locale);

  if (!ref) notFound();

  const order = await prisma.order.findUnique({
    where: { orderNumber: ref },
    include: {
      items: true,
      payment: true,
    },
  });

  if (!order) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:py-24">
      <SuccessView
        orderNumber={order.orderNumber}
        email={order.email}
        customerName={order.customerName}
        city={order.city}
        shippingLine={order.shippingLine}
        deliveryMethod={order.deliveryMethod}
        paymentProvider={order.payment?.provider ?? "wayforpay"}
        subtotal={order.subtotal}
        shipping={order.shipping}
        total={order.total}
        bonusUsed={order.bonusUsed}
        bonusEarned={order.bonusEarned}
        items={order.items.map((it) => ({
          name: it.productName,
          slug: it.productSlug,
          image: it.image,
          size: it.size,
          color: it.color,
          price: it.price,
          quantity: it.quantity,
        }))}
      />
    </div>
  );
}
