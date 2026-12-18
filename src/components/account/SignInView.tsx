"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { signIn } from "next-auth/react";
import { Check, Loader2 } from "lucide-react";

export function SignInView({
  callbackUrl,
  demoEnabled = false,
}: {
  callbackUrl: string;
  demoEnabled?: boolean;
}) {
  const t = useTranslations("Account");
  const [loading, setLoading] = useState(false);

  function handleGoogleSignIn() {
    setLoading(true);
    signIn("google", { callbackUrl });
  }

  function handleDemoSignIn(role: "ADMIN" | "CUSTOMER") {
    setLoading(true);
    signIn("demo", {
      role,
      callbackUrl: role === "ADMIN" ? "/admin" : callbackUrl,
    });
  }

  const benefits = [
    t("signInBenefit1"),
    t("signInBenefit2"),
    t("signInBenefit3"),
    t("signInBenefit4"),
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="relative"
    >
      {/* Background glow */}
      <div className="absolute inset-0 -z-10 blur-3xl">
        <div className="mx-auto h-64 w-64 rounded-full bg-accent/15" />
      </div>

      <div className="rounded-3xl border border-border bg-surface p-8 sm:p-10">
        <div className="text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
            — SPORTSHOP
          </span>
          <h1 className="font-display mt-3 text-4xl leading-none sm:text-5xl">
            {t("signInTitle")}
          </h1>
          <p className="mt-3 text-sm text-muted">{t("signInSubtitle")}</p>
        </div>

        {/* Benefits */}
        <ul className="mt-8 space-y-3">
          {benefits.map((b, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.15 + i * 0.05 }}
              className="flex items-center gap-3"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Check size={12} strokeWidth={3} />
              </span>
              <span className="text-sm">{b}</span>
            </motion.li>
          ))}
        </ul>

        {/* Google button */}
        <button
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="mt-8 flex w-full items-center justify-center gap-3 rounded-full bg-foreground px-6 py-4 text-sm font-bold uppercase tracking-wider text-background transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70"
        >
          {loading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <GoogleLogo />
          )}
          {t("signInGoogle")}
        </button>

        {demoEnabled && (
          <div className="mt-6 border-t border-border pt-6">
            <p className="text-center text-xs font-semibold uppercase tracking-wider text-muted">
              {t("signInDemoTitle")}
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <button
                onClick={() => handleDemoSignIn("ADMIN")}
                disabled={loading}
                className="rounded-full bg-accent px-4 py-3 text-sm font-bold text-accent-foreground transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70"
              >
                {t("signInDemoAdmin")}
              </button>
              <button
                onClick={() => handleDemoSignIn("CUSTOMER")}
                disabled={loading}
                className="rounded-full border border-border px-4 py-3 text-sm font-bold transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70"
              >
                {t("signInDemoCustomer")}
              </button>
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-xs text-muted">
          🔒 Захищено OAuth 2.0
        </p>
      </div>
    </motion.div>
  );
}

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.26 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}
