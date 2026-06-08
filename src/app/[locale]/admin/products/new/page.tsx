import { ArrowLeft } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  createProductAction,
  getBrandsAndCategories,
} from "@/lib/admin-products";
import { ProductForm } from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";

export default async function NewProductPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const { brands, categories } = await getBrandsAndCategories();

  return (
    <div className="p-6 sm:p-8 lg:p-10">
      <Link
        href="/admin/products"
        className="mb-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted transition-colors hover:text-accent"
      >
        <ArrowLeft size={14} /> Усі товари
      </Link>

      <div className="mb-8">
        <span className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
          — Адмін-панель
        </span>
        <h1 className="font-display mt-2 text-4xl sm:text-5xl">Новий товар</h1>
        <p className="mt-2 text-sm text-muted">
          Заповни поля і натисни «Створити товар». Slug згенерується автоматично.
        </p>
      </div>

      <ProductForm
        mode="create"
        brands={brands}
        categories={categories}
        action={createProductAction}
      />
    </div>
  );
}
