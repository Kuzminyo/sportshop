import { prisma } from "@/lib/prisma";

// Типи where/orderBy виводимо з сигнатури клієнта (без Prisma namespace)
type ProductFindArgs = NonNullable<
  Parameters<typeof prisma.product.findMany>[0]
>;
type ProductWhere = NonNullable<ProductFindArgs["where"]>;
type ProductOrderBy = ProductFindArgs["orderBy"];

export const PAGE_SIZE = 12;

export type SortOption =
  | "new"
  | "price-asc"
  | "price-desc"
  | "popular"
  | "rating";

export type CatalogParams = {
  category?: string;
  brand?: string[];
  size?: string[];
  color?: string[];
  sale?: boolean;
  sort?: SortOption;
  minPrice?: number;
  maxPrice?: number;
  q?: string;
  page?: number;
};

function buildWhere(p: CatalogParams): ProductWhere {
  const and: ProductWhere[] = [];

  if (p.category) and.push({ category: { slug: p.category } });
  if (p.brand?.length) and.push({ brand: { slug: { in: p.brand } } });
  if (p.sale) and.push({ onSale: true });
  if (p.q) and.push({ name: { contains: p.q, mode: "insensitive" } });
  if (p.minPrice != null) and.push({ basePrice: { gte: p.minPrice } });
  if (p.maxPrice != null) and.push({ basePrice: { lte: p.maxPrice } });
  if (p.size?.length)
    and.push({ variants: { some: { size: { in: p.size } } } });
  if (p.color?.length)
    and.push({ variants: { some: { color: { in: p.color } } } });

  return { isActive: true, ...(and.length ? { AND: and } : {}) };
}

function buildOrderBy(sort?: SortOption): ProductOrderBy {
  switch (sort) {
    case "price-asc":
      return { basePrice: "asc" };
    case "price-desc":
      return { basePrice: "desc" };
    case "popular":
      return { reviewCount: "desc" };
    case "rating":
      return { rating: "desc" };
    case "new":
    default:
      return [{ isFeatured: "desc" }, { createdAt: "desc" }];
  }
}

type ProductRow = {
  id: string;
  name: string;
  slug: string;
  brand: { name: string; slug: string };
  basePrice: number;
  oldPrice: number | null;
  onSale: boolean;
  rating: number;
  reviewCount: number;
  images: { url: string }[];
  variants: { color: string; colorHex: string | null; stock: number }[];
};

function mapProductItem(pr: ProductRow) {
  const colorsMap = new Map<string, string | null>();
  let inStock = false;
  for (const v of pr.variants) {
    if (!colorsMap.has(v.color)) colorsMap.set(v.color, v.colorHex);
    if (v.stock > 0) inStock = true;
  }
  return {
    id: pr.id,
    name: pr.name,
    slug: pr.slug,
    brand: pr.brand.name,
    price: pr.basePrice,
    oldPrice: pr.oldPrice,
    onSale: pr.onSale,
    rating: pr.rating,
    reviewCount: pr.reviewCount,
    image: pr.images[0]?.url ?? null,
    colors: [...colorsMap.entries()].map(([name, hex]) => ({ name, hex })),
    inStock,
  };
}

export async function getProducts(params: CatalogParams) {
  const where = buildWhere(params);
  const page = Math.max(1, params.page ?? 1);

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: buildOrderBy(params.sort),
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        brand: { select: { name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        variants: {
          select: { color: true, colorHex: true, stock: true },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);

  const products = items.map(mapProductItem);

  return {
    products,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export type CatalogProduct = Awaited<
  ReturnType<typeof getProducts>
>["products"][number];

/** Дані для панелі фільтрів. sizes — релевантні обраній категорії. */
export async function getFilterMeta(categorySlug?: string) {
  const variantWhere = categorySlug
    ? { product: { category: { slug: categorySlug }, isActive: true } }
    : { product: { isActive: true } };

  const [categories, brands, sizeGroups, colorGroups, priceAgg] =
    await Promise.all([
      prisma.category.findMany({
        orderBy: { sortOrder: "asc" },
        select: { name: true, slug: true },
      }),
      prisma.brand.findMany({
        orderBy: { name: "asc" },
        select: { name: true, slug: true },
      }),
      prisma.productVariant.groupBy({
        by: ["size"],
        where: variantWhere,
      }),
      prisma.productVariant.groupBy({
        by: ["color", "colorHex"],
        where: { product: { isActive: true } },
      }),
      prisma.product.aggregate({
        where: { isActive: true },
        _min: { basePrice: true },
        _max: { basePrice: true },
      }),
    ]);

  const sizes = sizeGroups
    .map((g) => g.size)
    .sort((a, b) => {
      const na = Number(a);
      const nb = Number(b);
      if (!isNaN(na) && !isNaN(nb)) return na - nb;
      return a.localeCompare(b);
    });

  const colorsMap = new Map<string, string | null>();
  for (const g of colorGroups) {
    if (!colorsMap.has(g.color)) colorsMap.set(g.color, g.colorHex);
  }
  const colors = [...colorsMap.entries()].map(([name, hex]) => ({ name, hex }));

  return {
    categories,
    brands,
    sizes,
    colors,
    priceMin: priceAgg._min.basePrice ?? 0,
    priceMax: priceAgg._max.basePrice ?? 10000,
  };
}

export async function getProductBySlug(slug: string) {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      brand: true,
      category: true,
      images: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: { size: "asc" } },
    },
  });
  return product;
}

export async function getRelatedProducts(
  categoryId: string,
  excludeId: string
) {
  const items = await prisma.product.findMany({
    where: { categoryId, isActive: true, id: { not: excludeId } },
    take: 4,
    orderBy: { reviewCount: "desc" },
    include: {
      brand: { select: { name: true, slug: true } },
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      variants: { select: { color: true, colorHex: true, stock: true } },
    },
  });

  return items.map(mapProductItem);
}
