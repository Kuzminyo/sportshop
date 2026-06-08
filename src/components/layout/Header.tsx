"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Heart, Search, ShoppingBag, User, Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useSession } from "next-auth/react";
import { Link } from "@/i18n/navigation";
import { useCart } from "@/store/cart";
import { useWishlist } from "@/store/wishlist";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { SearchDialog } from "@/components/search/SearchDialog";

const NAV = [
  { key: "new", href: "/catalog?sort=new" },
  { key: "sneakers", href: "/catalog?category=sneakers" },
  { key: "clothing", href: "/catalog?category=clothing" },
  { key: "accessories", href: "/catalog?category=accessories" },
  { key: "brands", href: "/brands" },
  { key: "sale", href: "/catalog?sale=true", accent: true },
] as const;

export function Header() {
  const t = useTranslations("Header");
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const count = useCart((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const wishCount = useWishlist((s) => s.items.length);
  const [mounted, setMounted] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { data: session } = useSession();
  const pathname = usePathname();

  // Hide customer header on admin routes
  const isAdmin = pathname.replace(/^\/en/, "").startsWith("/admin");

  // Ctrl/Cmd+K hotkey to open search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const promo = [
    t("promo.shipping"),
    t("promo.collection"),
    t("promo.secondPair"),
    t("promo.returns"),
  ];

  if (isAdmin) return null;

  return (
    <header className="sticky top-0 z-50">
      <PromoBar messages={promo} />

      {/* Main bar */}
      <div
        className={`transition-all duration-300 ${
          scrolled
            ? "glass border-b border-border"
            : "bg-background border-b border-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <span className="font-display text-2xl leading-none">
              SPORT<span className="text-accent">SHOP</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-7 lg:flex">
            {NAV.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className={`group relative text-sm font-medium transition-colors hover:text-foreground ${
                  "accent" in item && item.accent ? "text-accent" : "text-muted"
                }`}
              >
                {t(`nav.${item.key}`)}
                <span className="absolute -bottom-1 left-0 h-0.5 w-0 bg-accent transition-all duration-300 group-hover:w-full" />
              </Link>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-1 sm:gap-2">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t("search")}
              className="rounded-full p-2.5 text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
            >
              <Search size={20} />
            </button>
            {session?.user?.role === "ADMIN" && (
              <Link
                href="/admin"
                className="hidden rounded-full border border-accent/40 bg-accent/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-accent transition-colors hover:bg-accent hover:text-accent-foreground sm:inline-flex"
              >
                Admin
              </Link>
            )}
            <Link
              href={session?.user ? "/account" : "/account/signin"}
              aria-label={t("account")}
              className="relative hidden overflow-hidden rounded-full p-1 text-muted transition-colors hover:bg-surface-2 hover:text-foreground sm:block"
            >
              {session?.user?.image ? (
                <span className="block h-8 w-8 overflow-hidden rounded-full ring-2 ring-accent/0 transition-all hover:ring-accent/60">
                  <Image
                    src={session.user.image}
                    alt={session.user.name ?? ""}
                    width={32}
                    height={32}
                    className="h-full w-full object-cover"
                  />
                </span>
              ) : (
                <span className="flex h-8 w-8 items-center justify-center">
                  <User size={20} />
                </span>
              )}
            </Link>
            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative hidden rounded-full p-2.5 text-muted transition-colors hover:bg-surface-2 hover:text-foreground sm:block"
            >
              <Heart size={20} />
              {mounted && wishCount > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white"
                >
                  {wishCount}
                </motion.span>
              )}
            </Link>
            <Link
              href="/cart"
              aria-label={t("cart")}
              className="relative rounded-full p-2.5 text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
            >
              <ShoppingBag size={20} />
              {mounted && count > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-accent-foreground"
                >
                  {count}
                </motion.span>
              )}
            </Link>
            <button
              aria-label={t("menu")}
              onClick={() => setMenuOpen(true)}
              className="rounded-full p-2.5 text-muted transition-colors hover:bg-surface-2 hover:text-foreground lg:hidden"
            >
              <Menu size={20} />
            </button>
          </div>
        </div>
      </div>

      <MobileMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        session={session}
        t={t}
      />

      {/* Search dialog (Ctrl/Cmd+K) */}
      <SearchDialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
      />
    </header>
  );
}

function PromoBar({ messages }: { messages: string[] }) {
  return (
    <div className="overflow-hidden bg-accent text-accent-foreground">
      <div className="flex w-max animate-marquee whitespace-nowrap py-1.5 text-xs font-semibold uppercase tracking-wider">
        {Array.from({ length: 2 }).map((_, b) => (
          <div key={b} className="flex">
            {messages.map((text, i) => (
              <span key={i} className="mx-6 flex items-center gap-6">
                {text} <span className="text-accent-foreground/50">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function MobileMenu({
  open,
  onClose,
  session,
  t,
}: {
  open: boolean;
  onClose: () => void;
  session: ReturnType<typeof useSession>["data"];
  t: ReturnType<typeof useTranslations>;
}) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60 lg:hidden"
          />
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 z-50 flex h-full w-72 flex-col bg-surface p-6 lg:hidden"
          >
            <div className="mb-8 flex items-center justify-between">
              <span className="font-display text-xl">{t("menu")}</span>
              <button
                onClick={onClose}
                className="rounded-full p-2 text-muted hover:bg-surface-2"
              >
                <X size={20} />
              </button>
            </div>
            <nav className="flex flex-col gap-1">
              {NAV.map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={onClose}
                  className={`rounded-lg px-3 py-3 text-lg font-medium transition-colors hover:bg-surface-2 ${
                    "accent" in item && item.accent
                      ? "text-accent"
                      : "text-foreground"
                  }`}
                >
                  {t(`nav.${item.key}`)}
                </Link>
              ))}
              <Link
                href="/account"
                onClick={onClose}
                className="mt-4 rounded-lg px-3 py-3 text-lg font-medium text-muted hover:bg-surface-2"
              >
                {t("account")}
              </Link>
              {session?.user?.role === "ADMIN" && (
                <Link
                  href="/admin"
                  onClick={onClose}
                  className="mt-1 inline-flex items-center gap-2 rounded-lg border border-accent/40 bg-accent/10 px-3 py-3 text-base font-bold text-accent hover:bg-accent hover:text-accent-foreground"
                >
                  ⚡ Адмін-панель
                </Link>
              )}
            </nav>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
