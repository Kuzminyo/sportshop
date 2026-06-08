import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// Локаль-залежні навігаційні API (Link, useRouter, usePathname …)
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
