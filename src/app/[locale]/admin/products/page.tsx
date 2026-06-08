import Image from "next/image";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { Pencil, Plus, Search } from "lucide-react";
import { LOW_STOCK } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { locale } = await params;
  const { q } = await searchParams;
  setRequestLocale(locale);

  const t = await getTranslations("Admin");

  const products = await prisma.product.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { brand: { name: { contains: q, mode: "insensitive" } } },
          ],
        }
      : undefined,
    take: 60,
    orderBy: { createdAt: "desc" },
    include: {
      brand: { select: { name: true } },
      category: { select: { name: true } },
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      variants: { select: { stock: true } },
    },
  });

  return (
    <div className="p-6 sm:p-8 lg:p-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
            — {t("title")}
          </span>
          <h1 className="font-display mt-2 text-4xl sm:text-5xl">
            {t("products.title")}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search form */}
          <form
            action="/admin/products"
            className="flex w-full max-w-sm items-center gap-2 rounded-full border border-border bg-surface px-4 py-2"
          >
            <Search size={16} className="text-muted" />
            <input
              type="search"
              name="q"
              aria-label={t("products.search")}
              defaultValue={q ?? ""}
              placeholder={t("products.search")}
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted/60"
            />
          </form>

          <Link
            href="/admin/products/new"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-accent-on transition-all hover:brightness-110"
          >
            <Plus size={14} />
            Новий товар
          </Link>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead>
              <tr className="border-b border-border bg-surface-2 text-left text-[10px] font-bold uppercase tracking-wider text-muted">
                <th scope="col" aria-label="Фото" className="w-16 px-4 py-3" />
                <th className="px-4 py-3">{t("products.table.name")}</th>
                <th className="px-4 py-3">{t("products.table.brand")}</th>
                <th className="px-4 py-3">{t("products.table.category")}</th>
                <th className="px-4 py-3 text-right">
                  {t("products.table.price")}
                </th>
                <th className="px-4 py-3 text-center">
                  {t("products.table.stock")}
                </th>
                <th className="px-4 py-3">{t("products.table.status")}</th>
                <th scope="col" aria-label="Дії" className="w-20 px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {products.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-16 text-center text-sm text-muted"
                  >
                    {t("products.empty")}
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const stock = p.variants.reduce((s, v) => s + v.stock, 0);
                  const stockTone =
                    stock === 0
                      ? "text-red-400"
                      : stock <= LOW_STOCK
                        ? "text-orange-400"
                        : "text-foreground";
                  return (
                    <tr
                      key={p.id}
                      className="border-b border-border/60 last:border-b-0 transition-colors hover:bg-surface-2/50"
                    >
                      <td className="px-4 py-3">
                        <div className="relative h-12 w-12 overflow-hidden rounded-lg bg-zinc-100">
                          {p.images[0]?.url && (
                            <Image
                              src={p.images[0].url}
                              alt={p.name}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/product/${p.slug}`}
                          target="_blank"
                          className="text-sm font-medium transition-colors hover:text-accent"
                        >
                          {p.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-sm text-muted">
                        {p.brand.name}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted">
                        {p.category.name}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <p className="font-semibold tabular-nums">
                          {p.basePrice.toLocaleString("uk-UA")} ₴
                        </p>
                        {p.oldPrice && p.oldPrice > p.basePrice && (
                          <p className="text-xs text-muted line-through">
                            {p.oldPrice.toLocaleString("uk-UA")} ₴
                          </p>
                        )}
                      </td>
                      <td
                        className={`px-4 py-3 text-center font-semibold tabular-nums ${stockTone}`}
                      >
                        {stock}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          <Pill
                            color={p.isActive ? "emerald" : "zinc"}
                            label={
                              p.isActive
                                ? t("products.active")
                                : t("products.inactive")
                            }
                          />
                          {p.onSale && (
                            <Pill color="accent" label={t("products.onSale")} />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/products/${p.slug}/edit`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-colors hover:border-accent hover:text-accent"
                        >
                          <Pencil size={11} />
                          Редагувати
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Pill({
  color,
  label,
}: {
  color: "emerald" | "zinc" | "accent";
  label: string;
}) {
  const styles: Record<typeof color, string> = {
    emerald: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    zinc: "bg-zinc-500/10 text-zinc-400 border-zinc-500/30",
    accent: "bg-accent/15 text-accent border-accent/40",
  };
  return (
    <span
      className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${styles[color]}`}
    >
      {label}
    </span>
  );
}
