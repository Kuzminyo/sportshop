import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Hero } from "@/components/home/Hero";
import { BrandMarquee } from "@/components/home/BrandMarquee";
import { CategoryGrid } from "@/components/home/CategoryGrid";

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Promo");

  return (
    <>
      <Hero />
      <BrandMarquee />
      <CategoryGrid />

      {/* Promo banner */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-r from-surface to-background p-10 sm:p-16">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-accent/20 blur-[100px]" />
          <div className="relative max-w-lg">
            <h2 className="font-display text-4xl sm:text-5xl">{t("title")}</h2>
            <p className="mt-4 text-muted">{t("text")}</p>
            <Link
              href="/account"
              className="mt-7 inline-flex items-center rounded-full bg-accent px-7 py-3.5 font-semibold text-accent-foreground transition-transform hover:scale-105"
            >
              {t("cta")}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
