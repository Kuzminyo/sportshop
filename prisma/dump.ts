/**
 * Export the whole database to prisma/sportshop.sql:
 *   - schema: generated from prisma/schema.prisma (CREATE TYPE / TABLE / INDEX / FK)
 *   - data:   INSERT statements for every table, in foreign-key order
 *
 * Sign-in tables (Account, Session, VerificationToken) are exported as
 * structure only: they hold Google OAuth tokens that must never be shared.
 * Customer personal data is replaced with fake values (see Anonymizer).
 *
 * Usage:  npm run db:dump
 * Restore: psql "<connection string>" -f prisma/sportshop.sql
 */
import "dotenv/config";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "pg";

const OUT = join(__dirname, "sportshop.sql");
const ROWS_PER_INSERT = 500;

// Parents before children so the script runs top to bottom without FK errors
const TABLES = [
  "User",
  "Brand",
  "Category",
  "Product",
  "ProductImage",
  "ProductVariant",
  "Address",
  "Review",
  "Cart",
  "CartItem",
  "Order",
  "OrderItem",
  "Payment",
  "BonusTransaction",
] as const;
const SKIPPED_DATA = ["Account", "Session", "VerificationToken"];

function quote(value: string | null): string {
  return value === null ? "NULL" : `'${value.replace(/'/g, "''")}'`;
}

type Row = Record<string, string | null>;

/**
 * Replaces real customer data (names, emails, phones, addresses, avatars,
 * raw payment payloads) with consistent fake values. The same email always
 * maps to the same fake person, so users and their orders still match.
 * Ids, prices, statuses, dates and bonuses are kept as they are.
 */
class Anonymizer {
  private people = new Map<string, { name: string; email: string; phone: string }>();

  person(email: string | null, isAdmin = false) {
    const key = (email ?? "").toLowerCase();
    let p = this.people.get(key);
    if (!p) {
      const n = this.people.size + 1;
      p = isAdmin
        ? { name: "Адміністратор", email: "admin@example.com", phone: "+380500000000" }
        : {
            name: `Покупець ${n}`,
            email: `customer${n}@example.com`,
            phone: `+38050${String(n).padStart(7, "0")}`,
          };
      this.people.set(key, p);
    }
    return p;
  }

  row(table: string, r: Row): Row {
    switch (table) {
      case "User": {
        const p = this.person(r.email, r.role === "ADMIN");
        return { ...r, name: p.name, email: p.email, image: null };
      }
      case "Order": {
        const p = this.person(r.email);
        return {
          ...r,
          email: p.email,
          customerName: p.name,
          phone: p.phone,
          shippingLine: r.shippingLine === "—" ? r.shippingLine : "Відділення №1",
          postalCode: null,
          comment: null,
        };
      }
      case "Address":
        return { ...r, name: "Покупець", phone: "+380500000001", line1: "Відділення №1", postalCode: null };
      case "Payment":
        return { ...r, raw: null }; // gateway payload can hold card/contact data
      case "Cart":
        return { ...r, sessionToken: null };
      default:
        return r;
    }
  }
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set (.env)");

  const schemaSql = execFileSync(
    "npx",
    ["prisma", "migrate", "diff", "--from-empty", "--to-schema", "prisma/schema.prisma", "--script"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
  ).trim();

  // Read every value as raw text so it round-trips exactly
  const client = new Client({
    connectionString: url,
    types: { getTypeParser: () => (v: string) => v },
  });
  await client.connect();

  const out: string[] = [
    "-- SPORTSHOP database dump (PostgreSQL)",
    `-- Generated ${new Date().toISOString()} by prisma/dump.ts (npm run db:dump)`,
    '-- Usage: psql "$DATABASE_URL" -f sportshop.sql',
    `-- Data of ${SKIPPED_DATA.join(", ")} is not exported (OAuth tokens).`,
    "-- Customer names, emails, phones and addresses are anonymized.",
    "",
    "BEGIN;",
    "SET search_path TO public;",
    "",
    "-- ===== SCHEMA =====",
    schemaSql,
    "",
    "-- ===== DATA =====",
  ];

  const anon = new Anonymizer();
  const counts: Record<string, number> = {};
  for (const table of TABLES) {
    const cols = (
      await client.query<{ column_name: string }>(
        `select column_name from information_schema.columns
         where table_schema = 'public' and table_name = $1 order by ordinal_position`,
        [table],
      )
    ).rows.map((r) => r.column_name);

    // Category is self-referencing: roots first, then children by depth
    const order =
      table === "Category"
        ? `with recursive t as (
             select id, 0 as depth from public."Category" where "parentId" is null
             union all
             select c.id, t.depth + 1 from public."Category" c join t on c."parentId" = t.id)
           select c.* from public."Category" c join t using (id) order by t.depth, c.id`
        : `select * from public."${table}" order by "id"`;
    const rows = (await client.query<Row>(order)).rows.map((r) => anon.row(table, r));
    counts[table] = rows.length;
    if (rows.length === 0) continue;

    const colList = cols.map((c) => `"${c}"`).join(", ");
    out.push("", `-- ${table}: ${rows.length}`);
    for (let i = 0; i < rows.length; i += ROWS_PER_INSERT) {
      const chunk = rows.slice(i, i + ROWS_PER_INSERT);
      const values = chunk.map((r) => `  (${cols.map((c) => quote(r[c])).join(",")})`);
      out.push(`INSERT INTO "${table}" (${colList}) VALUES`, values.join(",\n") + ";");
    }
  }

  out.push("", "COMMIT;", "");
  writeFileSync(OUT, out.join("\n"));
  await client.end();

  console.log(`Wrote ${OUT}`);
  console.table(counts);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
