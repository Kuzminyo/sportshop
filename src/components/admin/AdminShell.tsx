"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ChevronRight,
  Database,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingCart,
  User as UserIcon,
  Users,
  X,
} from "lucide-react";
import { signOut } from "next-auth/react";
import { Link } from "@/i18n/navigation";

const NAV = [
  { href: "/admin", key: "dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", key: "orders", icon: ShoppingCart },
  { href: "/admin/products", key: "products", icon: Package },
  { href: "/admin/users", key: "users", icon: Users },
  { href: "/admin/db", key: "db", icon: Database },
] as const;

export function AdminShell({
  user,
  children,
}: {
  user: { name: string; email: string; image: string | null };
  children: React.ReactNode;
}) {
  const t = useTranslations("Admin");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  function isActive(href: string, exact?: boolean) {
    // pathname includes locale prefix for /en, strip it for compare
    const clean = pathname.replace(/^\/en/, "") || "/";
    return exact ? clean === href : clean.startsWith(href);
  }

  return (
    <div className="flex min-h-[calc(100vh-2.5rem)]">
      {/* Sidebar (desktop) */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-surface lg:flex">
        <SidebarContent
          isActive={isActive}
          t={t}
          user={user}
          onClose={() => undefined}
        />
      </aside>

      {/* Sidebar (mobile drawer) */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-50 bg-black/60 lg:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-surface lg:hidden"
            >
              <SidebarContent
                isActive={isActive}
                t={t}
                user={user}
                onClose={() => setOpen(false)}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile topbar */}
        <div className="flex h-14 items-center justify-between border-b border-border bg-background px-4 lg:hidden">
          <button
            onClick={() => setOpen(true)}
            aria-label="menu"
            className="rounded-lg p-2 text-muted hover:bg-surface-2"
          >
            <Menu size={20} />
          </button>
          <span className="font-display text-lg">{t("title")}</span>
          <span className="w-8" />
        </div>

        <main className="min-w-0 flex-1 bg-background">{children}</main>
      </div>
    </div>
  );
}

function SidebarContent({
  isActive,
  t,
  user,
  onClose,
}: {
  isActive: (href: string, exact?: boolean) => boolean;
  t: ReturnType<typeof useTranslations>;
  user: { name: string; email: string; image: string | null };
  onClose: () => void;
}) {
  return (
    <>
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <Link
          href="/"
          className="font-display text-xl leading-none"
          onClick={onClose}
        >
          SPORT<span className="text-accent">SHOP</span>
        </Link>
        <button
          onClick={onClose}
          className="rounded-full p-1.5 text-muted hover:bg-surface-2 lg:hidden"
        >
          <X size={18} />
        </button>
      </div>

      <p className="px-5 pb-2 pt-5 text-[10px] font-bold uppercase tracking-[0.25em] text-muted">
        {t("title")}
      </p>

      <nav className="flex-1 space-y-1 px-3">
        {NAV.map((item) => {
          const active = isActive(item.href, "exact" in item ? item.exact : false);
          const Icon = item.icon;
          return (
            <Link
              key={item.key}
              href={item.href}
              onClick={onClose}
              className={`group flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                active
                  ? "bg-accent text-accent-foreground"
                  : "text-muted hover:bg-surface-2 hover:text-foreground"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon size={16} strokeWidth={2.2} />
                {t(`nav.${item.key}`)}
              </span>
              <ChevronRight
                size={14}
                className={`transition-transform ${active ? "translate-x-0.5" : "opacity-0 group-hover:opacity-100"}`}
              />
            </Link>
          );
        })}
      </nav>

      {/* Bottom user */}
      <div className="border-t border-border p-3">
        <div className="mb-3 flex items-center gap-3 rounded-xl bg-surface-2 px-3 py-2">
          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-border bg-background">
            {user.image ? (
              <Image
                src={user.image}
                alt={user.name || user.email}
                fill
                sizes="36px"
                className="object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-muted">
                <UserIcon size={16} />
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold">
              {user.name || user.email.split("@")[0]}
            </p>
            <p className="truncate text-[10px] text-muted">{user.email}</p>
          </div>
        </div>
        <div className="space-y-1">
          <Link
            href="/"
            onClick={onClose}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <ArrowLeft size={14} /> {t("back")}
          </Link>
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-red-400"
          >
            <LogOut size={14} /> Вийти
          </button>
        </div>
      </div>
    </>
  );
}
