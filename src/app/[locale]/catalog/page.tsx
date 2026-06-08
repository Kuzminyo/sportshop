import { getTranslations, setRequestLocale } from "next-intl/server";
import { SearchX } from "lucide-react";
import {
  getProducts,
  getFilterMeta,
  type SortOption,
  type CatalogParams,
} from "@/lib/products";
import { ProductCard } from "@/components/product/ProductCard";
import { Filters, type CurrentFilters } from "@/components/catalog/Filters";

export const dynamic = "force-dynamic";
import { SortSelect } from "@/components/catalog/SortSelect";
import { Pagination } from "@/components/catalog/Pagination";

type RawParams = Record<string, string | string[] | undefined>;

function arr(v: string | string[] | undefined): string[] {
  if (!v) return [];
  return Array.isArray(v) ? v : [v];
}
function one(v: string | string[] | undefined): string | undefined {
  if (!v) return undefined;
  return Array.isArray(v) ? v[0] : v;
}
function num(v: string | string[] | undefined): number | undefined {
  const s = one(v);
  if (!s) return undefined;
  const n = Number(s);
  return isNaN(n) ? undefined : n;
}

export default async function CatalogPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<RawParams>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("Catalog");

  const catalogParams: CatalogParams = {
    category: one(sp.category),
    brand: arr(sp.brand),
    size: arr(sp.size),
    color: arr(sp.color),
    sale: one(sp.sale) === "true",
    sort: one(sp.sort) as SortOption | undefined,
    minPrice: num(sp.minPrice),
    maxPrice: num(sp.maxPrice),
    q: one(sp.q),
    page: num(sp.page) ?? 1,
  };

  const [data, meta] = await Promise.all([
    getProducts(catalogParams),
    getFilterMeta(catalogParams.category),
  ]);

  const current: CurrentFilters = {
    category: catalogParams.category,
    brand: catalogParams.brand ?? [],
    size: catalogParams.size ?? [],
    color: catalogParams.color ?? [],
    sale: !!catalogParams.sale,
    minPrice: catalogParams.minPrice,
    maxPrice: catalogParams.maxPrice,
    q: catalogParams.q,
    sort: catalogParams.sort,
  };

  // baseQuery для пагінації (без page)
  const baseSp = new URLSearchParams();
  if (current.category) baseSp.set("category", current.category);
  current.brand.forEach((b) => baseSp.append("brand", b));
  current.size.forEach((s) => baseSp.append("size", s));
  current.color.forEach((c) => baseSp.append("color", c));
  if (current.sale) baseSp.set("sale", "true");
  if (current.minPrice != null) baseSp.set("minPrice", String(current.minPrice));
  if (current.maxPrice != null) baseSp.set("maxPrice", String(current.maxPrice));
  if (current.q) baseSp.set("q", current.q);
  if (current.sort) baseSp.set("sort", current.sort);

  const heading = current.q
    ? `${t("searchResults")}: "${current.q}"`
    : meta.categories.find((c) => c.slug === current.category)?.name ??
      t("title");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <header className="mb-8">
        <h1 className="font-display text-4xl sm:text-5xl">{heading}</h1>
        <p className="mt-2 text-muted">{t("found", { count: data.total })}</p>
      </header>

      <div className="flex gap-8">
        <Filters meta={meta} current={current} />

        <div className="min-w-0 flex-1">
          {/* Toolbar */}
          <div className="mb-6 flex items-center justify-between gap-4">
            <span className="text-sm text-muted lg:hidden">
              {t("found", { count: data.total })}
            </span>
            <div className="ml-auto">
              <SortSelect value={current.sort} />
            </div>
          </div>

          {data.products.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-border bg-surface py-24 text-center">
              <SearchX size={48} className="text-muted" />
              <h2 className="mt-4 font-display text-2xl">{t("emptyTitle")}</h2>
              <p className="mt-2 max-w-sm text-muted">{t("emptyText")}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
              {data.products.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          )}

          <Pagination
            page={data.page}
            pageCount={data.pageCount}
            baseQuery={baseSp.toString()}
          />
        </div>
      </div>
    </div>
  );
}
