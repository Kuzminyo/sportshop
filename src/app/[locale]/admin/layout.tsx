import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminShell } from "@/components/admin/AdminShell";
import { setRequestLocale } from "next-intl/server";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await auth();

  if (!session?.user) {
    const back = encodeURIComponent(locale === "uk" ? "/admin" : "/en/admin");
    redirect(
      `${locale === "uk" ? "" : "/en"}/account/signin?callbackUrl=${back}`,
    );
  }

  if (session.user.role !== "ADMIN") {
    redirect(locale === "uk" ? "/" : "/en");
  }

  return (
    <AdminShell
      user={{
        name: session.user.name ?? "",
        email: session.user.email ?? "",
        image: session.user.image ?? null,
      }}
    >
      {children}
    </AdminShell>
  );
}
