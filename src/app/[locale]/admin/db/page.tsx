import { setRequestLocale } from "next-intl/server";
import { DbExplorer } from "@/components/admin/DbExplorer";

export const dynamic = "force-dynamic";

export default async function AdminDbPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="p-6 sm:p-8 lg:p-10">
      <div className="mb-8">
        <span className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
          — Адмін-панель
        </span>
        <h1 className="font-display mt-2 text-4xl sm:text-5xl">База даних</h1>
        <p className="mt-2 text-sm text-muted">
          Оберіть таблицю для перегляду або виконайте SQL-запит.
        </p>
      </div>

      <DbExplorer />
    </div>
  );
}
