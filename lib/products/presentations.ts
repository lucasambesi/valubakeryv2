/** Presentaciones (tamaños) de un producto. */
import { and, eq, isNull } from "drizzle-orm";
import type {
  CreatePresentationInput,
  ProductDetail,
  UpdatePresentationInput,
} from "@valubakery/shared/contracts/products";
import { db } from "@/lib/db";
import { productPresentations, products } from "@/lib/db/schema";
import { txDb } from "./db-tx";
import { ownedProductExists, productDetailOrThrow } from "./products";

/** El producto es del negocio (no borrado) y la presentación le pertenece. */
export async function presentationOwned(
  businessId: string,
  productId: string,
  presentationId: string,
): Promise<boolean> {
  const [r] = await db
    .select({ id: productPresentations.id })
    .from(productPresentations)
    .innerJoin(products, eq(products.id, productPresentations.productId))
    .where(
      and(
        eq(productPresentations.id, presentationId),
        eq(productPresentations.productId, productId),
        eq(products.businessId, businessId),
        isNull(products.deletedAt),
      ),
    )
    .limit(1);
  return Boolean(r);
}

export async function addPresentation(
  businessId: string,
  productId: string,
  input: CreatePresentationInput,
): Promise<{ ok: true; data: ProductDetail } | { ok: false; error: "not_found" }> {
  if (!(await ownedProductExists(businessId, productId))) {
    return { ok: false, error: "not_found" };
  }
  await txDb.insert(productPresentations).values({
    productId,
    name: input.name,
    laborMinutes: input.laborMinutes,
    overheadPct: input.overheadPct == null ? null : String(input.overheadPct),
    priceCents: input.priceCents,
    quota: input.quota ?? null,
  });
  return { ok: true, data: await productDetailOrThrow(businessId, productId) };
}

export async function updatePresentation(
  businessId: string,
  productId: string,
  presentationId: string,
  input: UpdatePresentationInput,
): Promise<{ ok: true; data: ProductDetail } | { ok: false; error: "not_found" }> {
  if (!(await presentationOwned(businessId, productId, presentationId))) {
    return { ok: false, error: "not_found" };
  }
  await txDb
    .update(productPresentations)
    .set({
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.laborMinutes !== undefined
        ? { laborMinutes: input.laborMinutes }
        : {}),
      ...(input.overheadPct !== undefined
        ? {
            overheadPct:
              input.overheadPct == null ? null : String(input.overheadPct),
          }
        : {}),
      ...(input.priceCents !== undefined ? { priceCents: input.priceCents } : {}),
      ...(input.quota !== undefined ? { quota: input.quota } : {}),
    })
    .where(eq(productPresentations.id, presentationId));
  return { ok: true, data: await productDetailOrThrow(businessId, productId) };
}

export async function removePresentation(
  businessId: string,
  productId: string,
  presentationId: string,
): Promise<{ ok: true; data: ProductDetail } | { ok: false; error: "not_found" }> {
  if (!(await presentationOwned(businessId, productId, presentationId))) {
    return { ok: false, error: "not_found" };
  }
  await txDb
    .delete(productPresentations)
    .where(eq(productPresentations.id, presentationId));
  return { ok: true, data: await productDetailOrThrow(businessId, productId) };
}
