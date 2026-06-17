/**
 * Módulo de la sección Productos: layout (Stack) + toolkit compartido (cliente
 * API tipado, helpers, formulario de producto). Named exports que el router
 * ignora (mismo patrón que los otros tracks, por el enrutado de Expo Router).
 */
import type {
  AddPresentationRecipeInput,
  AddPresentationSupplyInput,
  CreatePresentationInput,
  CreateProductInput,
  MarginAlert,
  PricingMode,
  ProductDetail,
  ProductSummary,
  QuantityUnit,
  UpdateCompositionLineInput,
  UpdatePresentationInput,
  UpdateProductInput,
} from "@valubakery/shared/contracts/products";
import type { RecipeSummary } from "@valubakery/shared/contracts/recipes";
import type { SupplySummary } from "@valubakery/shared/contracts/supplies";
import { Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

import type { BadgeTone } from "@/components/ui";
import { PrimaryButton, SegmentedControl, Text } from "@/components/ui";
import { COLOR, FONT_FAMILY, RADIUS } from "@/theme";
import { apiFetch, type ApiResult } from "@/lib/api";

export default function ProductosLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}

// ─── Cliente API ─────────────────────────────────────────────────────────────

interface Envelope<T> {
  ok: true;
  data: T;
}
function unwrap<T>(res: ApiResult<Envelope<T>>): ApiResult<T> {
  return res.ok ? { ok: true, data: res.data.data } : res;
}
async function mutate<T>(
  path: string,
  method: string,
  body?: unknown,
): Promise<ApiResult<T>> {
  return unwrap(
    await apiFetch<Envelope<T>>(path, {
      method,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  );
}

export interface ProductListFilters {
  q?: string;
  category?: string;
  published?: boolean;
}
export async function fetchProducts(
  filters: ProductListFilters = {},
): Promise<ApiResult<ProductSummary[]>> {
  const qs = new URLSearchParams();
  if (filters.q) qs.set("q", filters.q);
  if (filters.category) qs.set("category", filters.category);
  if (filters.published !== undefined) qs.set("published", String(filters.published));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiFetch<Envelope<{ products: ProductSummary[] }>>(
    `/api/v1/products${suffix}`,
  );
  return res.ok ? { ok: true, data: res.data.data.products } : res;
}

export const fetchProduct = (id: string) =>
  mutate<ProductDetail>(`/api/v1/products/${id}`, "GET");
export const createProduct = (input: CreateProductInput) =>
  mutate<ProductDetail>("/api/v1/products", "POST", input);
export const updateProduct = (id: string, input: UpdateProductInput) =>
  mutate<ProductDetail>(`/api/v1/products/${id}`, "PATCH", input);
export const deleteProduct = (id: string) =>
  mutate<{ deleted: boolean }>(`/api/v1/products/${id}`, "DELETE");
export const duplicateProduct = (id: string) =>
  mutate<ProductDetail>(`/api/v1/products/${id}/duplicate`, "POST");

export const addPresentation = (id: string, input: CreatePresentationInput) =>
  mutate<ProductDetail>(`/api/v1/products/${id}/presentations`, "POST", input);
export const updatePresentation = (
  id: string,
  pid: string,
  input: UpdatePresentationInput,
) =>
  mutate<ProductDetail>(
    `/api/v1/products/${id}/presentations/${pid}`,
    "PATCH",
    input,
  );
export const removePresentation = (id: string, pid: string) =>
  mutate<ProductDetail>(`/api/v1/products/${id}/presentations/${pid}`, "DELETE");

export const addRecipe = (
  id: string,
  pid: string,
  input: AddPresentationRecipeInput,
) =>
  mutate<ProductDetail>(
    `/api/v1/products/${id}/presentations/${pid}/recipes`,
    "POST",
    input,
  );
export const updateRecipeLine = (
  id: string,
  pid: string,
  lineId: string,
  input: UpdateCompositionLineInput,
) =>
  mutate<ProductDetail>(
    `/api/v1/products/${id}/presentations/${pid}/recipes/${lineId}`,
    "PATCH",
    input,
  );
export const removeRecipeLine = (id: string, pid: string, lineId: string) =>
  mutate<ProductDetail>(
    `/api/v1/products/${id}/presentations/${pid}/recipes/${lineId}`,
    "DELETE",
  );

export const addSupply = (
  id: string,
  pid: string,
  input: AddPresentationSupplyInput,
) =>
  mutate<ProductDetail>(
    `/api/v1/products/${id}/presentations/${pid}/supplies`,
    "POST",
    input,
  );
export const updateSupplyLine = (
  id: string,
  pid: string,
  lineId: string,
  input: UpdateCompositionLineInput,
) =>
  mutate<ProductDetail>(
    `/api/v1/products/${id}/presentations/${pid}/supplies/${lineId}`,
    "PATCH",
    input,
  );
export const removeSupplyLine = (id: string, pid: string, lineId: string) =>
  mutate<ProductDetail>(
    `/api/v1/products/${id}/presentations/${pid}/supplies/${lineId}`,
    "DELETE",
  );

/** Recetas del negocio (E6) — picker de composición. */
export async function fetchRecipes(): Promise<ApiResult<RecipeSummary[]>> {
  const res = await apiFetch<Envelope<{ recipes: RecipeSummary[] }>>(
    "/api/v1/recipes",
  );
  return res.ok ? { ok: true, data: res.data.data.recipes } : res;
}
/** Insumos del negocio (E5) — picker de packaging. */
export async function fetchSupplies(): Promise<ApiResult<SupplySummary[]>> {
  const res = await apiFetch<Envelope<{ supplies: SupplySummary[] }>>(
    "/api/v1/supplies",
  );
  return res.ok ? { ok: true, data: res.data.data.supplies } : res;
}

const ERROR_MESSAGES: Record<string, string> = {
  not_found: "No se encontró el producto.",
  recipe_not_found: "Esa receta no existe.",
  supply_not_found: "Ese insumo no existe.",
  invalid_input: "Revisá los datos cargados.",
  unauthorized: "Tu sesión expiró. Volvé a entrar.",
};
export function errorMessage(code: string): string {
  return ERROR_MESSAGES[code] ?? "Algo salió mal. Probá de nuevo.";
}

const COST_ERROR_LABELS: Record<string, string> = {
  missing_price: "Falta cargar el precio de algún insumo",
  zero_yield: "Definí el rendimiento de alguna receta",
  cycle: "Hay un ciclo de recetas",
  incompatible_units: "Hay unidades incompatibles",
  unknown_unit: "Hay una unidad desconocida",
  negative_value: "Hay un valor negativo",
  invalid_pricing: "Revisá el modo de precio",
  error: "No se pudo calcular el costo",
};
export function costErrorLabel(code: string): string {
  return COST_ERROR_LABELS[code] ?? COST_ERROR_LABELS.error;
}

/** Badge de alerta de margen. */
export function marginBadge(alert: MarginAlert | null): {
  tone: BadgeTone;
  label: string;
} {
  switch (alert) {
    case "negative":
      return { tone: "danger", label: "Margen negativo" };
    case "low":
      return { tone: "amber", label: "Margen bajo" };
    case "ok":
      return { tone: "success", label: "Margen OK" };
    default:
      return { tone: "neutral", label: "Sin precio" };
  }
}

// ─── Unidades ────────────────────────────────────────────────────────────────

type Dim = "mass" | "volume" | "length" | "count";
const DIM_OF: Record<string, Dim> = {
  mg: "mass", g: "mass", kg: "mass", ml: "volume", l: "volume",
  mm: "length", cm: "length", m: "length", unit: "count", dozen: "count",
};
const DIM_UNITS: Record<Dim, { key: QuantityUnit; label: string }[]> = {
  mass: [{ key: "g", label: "g" }, { key: "kg", label: "kg" }],
  volume: [{ key: "ml", label: "ml" }, { key: "l", label: "l" }],
  length: [{ key: "cm", label: "cm" }, { key: "m", label: "m" }],
  count: [{ key: "unit", label: "un" }, { key: "dozen", label: "doc" }],
};
export function unitsFor(unit: string): { key: QuantityUnit; label: string }[] {
  return DIM_UNITS[DIM_OF[unit] ?? "count"];
}

export function parseDecimal(s: string): number | null {
  const t = s.trim().replace(",", ".");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

// ─── Formulario de producto (metadatos + pricing) ────────────────────────────

export interface ProductFormValues {
  name: string;
  category: string | null;
  description: string | null;
  pricingMode: PricingMode;
  pricingValue: number;
  published: boolean;
}

export interface ProductFormProps {
  mode: "create" | "edit";
  initial?: Partial<ProductFormValues>;
  submitting?: boolean;
  error?: string | null;
  submitLabel: string;
  onSubmit: (values: ProductFormValues) => void;
}

export function ProductForm({
  mode,
  initial,
  submitting,
  error,
  submitLabel,
  onSubmit,
}: ProductFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [pricingMode, setPricingMode] = useState<PricingMode>(
    initial?.pricingMode ?? "markup",
  );
  const [pricingValue, setPricingValue] = useState(
    initial?.pricingValue != null ? String(initial.pricingValue) : "",
  );
  const [published, setPublished] = useState(initial?.published ?? false);
  const [touched, setTouched] = useState(false);
  const nameError = touched && !name.trim();

  function submit() {
    setTouched(true);
    if (!name.trim()) return;
    onSubmit({
      name: name.trim(),
      category: category.trim() || null,
      description: description.trim() || null,
      pricingMode,
      pricingValue: parseDecimal(pricingValue) ?? 0,
      published,
    });
  }

  return (
    <View style={formStyles.form}>
      {error ? (
        <View style={formStyles.errorBox}>
          <Text variant="body" color={COLOR.danger}>{error}</Text>
        </View>
      ) : null}

      <Field label="Nombre" value={name} onChangeText={setName} placeholder="Torta de chocolate" autoFocus={mode === "create"} />
      {nameError ? (
        <Text variant="micro" color={COLOR.danger}>El nombre es obligatorio.</Text>
      ) : null}
      <Field label="Categoría" value={category} onChangeText={setCategory} placeholder="Tortas, postres…" />
      <Field label="Descripción" value={description} onChangeText={setDescription} placeholder="Opcional" multiline style={formStyles.multiline} />

      <View style={formStyles.block}>
        <FieldLabel>Modo de precio</FieldLabel>
        <SegmentedControl
          items={[{ key: "markup", label: "Markup" }, { key: "margin", label: "Margen" }]}
          value={pricingMode}
          onChange={(k) => setPricingMode(k as PricingMode)}
        />
      </View>
      <Field
        label={pricingMode === "markup" ? "Markup objetivo (%)" : "Margen objetivo (%)"}
        value={pricingValue}
        onChangeText={setPricingValue}
        keyboardType="decimal-pad"
        placeholder={pricingMode === "markup" ? "150" : "40"}
      />

      <View style={formStyles.block}>
        <FieldLabel>Catálogo público</FieldLabel>
        <SegmentedControl
          items={[{ key: "no", label: "Borrador" }, { key: "yes", label: "Publicado" }]}
          value={published ? "yes" : "no"}
          onChange={(k) => setPublished(k === "yes")}
        />
      </View>

      <PrimaryButton label={submitLabel} onPress={submit} icon={submitting ? undefined : "check"} />
    </View>
  );
}

function FieldLabel({ children }: { children: string }) {
  return (
    <Text variant="section" color={COLOR.inkSoft} style={formStyles.label}>
      {children}
    </Text>
  );
}

export function Field({
  label,
  style,
  ...props
}: { label: string } & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={formStyles.field}>
      <FieldLabel>{label}</FieldLabel>
      <TextInput
        style={[formStyles.input, style]}
        placeholderTextColor={COLOR.muted}
        autoCapitalize="none"
        autoCorrect={false}
        {...props}
      />
    </View>
  );
}

const formStyles = StyleSheet.create({
  form: { gap: 16 },
  field: { gap: 7 },
  block: { gap: 9 },
  label: { marginLeft: 2 },
  input: {
    backgroundColor: COLOR.card,
    borderWidth: 1,
    borderColor: COLOR.cardBorder,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FONT_FAMILY.body,
    fontSize: 16,
    color: COLOR.ink,
  },
  multiline: { minHeight: 70, textAlignVertical: "top" },
  errorBox: {
    backgroundColor: COLOR.dangerBg,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
});
