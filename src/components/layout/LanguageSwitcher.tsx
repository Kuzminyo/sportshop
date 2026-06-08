"use client";

import { useLocale } from "next-intl";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

const LABELS: Record<string, string> = { uk: "UA", en: "EN" };

export function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const switchTo = (next: string) => {
    if (next === locale) return;
    // зберігаємо query-параметри (фільтри каталогу тощо)
    const search =
      typeof window !== "undefined" ? window.location.search : "";
    startTransition(() => {
      router.replace(`${pathname}${search}`, { locale: next });
    });
  };

  return (
    <fieldset
      className="flex items-center rounded-full border border-border bg-surface p-0.5 text-xs font-semibold"
      aria-label="Language"
    >
      {routing.locales.map((loc) => (
        <button
          key={loc}
          onClick={() => switchTo(loc)}
          disabled={isPending}
          aria-pressed={loc === locale}
          className={`rounded-full px-2.5 py-1 transition-colors ${
            loc === locale
              ? "bg-accent text-accent-foreground"
              : "text-muted hover:text-foreground"
          }`}
        >
          {LABELS[loc] ?? loc.toUpperCase()}
        </button>
      ))}
    </fieldset>
  );
}
