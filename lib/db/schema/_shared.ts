import { timestamp, uuid } from "drizzle-orm/pg-core";

/** Columnas base de toda entidad: id uuid + auditoría. (Función → instancias nuevas por tabla.) */
export const baseColumns = () => ({
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});

/** Soft-delete. */
export const softDelete = () => ({
  deletedAt: timestamp("deleted_at", { mode: "date" }),
});
