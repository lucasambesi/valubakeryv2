/** Orquesta el costeo de presentaciones y arma los DTOs del contrato. */
import type {
  MarginAlert,
  PresentationDto,
  ProductDetail,
  ProductSummary,
  QuantityUnit,
} from "@valubakery/shared/contracts/products";
import {
  type PresentationCostComputed,
  type PresentationCostInput,
  computePresentationCost,
} from "./costing";
import type { LoadedProducts, PresentationRow, ProductRow } from "./load";

function buildCostInput(
  pres: PresentationRow,
  loaded: LoadedProducts,
): PresentationCostInput {
  return {
    id: pres.id,
    laborMinutes: pres.laborMinutes,
    overheadPctEffective: pres.overheadPct ?? loaded.settings.defaultOverheadPct,
    priceCents: pres.priceCents,
    recipes: (loaded.recipesByPresentation.get(pres.id) ?? []).map((r) => ({
      id: r.id,
      ref: r.ref,
      qty: r.qty,
      unit: r.unit,
    })),
    supplies: (loaded.suppliesByPresentation.get(pres.id) ?? []).map((s) => ({
      id: s.id,
      ref: s.ref,
      qty: s.qty,
      unit: s.unit,
    })),
  };
}

function costPresentation(
  pres: PresentationRow,
  product: ProductRow,
  loaded: LoadedProducts,
): PresentationCostComputed {
  return computePresentationCost(
    buildCostInput(pres, loaded),
    { mode: product.pricingMode, valuePct: product.pricingValue },
    {
      hourlyRateCents: loaded.settings.hourlyRateCents,
      roundingStepCents: loaded.settings.roundingStepCents,
    },
    loaded.recipeData,
  );
}

function toPresentationDto(
  pres: PresentationRow,
  loaded: LoadedProducts,
  computed: PresentationCostComputed,
): PresentationDto {
  const recipes = (loaded.recipesByPresentation.get(pres.id) ?? []).map((r) => {
    const meta = loaded.recipeData.recipesById.get(r.ref);
    return {
      id: r.id,
      recipeId: r.ref,
      recipeName: meta?.name ?? "(receta no encontrada)",
      recipeKind: meta?.kind ?? ("final" as const),
      qty: r.qty,
      unit: r.unit as QuantityUnit,
      costCents: computed.recipeCostById.get(r.id) ?? null,
    };
  });
  const supplies = (loaded.suppliesByPresentation.get(pres.id) ?? []).map((s) => {
    const sup = loaded.recipeData.suppliesById.get(s.ref);
    return {
      id: s.id,
      supplyId: s.ref,
      supplyName: sup?.name ?? "(insumo no encontrado)",
      supplyBaseUnit: sup?.baseUnit ?? "",
      qty: s.qty,
      unit: s.unit as QuantityUnit,
      costCents: computed.supplyCostById.get(s.id) ?? null,
    };
  });
  return {
    id: pres.id,
    name: pres.name,
    laborMinutes: pres.laborMinutes,
    overheadPct: pres.overheadPct,
    priceCents: pres.priceCents,
    quota: pres.quota,
    recipes,
    supplies,
    cost: computed.result,
  };
}

const ALERT_RANK: Record<MarginAlert, number> = {
  negative: 3,
  low: 2,
  no_price: 1,
  ok: 0,
};

function summaryFrom(
  product: ProductRow,
  presentations: PresentationRow[],
  computed: PresentationCostComputed[],
): ProductSummary {
  const prices = presentations.map((p) => p.priceCents).filter((c) => c > 0);
  const priceRangeCents = prices.length
    ? { min: Math.min(...prices), max: Math.max(...prices) }
    : null;

  const alerts = computed
    .map((c) => (c.result.ok ? c.result.breakdown.marginAlert : null))
    .filter((a): a is MarginAlert => a != null);
  const marginAlert = alerts.length
    ? alerts.reduce((worst, a) => (ALERT_RANK[a] > ALERT_RANK[worst] ? a : worst))
    : null;

  return {
    id: product.id,
    name: product.name,
    category: product.category,
    description: product.description,
    photo: product.photo,
    published: product.published,
    pricingMode: product.pricingMode,
    pricingValue: product.pricingValue,
    presentationCount: presentations.length,
    priceRangeCents,
    marginAlert,
    updatedAt: product.updatedAt.toISOString(),
  };
}

export function toProductSummary(
  product: ProductRow,
  loaded: LoadedProducts,
): ProductSummary {
  const presentations = loaded.presentationsByProduct.get(product.id) ?? [];
  const computed = presentations.map((p) => costPresentation(p, product, loaded));
  return summaryFrom(product, presentations, computed);
}

export function toProductDetail(
  product: ProductRow,
  loaded: LoadedProducts,
): ProductDetail {
  const presentations = [
    ...(loaded.presentationsByProduct.get(product.id) ?? []),
  ].sort((a, b) => a.name.localeCompare(b.name));
  const pairs = presentations.map((p) => ({
    p,
    c: costPresentation(p, product, loaded),
  }));
  const presDtos = pairs.map(({ p, c }) => toPresentationDto(p, loaded, c));
  return {
    ...summaryFrom(product, presentations, pairs.map(({ c }) => c)),
    presentations: presDtos,
  };
}
