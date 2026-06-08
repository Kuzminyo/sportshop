"use client";

import { useTranslations } from "next-intl";
import { ArrowDownUp } from "lucide-react";
import { useRouter } from "@/i18n/navigation";

const OPTIONS = ["new", "popular", "rating", "price-asc", "price-desc"] as const;

export function SortSelect({ value }: { value?: string }) {
  const t = useTranslations("Catalog.sort");
  const router = useRouter();

  const onChange = (val: string) => {
    const sp = new URLSearchParams(
      typeof window !== "undefined" ? window.location.search : ""
    );
    sp.set("sort", val);
    sp.delete("page");
    router.push(`/catalog?${sp.toString()}`);
  };

  return (
    <label className="flex items-center gap-2 text-sm">
      <ArrowDownUp size={16} className="text-muted" />
      <select
        value={value ?? "new"}
        onChange={(e) => onChange(e.target.value)}
        className="cursor-pointer rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
      >
        {OPTIONS.map((o) => (
          <option key={o} value={o} className="bg-surface">
            {t(o)}
          </option>
        ))}
      </select>
    </label>
  );
}
