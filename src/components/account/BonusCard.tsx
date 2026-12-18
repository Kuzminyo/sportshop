"use client";

import { useLocale, useTranslations } from "next-intl";
import { Gift } from "lucide-react";

export type BonusTxRow = {
  id: string;
  type: "WELCOME" | "EARN" | "SPEND" | "REFUND" | "REVOKE";
  amount: number;
  description: string | null;
  createdAt: string;
};

export function BonusCard({
  balance,
  transactions,
  rules,
}: {
  balance: number;
  transactions: BonusTxRow[];
  rules: { earnPercent: number; maxSpendPercent: number };
}) {
  const t = useTranslations("Account");
  const locale = useLocale();
  const dateFmt = (iso: string) =>
    new Date(iso).toLocaleDateString(locale === "uk" ? "uk-UA" : "en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  return (
    <section className="mb-10 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      {/* Balance */}
      <div className="rounded-2xl border border-accent/40 bg-accent/10 p-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-accent">
          <Gift size={14} /> {t("bonusTitle")}
        </div>
        <p className="font-display mt-3 text-5xl leading-none tabular-nums">
          {balance.toLocaleString("uk-UA")}
        </p>
        <p className="mt-1 text-sm text-muted">{t("bonusBalanceHint")}</p>
        <ul className="mt-5 space-y-1.5 text-sm text-muted">
          <li>• {t("bonusRuleEarn", { percent: rules.earnPercent })}</li>
          <li>• {t("bonusRuleSpend", { percent: rules.maxSpendPercent })}</li>
        </ul>
      </div>

      {/* History */}
      <div className="rounded-2xl border border-border bg-surface p-6">
        <h3 className="font-display text-lg">{t("bonusHistory")}</h3>
        {transactions.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{t("bonusHistoryEmpty")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {transactions.map((tx) => (
              <li
                key={tx.id}
                className="flex items-center justify-between gap-4 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm">
                    {tx.description ?? t(`bonusType.${tx.type}`)}
                  </p>
                  <p className="text-xs text-muted">
                    {t(`bonusType.${tx.type}`)} · {dateFmt(tx.createdAt)}
                  </p>
                </div>
                <span
                  className={`shrink-0 font-bold tabular-nums ${
                    tx.amount >= 0 ? "text-accent" : "text-red-400"
                  }`}
                >
                  {tx.amount > 0 ? "+" : ""}
                  {tx.amount.toLocaleString("uk-UA")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
