import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Lightweight autocomplete search.
 * Returns up to 8 products + 3 brands + 3 categories matching `q`.
 * Case-insensitive substring match across name/brand/category names.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim();

  if (q.length < 2) {
    return NextResponse.json({ products: [], brands: [], categories: [] });
  }

  const [products, brands, categories] = await Promise.all([
    prisma.product.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { brand: { name: { contains: q, mode: "insensitive" } } },
        ],
      },
      take: 8,
      orderBy: [{ isFeatured: "desc" }, { reviewCount: "desc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        basePrice: true,
        oldPrice: true,
        onSale: true,
        brand: { select: { name: true } },
        images: {
          orderBy: { sortOrder: "asc" },
          take: 1,
          select: { url: true },
        },
      },
    }),
    prisma.brand.findMany({
      where: { name: { contains: q, mode: "insensitive" } },
      take: 3,
      select: { name: true, slug: true },
    }),
    prisma.category.findMany({
      where: { name: { contains: q, mode: "insensitive" } },
      take: 3,
      select: { name: true, slug: true },
    }),
  ]);

  return NextResponse.json({
    products: products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      brand: p.brand.name,
      price: p.basePrice,
      oldPrice: p.oldPrice,
      onSale: p.onSale,
      image: p.images[0]?.url ?? null,
    })),
    brands,
    categories,
  });
}
