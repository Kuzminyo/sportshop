import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type DbDelegate = {
  findMany: (args?: Record<string, unknown>) => Promise<unknown>;
  count: () => Promise<number>;
};

function dbDelegate(model: unknown): DbDelegate {
  return model as DbDelegate;
}

const TABLES = [
  { key: "user", model: dbDelegate(prisma.user), orderBy: { createdAt: "desc" } },
  { key: "account", model: dbDelegate(prisma.account), orderBy: { provider: "asc" } },
  { key: "session", model: dbDelegate(prisma.session), orderBy: { expires: "desc" } },
  {
    key: "verificationToken",
    model: dbDelegate(prisma.verificationToken),
    orderBy: { expires: "desc" },
  },
  { key: "category", model: dbDelegate(prisma.category), orderBy: { createdAt: "desc" } },
  { key: "brand", model: dbDelegate(prisma.brand), orderBy: { createdAt: "desc" } },
  { key: "product", model: dbDelegate(prisma.product), orderBy: { createdAt: "desc" } },
  {
    key: "productImage",
    model: dbDelegate(prisma.productImage),
    orderBy: { sortOrder: "asc" },
  },
  {
    key: "productVariant",
    model: dbDelegate(prisma.productVariant),
    orderBy: { createdAt: "desc" },
  },
  { key: "cart", model: dbDelegate(prisma.cart), orderBy: { updatedAt: "desc" } },
  { key: "cartItem", model: dbDelegate(prisma.cartItem), orderBy: { id: "asc" } },
  { key: "order", model: dbDelegate(prisma.order), orderBy: { createdAt: "desc" } },
  { key: "orderItem", model: dbDelegate(prisma.orderItem), orderBy: { id: "asc" } },
  { key: "payment", model: dbDelegate(prisma.payment), orderBy: { createdAt: "desc" } },
  { key: "address", model: dbDelegate(prisma.address), orderBy: { createdAt: "desc" } },
  { key: "review", model: dbDelegate(prisma.review), orderBy: { createdAt: "desc" } },
] satisfies { key: string; model: DbDelegate; orderBy: Record<string, "asc" | "desc"> }[];

const TABLE_BY_KEY = new Map(TABLES.map((table) => [table.key, table]));

// Admin-only: fetch table data or run readonly queries
export async function POST(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { action, table, take = 50, skip = 0 } = body;

  try {
    if (action === "tables") {
      return NextResponse.json({ tables: TABLES.map((item) => item.key) });
    }

    if (action === "browse" && table) {
      const config = TABLE_BY_KEY.get(table);
      if (!config) {
        return NextResponse.json({ error: "Unknown table" }, { status: 400 });
      }

      const [rows, count] = await Promise.all([
        config.model.findMany({
          take: clampPageSize(take),
          skip: Math.max(0, Number(skip) || 0),
          orderBy: config.orderBy,
        }),
        config.model.count(),
      ]);

      return NextResponse.json({ rows, count, table });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Query failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function clampPageSize(value: unknown) {
  const n = Number(value) || 50;
  return Math.min(Math.max(n, 1), 100);
}
