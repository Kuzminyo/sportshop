import { prisma } from "@/lib/prisma";

export type BrandSummary = {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  description: string | null;
  productCount: number;
  saleCount: number;
  /** sample product images for visual preview */
  previewImages: string[];
};

/**
 * Fetch every brand with product/sale counts and a few sample images
 * for the brand card preview. Sorted by product count desc.
 */
export async function getBrands(): Promise<BrandSummary[]> {
  const brands = await prisma.brand.findMany({
    include: {
      products: {
        where: { isActive: true },
        select: {
          onSale: true,
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
        },
        take: 50, // enough to pick a few previews
      },
    },
  });

  return brands
    .map<BrandSummary>((b) => {
      let saleCount = 0;
      const images: string[] = [];
      for (const p of b.products) {
        if (p.onSale) saleCount++;
        const img = p.images[0]?.url;
        if (img && images.length < 4) images.push(img);
      }
      return {
        id: b.id,
        name: b.name,
        slug: b.slug,
        logo: b.logo,
        description: b.description,
        productCount: b.products.length,
        saleCount,
        previewImages: images,
      };
    })
    .filter((b) => b.productCount > 0)
    .sort((a, b) => b.productCount - a.productCount);
}

/**
 * Aggregate stats for the page hero.
 */
export async function getBrandStats() {
  const [brandsCount, productsCount, saleCount] = await Promise.all([
    prisma.brand.count(),
    prisma.product.count({ where: { isActive: true } }),
    prisma.product.count({ where: { isActive: true, onSale: true } }),
  ]);
  return { brandsCount, productsCount, saleCount };
}
