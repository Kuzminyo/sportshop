import { setRequestLocale, getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { SuccessView } from "@/components/checkout/SuccessView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; orderNumber: string }>;
}) {
  const { locale, orderNumber } = await params;
  const t = await getTranslations({ locale, namespace: "Account" });
  return { title: `${t("orderNumber", { number: orderNumber })} · SPORTSHOP` };
}

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ locale: string; orderNumber: string }>;
}) {
  const { locale, orderNumber } = await params;
  setRequestLocale(locale);

  const session = await auth();
  if (!session?.user?.id) {
    redirect(locale === "uk" ? "/account/signin" : "/en/account/signin");
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true, payment: true },
  });

  if (!order || order.userId !== session.user.id) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
      <SuccessView
        clearCartOnMount={false}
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
