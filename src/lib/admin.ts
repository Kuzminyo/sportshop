import { prisma } from "@/lib/prisma";

const LOW_STOCK_THRESHOLD = 3;

/**
 * Top-level dashboard counters.
 */
export async function getDashboardStats() {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [todayOrders, weekRevenueRow, pendingCount, lowStockCount] =
    await Promise.all([
      prisma.order.count({
        where: { createdAt: { gte: todayStart } },
      }),
      prisma.order.aggregate({
        where: {
          createdAt: { gte: weekAgo },
          status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] },
        },
        _sum: { total: true },
      }),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.productVariant.count({
        where: { stock: { lte: LOW_STOCK_THRESHOLD, gt: 0 } },
      }),
    ]);

  return {
    todayOrders,
    weekRevenue: weekRevenueRow._sum.total ?? 0,
    pendingCount,
    lowStockCount,
  };
}

/**
 * Recent N orders for the dashboard table.
 */
export async function getRecentOrders(take = 8) {
  return prisma.order.findMany({
    take,
    orderBy: { createdAt: "desc" },
    include: {
      items: { select: { quantity: true } },
      payment: { select: { provider: true } },
    },
  });
}

/**
 * Top products by units sold (last 30 days, paid+ statuses).
 * In-memory aggregation so we can compute correct revenue (sum of price*qty).
 */
export async function getTopProducts(take = 5) {
  const items = await prisma.orderItem.findMany({
    where: {
      order: {
        status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] },
        createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      },
    },
    select: { productSlug: true, productName: true, image: true, quantity: true, price: true },
  });

  const agg = new Map<
    string,
    { slug: string; name: string; image: string | null; qty: number; revenue: number }
  >();
  for (const it of items) {
    const cur = agg.get(it.productSlug) ?? {
      slug: it.productSlug,
      name: it.productName,
      image: it.image,
      qty: 0,
      revenue: 0,
    };
    cur.qty += it.quantity;
    cur.revenue += it.price * it.quantity;
    agg.set(it.productSlug, cur);
  }

  const sorted = [...agg.values()].sort((a, b) => b.qty - a.qty).slice(0, take);

  // Enrich with brand name (in case the snapshot didn't store it)
  const products = await prisma.product.findMany({
    where: { slug: { in: sorted.map((s) => s.slug) } },
    select: { slug: true, brand: { select: { name: true } } },
  });
  const brandBySlug = new Map(products.map((p) => [p.slug, p.brand.name]));

  return sorted.map((s) => ({
    ...s,
    brand: brandBySlug.get(s.slug) ?? "",
  }));
}

export const LOW_STOCK = LOW_STOCK_THRESHOLD;
