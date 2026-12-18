import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { grantWelcomeBonus, linkGuestOrders } from "@/lib/bonus";

/**
 * Auth.js (NextAuth v5) configuration.
 *
 * - Google OAuth as the only sign-in method
 * - Prisma adapter persists User/Account/Session to our DB
 * - JWT session strategy (faster + works in edge middleware)
 * - User.id surfaced on session.user.id so we can link orders
 */
export function isGoogleLoginEnabled() {
  return Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
}

function isAdminEmail(email: string) {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  providers: [
    // Google OAuth only when credentials are configured in .env
    ...(isGoogleLoginEnabled()
      ? [
          Google({
            clientId: process.env.AUTH_GOOGLE_ID,
            clientSecret: process.env.AUTH_GOOGLE_SECRET,
            allowDangerousEmailAccountLinking: true,
          }),
        ]
      : []),
  ],
  pages: {
    signIn: "/account/signin",
  },
  events: {
    // First Google sign-in creates the user → welcome bonus
    async createUser({ user }) {
      if (user.id) await grantWelcomeBonus(user.id);
    },
  },
  callbacks: {
    async jwt({ token, user, account }) {
      if (user?.id) token.id = user.id;
      // On sign-in: decide the role. ADMIN is granted ONLY to a Google
      // account whose email is listed in ADMIN_EMAILS — no other way.
      if (user?.email) {
        const isAdmin =
          account?.provider === "google" && isAdminEmail(user.email);
        const role = isAdmin ? "ADMIN" : "CUSTOMER";
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email },
          select: { id: true, role: true },
        });
        if (dbUser) {
          token.id = dbUser.id;
          // Guest orders placed with this email now belong to the account
          await linkGuestOrders(dbUser.id, user.email);
          // Keep the DB in sync so the admin "Users" list shows the truth
          if (dbUser.role !== role) {
            await prisma.user.update({
              where: { id: dbUser.id },
              data: { role },
            });
          }
        }
        token.role = role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        if (token.id) session.user.id = token.id as string;
        if (token.role) session.user.role = token.role as "CUSTOMER" | "ADMIN";
      }
      return session;
    },
  },
});
