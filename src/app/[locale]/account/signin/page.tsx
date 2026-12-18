import { setRequestLocale, getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { auth, isGoogleLoginEnabled } from "@/auth";
import { SignInView } from "@/components/account/SignInView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Account" });
  return { title: t("signInTitle") };
}

export default async function SignInPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { locale } = await params;
  const { callbackUrl } = await searchParams;
  setRequestLocale(locale);

  // Already signed in → go straight to account
  const session = await auth();
  if (session?.user) {
    redirect(locale === "uk" ? "/account" : "/en/account");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6 lg:py-24">
      <SignInView
        callbackUrl={callbackUrl ?? "/account"}
        googleEnabled={isGoogleLoginEnabled()}
      />
    </div>
  );
}
