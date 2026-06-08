import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  getBrandsAndCategories,
  getProductForEdit,
  updateProductAction,
} from "@/lib/admin-products";
import { ProductForm } from "@/components/admin/ProductForm";
import { DeleteProductButton } from "@/components/admin/DeleteProductButton";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ created?: string; updated?: string }>;
}) {
  const { locale, slug } = await params;
  const { created, updated } = await searchParams;
  setRequestLocale(locale);

  const [product, { brands, categories }] = await Promise.all([
    getProductForEdit(slug),
    getBrandsAndCategories(),
  ]);

  if (!product) notFound();

  return (
    <div className="p-6 sm:p-8 lg:p-10">
      <Link
        href="/admin/products"
        className="mb-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted transition-colors hover:text-accent"
      >
        <ArrowLeft size={14} /> Усі товари
      </Link>

      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
            — Редагування товару
          </span>
          <h1 className="font-display mt-2 text-4xl sm:text-5xl">
            {product.name}
          </h1>
          <p className="mt-2 flex items-center gap-3 text-sm text-muted">
            <span className="font-mono">/{product.slug}</span>
            <Link
              href={`/product/${product.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1 transition-colors hover:text-accent"
            >
              <ExternalLink size={12} /> Дивитися на сайті
            </Link>
          </p>
        </div>

        <DeleteProductButton productId={product.id} productName={product.name} />
      </div>

      {(created || updated) && (
        <div className="mb-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {created ? "Товар створено ✓" : "Зміни збережено ✓"}
        </div>
      )}

      <ProductForm
        mode="edit"
        initial={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          description: product.description,
          gender: product.gender,
          brandId: product.brandId,
          categoryId: product.categoryId,
          basePrice: product.basePrice,
          oldPrice: product.oldPrice,
          onSale: product.onSale,
          isActive: product.isActive,
          isFeatured: product.isFeatured,
          images: product.images.map((i) => ({ url: i.url, alt: i.alt })),
          variants: product.variants.map((v) => ({
            id: v.id,
            size: v.size,
            color: v.color,
            colorHex: v.colorHex,
            price: v.price,
            stock: v.stock,
          })),
        }}
        brands={brands}
        categories={categories}
        action={updateProductAction}
      />
    </div>
  );
}
