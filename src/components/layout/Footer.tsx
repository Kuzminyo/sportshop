import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

const COLUMNS = [
  {
    title: "shop",
    links: [
      { key: "sneakers", href: "/catalog?category=sneakers" },
      { key: "clothing", href: "/catalog?category=clothing" },
      { key: "accessories", href: "/catalog?category=accessories" },
      { key: "sale", href: "/catalog?sale=true" },
    ],
  },
  {
    title: "help",
    links: [
      { key: "delivery", href: "/help/delivery" },
      { key: "returns", href: "/help/returns" },
      { key: "sizes", href: "/help/sizes" },
      { key: "contacts", href: "/help/contacts" },
    ],
  },
  {
    title: "company",
    links: [
      { key: "about", href: "/about" },
      { key: "stores", href: "/stores" },
      { key: "careers", href: "/careers" },
      { key: "blog", href: "/blog" },
    ],
  },
] as const;

export async function Footer() {
  const t = await getTranslations("Footer");

  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-5">
          {/* Brand + newsletter */}
          <div className="col-span-2">
            <span className="font-display text-2xl">
              SPORT<span className="text-accent">SHOP</span>
            </span>
            <p className="mt-3 max-w-xs text-sm text-muted">{t("tagline")}</p>
            <form className="mt-5 flex max-w-sm gap-2">
              <input
                type="email"
                aria-label={t("subscribe")}
                placeholder={t("emailPlaceholder")}
                className="h-11 flex-1 rounded-full border border-border bg-background px-4 text-sm outline-none transition-colors focus:border-accent"
              />
              <button
                type="submit"
                className="h-11 shrink-0 rounded-full bg-accent px-5 text-sm font-semibold text-accent-foreground transition-transform hover:scale-105"
              >
                {t("subscribe")}
              </button>
            </form>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-foreground">
                {t(col.title)}
              </h4>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.key}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted transition-colors hover:text-accent"
                    >
                      {t(`links.${link.key}`)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-sm text-muted sm:flex-row">
          <p>{t("copyright", { year: new Date().getFullYear() })}</p>
          <div className="flex items-center gap-4">
            <span>{t("payment")}</span>
            <span className="rounded bg-surface-2 px-2 py-1 text-xs">Visa</span>
            <span className="rounded bg-surface-2 px-2 py-1 text-xs">
              Mastercard
            </span>
            <span className="rounded bg-surface-2 px-2 py-1 text-xs">
              Apple Pay
            </span>
            <span className="rounded bg-surface-2 px-2 py-1 text-xs">
              Google Pay
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
