import { setRequestLocale, getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AccountView } from "@/components/account/AccountView";
import { EARN_RATE, MAX_SPEND_SHARE } from "@/lib/bonus";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Account" });
  return { title: t("title") };
}

export default async function AccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await auth();

  if (!session?.user?.id) {
    redirect(locale === "uk" ? "/account/signin" : "/en/account/signin");
  }

  const orders = await prisma.order.findMany({
    where: { userId: session.user.id },
    include: {
      items: {
        select: {
          id: true,
          productName: true,
          image: true,
          quantity: true,
        },
      },
      payment: { select: { status: true, provider: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  const [bonusUser, bonusTransactions] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { bonusBalance: true },
    }),
    prisma.bonusTransaction.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
      <AccountView
        user={{
          name: session.user.name ?? "",
          email: session.user.email ?? "",
          image: session.user.image ?? null,
        }}
        bonus={{
          balance: bonusUser?.bonusBalance ?? 0,
          rules: {
            earnPercent: Math.round(EARN_RATE * 100),
            maxSpendPercent: Math.round(MAX_SPEND_SHARE * 100),
          },
          transactions: bonusTransactions.map((b) => ({
            id: b.id,
            type: b.type,
            amount: b.amount,
            description: b.description,
            createdAt: b.createdAt.toISOString(),
          })),
        }}
        orders={orders.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          status: o.status,
          total: o.total,
          paymentProvider: o.payment?.provider ?? null,
          createdAt: o.createdAt.toISOString(),
          itemCount: o.items.reduce((s, i) => s + i.quantity, 0),
          previews: o.items.slice(0, 3).map((i) => ({
            id: i.id,
            name: i.productName,
            image: i.image,
          })),
        }))}
      />
    </div>
  );
}
