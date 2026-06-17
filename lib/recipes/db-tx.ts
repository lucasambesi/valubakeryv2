import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { db } from "@/lib/db";

/**
 * `db` es una unión de drivers (neon-http | postgres-js); la unión de firmas de
 * `.transaction()` / `.returning()` no es invocable. Casteamos a un único driver
 * Pg para tiparlas — la API es idéntica entre ambos. (Espeja `lib/auth/db-tx.ts`.)
 */
export const txDb = db as unknown as PostgresJsDatabase;
