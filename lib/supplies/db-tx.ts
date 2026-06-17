import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { db } from "@/lib/db";

/**
 * `db` es una unión de drivers (neon-http | postgres-js); la unión de firmas de
 * `.transaction()` no es invocable con un callback que retorna valor. Casteamos a
 * un único driver Pg para tipar la transacción — la API de la `tx` es idéntica
 * entre ambos, así que no cambia el runtime. (Espeja `lib/auth/db-tx.ts`.)
 *
 * En prod sobre neon-http las transacciones requieren conexión pooled; en local
 * (postgres-js) corren nativas. Ver `lib/db/index.ts`.
 */
export const txDb = db as unknown as PostgresJsDatabase;
