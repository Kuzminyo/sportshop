"use client";

import { usePathname } from "next/navigation";

/**
 * Hides its children on /admin routes (used to hide Footer in admin area).
 * Header has its own internal check.
 */
export function HideOnAdmin({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.replace(/^\/en/, "").startsWith("/admin");
  if (isAdmin) return null;
  return <>{children}</>;
}
