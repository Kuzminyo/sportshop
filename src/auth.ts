import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

/**
 * Auth.js (NextAuth v5) configuration.
 *
 * - Google OAuth as the only sign-in method
 * - Prisma adapter persists User/Account/Session to our DB
 * - JWT session strategy (faster + works in edge middleware)
 * - User.id surfaced on session.user.id so we can link orders
 */
export function isDemoLoginEnabled() {
  return process.env.DEMO_LOGIN === "true";
}

const DEMO_USERS = {
  ADMIN: { email: "admin@sportshop.test", name: "Демо адміністратор" },
  CUSTOMER: { email: "customer@sportshop.test", name: "Демо покупець" },
} as const;

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      allowDangerousEmailAccountLinking: true,
    }),
    // Demo sign-in without Google (for local presentation only).
    // Enabled only when DEMO_LOGIN="true" in .env.
    ...(isDemoLoginEnabled()
      ? [
          Credentials({
            id: "demo",
            name: "Demo",
            credentials: { role: { label: "Role", type: "text" } },
            async authorize(credentials) {
              const role = credentials?.role === "ADMIN" ? "ADMIN" : "CUSTOMER";
              const demo = DEMO_USERS[role];
              const user = await prisma.user.upsert({
                where: { email: demo.email },
                update: { role },
                create: { email: demo.email, name: demo.name, role },
              });
              return {
                id: user.id,
                email: user.email,
                name: user.name,
                image: user.image,
              };
            },
          }),
        ]
      : []),
  ],
  pages: {
    signIn: "/account/signin",
  },
  events: {
    async signIn({ user }) {
      // Auto-promote emails listed in ADMIN_EMAILS to ADMIN role on sign-in.
      const adminEmails = (process.env.ADMIN_EMAILS ?? "")
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);
      if (
        user?.email &&
        adminEmails.includes(user.email.toLowerCase())
      ) {
        await prisma.user.update({
          where: { email: user.email },
          data: { role: "ADMIN" },
        });
      }
    },
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) token.id = user.id;
      // Persist role from DB on first JWT creation
      if (user?.email) {
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email },
          select: { id: true, role: true },
        });
        if (dbUser) {
          token.id = dbUser.id;
          token.role = dbUser.role;
        }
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
