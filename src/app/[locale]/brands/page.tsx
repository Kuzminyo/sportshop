import { setRequestLocale, getTranslations } from "next-intl/server";
import { getBrands, getBrandStats } from "@/lib/brands";
import { BrandsView } from "@/components/brands/BrandsView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Brands" });
  return { title: t("title") };
}

export default async function BrandsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [brands, stats] = await Promise.all([getBrands(), getBrandStats()]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <BrandsView brands={brands} stats={stats} />
    </div>
  );
}
