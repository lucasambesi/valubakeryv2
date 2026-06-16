import type { Config } from "drizzle-kit";

if (!process.env.DATABASE_URL) {
  // Permite `drizzle-kit generate` sin DB. Aplicar a un Neon real necesita la var.
  process.env.DATABASE_URL = "postgresql://placeholder/placeholder";
}

export default {
  schema: "./lib/db/schema/index.ts",
  out: "./lib/db/migrations",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL },
  casing: "snake_case",
  strict: true,
  verbose: true,
} satisfies Config;
