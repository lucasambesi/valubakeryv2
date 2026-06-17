import { and, eq, inArray, isNull } from "drizzle-orm";
import type {
  CreateProductInput,
  ProductDetail,
  ProductSummary,
  UpdateProductInput,
} from "@valubakery/shared/contracts/products";
import { db } from "@/lib/db";
import {
  presentationRecipes,
  presentationSupplies,
  productPresentations,
  products,
} from "@/lib/db/schema";
import { txDb } from "./db-tx";
import { loadProductData } from "./load";
import { toProductDetail, toProductSummary } from "./map";

export interface ListFilters {
  q?: string;
  category?: string;
  published?: boolean;
}

export async function listProducts(
  businessId: string,
  filters: ListFilters = {},
): Promise<ProductSummary[]> {
  const loaded = await loadProductData(businessId);
  const q = filters.q?.trim().toLowerCase();
  const out: ProductSummary[] = [];
  for (const product of loaded.productsById.values()) {
    if (q && !product.name.toLowerCase().includes(q)) continue;
    if (filters.category && product.category !== filters.category) continue;
    if (filters.published !== undefined && product.published !== filters.published) {
      continue;
    }
    out.push(toProductSummary(product, loaded));
  }
  out.sort((a, b) => a.name.localeCompare(b.name));
  return out;
}

export async function getProduct(
  businessId: string,
  id: string,
): Promise<ProductDetail | null> {
  const loaded = await loadProductData(businessId);
  const product = loaded.productsById.get(id);
  if (!product) return null;
  return toProductDetail(product, loaded);
}

/** Detalle tras una mutación (la entidad existe sí o sí). */
export async function productDetailOrThrow(
  businessId: string,
  id: string,
): Promise<ProductDetail> {
  const d = await getProduct(businessId, id);
  if (!d) throw new Error("producto no encontrado tras la operación");
  return d;
}

export async function ownedProductExists(
  businessId: string,
  id: string,
): Promise<boolean> {
  const [r] = await db
    .select({ id: products.id })
    .from(products)
    .where(
      and(
        eq(products.id, id),
        eq(products.businessId, businessId),
        isNull(products.deletedAt),
      ),
    )
    .limit(1);
  return Boolean(r);
}

export async function createProduct(
  businessId: string,
  input: CreateProductInput,
): Promise<ProductDetail> {
  const [row] = await txDb
    .insert(products)
    .values({
      businessId,
      name: input.name,
      category: input.category ?? null,
      description: input.description ?? null,
      photo: input.photo ?? null,
      published: input.published,
      pricingMode: input.pricingMode,
      pricingValue: String(input.pricingValue),
    })
    .returning({ id: products.id });
  if (!row) throw new Error("no se pudo crear el producto");
  const detail = await getProduct(businessId, row.id);
  if (!detail) throw new Error("producto no encontrado tras crearlo");
  return detail;
}

export async function updateProduct(
  businessId: string,
  id: string,
  input: UpdateProductInput,
): Promise<{ ok: true; data: ProductDetail } | { ok: false; error: "not_found" }> {
  if (!(await ownedProductExists(businessId, id))) {
    return { ok: false, error: "not_found" };
  }
  await txDb
    .update(products)
    .set({
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.photo !== undefined ? { photo: input.photo } : {}),
      ...(input.published !== undefined ? { published: input.published } : {}),
      ...(input.pricingMode !== undefined
        ? { pricingMode: input.pricingMode }
        : {}),
      ...(input.pricingValue !== undefined
        ? { pricingValue: String(input.pricingValue) }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(products.id, id));
  const detail = await getProduct(businessId, id);
  if (!detail) throw new Error("producto no encontrado tras actualizarlo");
  return { ok: true, data: detail };
}

export async function softDeleteProduct(
  businessId: string,
  id: string,
): Promise<{ ok: true } | { ok: false; error: "not_found" }> {
  const [row] = await txDb
    .update(products)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(products.id, id),
        eq(products.businessId, businessId),
        isNull(products.deletedAt),
      ),
    )
    .returning({ id: products.id });
  if (!row) return { ok: false, error: "not_found" };
  return { ok: true };
}

/** Duplica el producto con sus presentaciones y su composición. */
export async function duplicateProduct(
  businessId: string,
  id: string,
): Promise<{ ok: true; data: ProductDetail } | { ok: false; error: "not_found" }> {
  const [src] = await db
    .select()
    .from(products)
    .where(
      and(
        eq(products.id, id),
        eq(products.businessId, businessId),
        isNull(products.deletedAt),
      ),
    )
    .limit(1);
  if (!src) return { ok: false, error: "not_found" };

  const pres = await db
    .select()
    .from(productPresentations)
    .where(eq(productPresentations.productId, id));
  const presIds = pres.map((p) => p.id);
  const prRecipes = presIds.length
    ? await db
        .select()
        .from(presentationRecipes)
        .where(inArray(presentationRecipes.presentationId, presIds))
    : [];
  const prSupplies = presIds.length
    ? await db
        .select()
        .from(presentationSupplies)
        .where(inArray(presentationSupplies.presentationId, presIds))
    : [];

  const newId = await txDb.transaction(async (tx) => {
    const [n] = await tx
      .insert(products)
      .values({
        businessId,
        name: `${src.name} (copia)`,
        category: src.category,
        description: src.description,
        photo: src.photo,
        published: false,
        pricingMode: src.pricingMode,
        pricingValue: src.pricingValue,
      })
      .returning({ id: products.id });
    if (!n) throw new Error("no se pudo duplicar el producto");

    for (const p of pres) {
      const [np] = await tx
        .insert(productPresentations)
        .values({
          productId: n.id,
          name: p.name,
          laborMinutes: p.laborMinutes,
          overheadPct: p.overheadPct,
          priceCents: p.priceCents,
          quota: p.quota,
        })
        .returning({ id: productPresentations.id });
      if (!np) throw new Error("no se pudo duplicar la presentación");

      const rs = prRecipes.filter((r) => r.presentationId === p.id);
      if (rs.length > 0) {
        await tx.insert(presentationRecipes).values(
          rs.map((r) => ({
            presentationId: np.id,
            recipeId: r.recipeId,
            qty: r.qty,
            unit: r.unit,
          })),
        );
      }
      const ss = prSupplies.filter((s) => s.presentationId === p.id);
      if (ss.length > 0) {
        await tx.insert(presentationSupplies).values(
          ss.map((s) => ({
            presentationId: np.id,
            supplyId: s.supplyId,
            qty: s.qty,
            unit: s.unit,
          })),
        );
      }
    }
    return n.id;
  });

  const detail = await getProduct(businessId, newId);
  if (!detail) throw new Error("producto no encontrado tras duplicarlo");
  return { ok: true, data: detail };
}
