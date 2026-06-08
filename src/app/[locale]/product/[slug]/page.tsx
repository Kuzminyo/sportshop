import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { auth } from "@/auth";
import { getProductBySlug, getRelatedProducts } from "@/lib/products";
import {
  getReviews,
  getReviewStats,
  userReviewFor,
} from "@/lib/reviews";
import { ProductDetail } from "@/components/product/ProductDetail";
import { ProductCard } from "@/components/product/ProductCard";
import { ReviewsSection } from "@/components/reviews/ReviewsSection";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};
  return {
    title: product.name,
    description: product.description.slice(0, 160),
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Product");

  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [related, reviews, stats, session] = await Promise.all([
    getRelatedProducts(product.categoryId, product.id),
    getReviews(product.id, "newest", 10),
    getReviewStats(product.id),
    auth(),
  ]);

  const userReview = session?.user?.id
    ? await userReviewFor(session.user.id, product.id)
    : null;

  const detail = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    brand: product.brand.name,
    basePrice: product.basePrice,
    oldPrice: product.oldPrice,
    onSale: product.onSale,
    rating: product.rating,
    reviewCount: product.reviewCount,
    images: product.images.map((i) => ({ url: i.url, alt: i.alt })),
    variants: product.variants.map((v) => ({
      id: v.id,
      size: v.size,
      color: v.color,
      colorHex: v.colorHex,
      price: v.price,
      stock: v.stock,
    })),
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Breadcrumbs */}
      <nav className="mb-8 flex items-center gap-1.5 text-sm text-muted">
        <Link href="/" className="transition-colors hover:text-accent">
          {t("home")}
        </Link>
        <ChevronRight size={14} />
        <Link
          href={`/catalog?category=${product.category.slug}`}
          className="transition-colors hover:text-accent"
        >
          {product.category.name}
        </Link>
        <ChevronRight size={14} />
        <span className="truncate text-foreground">{product.name}</span>
      </nav>

      <ProductDetail product={detail} />

      {/* Reviews */}
      <ReviewsSection
        productId={product.id}
        productSlug={product.slug}
        initialReviews={reviews}
        stats={stats}
        userHasReview={!!userReview}
      />

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="font-display mb-6 text-3xl">{t("related")}</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
            {related.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
