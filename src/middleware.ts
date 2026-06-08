import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Пропускаємо api, статику та внутрішні шляхи Next.js
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
