import { and, eq } from "drizzle-orm";
import type {
  CreateCategoryInput,
  SupplyCategoryDto,
  SupplyKind,
  UpdateCategoryInput,
} from "@valubakery/shared/contracts/supplies";
import { db } from "@/lib/db";
import { supplies, supplyCategories } from "@/lib/db/schema";
import { txDb } from "./db-tx";

/** Set predefinido editable que se siembra la 1ª vez que el negocio lista categorías. */
const DEFAULT_CATEGORIES: ReadonlyArray<{ name: string; kind: SupplyKind }> = [
  { name: "Secos", kind: "ingredient" },
  { name: "Lácteos", kind: "ingredient" },
  { name: "Frutas", kind: "ingredient" },
  { name: "Chocolates", kind: "ingredient" },
  { name: "Decoración", kind: "ingredient" },
  { name: "Esencias y colorantes", kind: "ingredient" },
  { name: "Packaging", kind: "packaging" },
  { name: "Etiquetas", kind: "packaging" },
];

const selectCols = {
  id: supplyCategories.id,
  name: supplyCategories.name,
  kind: supplyCategories.kind,
};

/**
 * Lista las categorías del negocio. Si todavía no tiene ninguna, siembra el set
 * predefinido (editable) de forma idempotente y lo devuelve.
 */
export async function listCategories(
  businessId: string,
): Promise<SupplyCategoryDto[]> {
  const existing = await db
    .select(selectCols)
    .from(supplyCategories)
    .where(eq(supplyCategories.businessId, businessId))
    .orderBy(supplyCategories.name);
  if (existing.length > 0) return existing;

  return txDb.transaction(async (tx) => {
    const already = await tx
      .select(selectCols)
      .from(supplyCategories)
      .where(eq(supplyCategories.businessId, businessId))
      .orderBy(supplyCategories.name);
    if (already.length > 0) return already;
    return tx
      .insert(supplyCategories)
      .values(DEFAULT_CATEGORIES.map((c) => ({ ...c, businessId })))
      .returning(selectCols);
  });
}

export async function createCategory(
  businessId: string,
  input: CreateCategoryInput,
): Promise<SupplyCategoryDto> {
  // `txDb` (driver único) para poder usar `.returning()`: la unión de drivers de
  // `db` no la tipa como invocable (mismo motivo que existe `txDb`).
  const [created] = await txDb
    .insert(supplyCategories)
    .values({ businessId, name: input.name, kind: input.kind })
    .returning(selectCols);
  if (!created) throw new Error("no se pudo crear la categoría");
  return created;
}

/**
 * Renombra / recategoriza. Si cambia el `kind`, propaga `tracksStock` a los
 * insumos de la categoría (packaging ⇒ lleva stock; comestible ⇒ no).
 */
export async function updateCategory(
  businessId: string,
  id: string,
  input: UpdateCategoryInput,
): Promise<
  { ok: true; data: SupplyCategoryDto } | { ok: false; error: "not_found" }
> {
  const [existing] = await db
    .select(selectCols)
    .from(supplyCategories)
    .where(
      and(
        eq(supplyCategories.id, id),
        eq(supplyCategories.businessId, businessId),
      ),
    )
    .limit(1);
  if (!existing) return { ok: false, error: "not_found" };

  const kindChanged = input.kind != null && input.kind !== existing.kind;

  const data = await txDb.transaction(async (tx) => {
    const [updated] = await tx
      .update(supplyCategories)
      .set({
        ...(input.name != null ? { name: input.name } : {}),
        ...(input.kind != null ? { kind: input.kind } : {}),
        updatedAt: new Date(),
      })
      .where(eq(supplyCategories.id, id))
      .returning(selectCols);
    if (!updated) throw new Error("no se pudo actualizar la categoría");

    if (kindChanged) {
      await tx
        .update(supplies)
        .set({
          tracksStock: input.kind === "packaging",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(supplies.categoryId, id),
            eq(supplies.businessId, businessId),
          ),
        );
    }
    return updated;
  });

  return { ok: true, data };
}

/**
 * Borra una categoría. Reasigna sus insumos a "sin categoría" (categoryId null)
 * para no romper la FK; los insumos no se pierden.
 */
export async function deleteCategory(
  businessId: string,
  id: string,
): Promise<{ ok: true } | { ok: false; error: "not_found" }> {
  const [existing] = await db
    .select({ id: supplyCategories.id })
    .from(supplyCategories)
    .where(
      and(
        eq(supplyCategories.id, id),
        eq(supplyCategories.businessId, businessId),
      ),
    )
    .limit(1);
  if (!existing) return { ok: false, error: "not_found" };

  await txDb.transaction(async (tx) => {
    await tx
      .update(supplies)
      .set({ categoryId: null, updatedAt: new Date() })
      .where(
        and(eq(supplies.categoryId, id), eq(supplies.businessId, businessId)),
      );
    await tx.delete(supplyCategories).where(eq(supplyCategories.id, id));
  });

  return { ok: true };
}
