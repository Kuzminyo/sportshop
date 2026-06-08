import Image from "next/image";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { User as UserIcon } from "lucide-react";

export default async function AdminUsersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("Admin");

  const users = await prisma.user.findMany({
    take: 100,
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { orders: true } } },
  });

  return (
    <div className="p-6 sm:p-8 lg:p-10">
      <div className="mb-8">
        <span className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
          — {t("title")}
        </span>
        <h1 className="font-display mt-2 text-4xl sm:text-5xl">
          {t("nav.users")}
        </h1>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-surface-2 text-left text-[10px] font-bold uppercase tracking-wider text-muted">
                <th scope="col" aria-label="Аватар" className="w-16 px-4 py-3" />
                <th className="px-4 py-3">Користувач</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Роль</th>
                <th className="px-4 py-3 text-center">Замовлень</th>
                <th className="px-4 py-3">Зареєстрований</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr
                  key={u.id}
                  className="border-b border-border/60 last:border-b-0 transition-colors hover:bg-surface-2/50"
                >
                  <td className="px-4 py-3">
                    <div className="relative h-9 w-9 overflow-hidden rounded-full border border-border bg-background">
                      {u.image ? (
                        <Image
                          src={u.image}
                          alt={u.name ?? u.email ?? ""}
                          fill
                          sizes="36px"
                          className="object-cover"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-muted">
                          <UserIcon size={14} />
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm font-medium">
                    {u.name ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted">{u.email}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        u.role === "ADMIN"
                          ? "border-accent/40 bg-accent/15 text-accent"
                          : "border-zinc-500/30 bg-zinc-500/10 text-zinc-400"
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center font-semibold tabular-nums">
                    {u._count.orders}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {u.createdAt.toLocaleDateString("uk-UA")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
