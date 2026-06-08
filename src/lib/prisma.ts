import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as typeof globalThis & {
  prisma: PrismaClient | undefined;
};

const url = process.env.DATABASE_URL ?? "";

// Prisma Postgres (локальный `prisma dev` или облако) использует accelerateUrl,
// обычный Postgres (Neon, Supabase, self-hosted) — driver-адаптер pg.
const isPrismaPostgres =
  url.startsWith("prisma+postgres://") || url.startsWith("prisma://");

const log =
  process.env.NODE_ENV === "development"
    ? (["error", "warn"] as const)
    : (["error"] as const);

function createClient(): PrismaClient {
  if (isPrismaPostgres) {
    return new PrismaClient({ accelerateUrl: url, log: [...log] });
  }
  const adapter = new PrismaPg({ connectionString: url });
  return new PrismaClient({ adapter, log: [...log] });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
