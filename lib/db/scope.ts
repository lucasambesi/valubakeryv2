import { type SQL, and, eq, isNull } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

/**
 * Condición de aislamiento multi-tenant (+ soft-delete). Cada query de dominio
 * la usa para no fugar datos entre negocios:
 *
 *   db.select().from(supplies)
 *     .where(scoped(supplies.businessId, user.businessId, supplies.deletedAt))
 */
export function scoped(
  businessIdCol: AnyPgColumn,
  businessId: string,
  deletedAtCol?: AnyPgColumn,
): SQL | undefined {
  if (deletedAtCol) {
    return and(eq(businessIdCol, businessId), isNull(deletedAtCol));
  }
  return eq(businessIdCol, businessId);
}
