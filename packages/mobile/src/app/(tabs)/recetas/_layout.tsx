/**
 * Módulo de la sección Recetario: layout (Stack) + toolkit compartido del slice
 * (cliente API tipado, helpers de unidades, formulario de metadatos de receta).
 *
 * Vive en `_layout` porque Expo Router enruta TODO `.tsx` bajo `app/` y el track
 * sólo toca `(tabs)/recetas*`; el router ignora los named exports del layout.
 */
import type {
  AddComponentInput,
  AddIngredientInput,
  CreateRecipeInput,
  QuantityUnit,
  RecipeDetail,
  RecipeKind,
  RecipeSummary,
  UpdateComponentInput,
  UpdateIngredientInput,
  UpdateRecipeInput,
} from "@valubakery/shared/contracts/recipes";
import type { SupplySummary } from "@valubakery/shared/contracts/supplies";
import { Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

import { CategoryChips, PrimaryButton, SegmentedControl, Text } from "@/components/ui";
import { COLOR, FONT_FAMILY, RADIUS } from "@/theme";
import { apiFetch, type ApiResult } from "@/lib/api";

export default function RecetasLayout() {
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

export interface RecipeListFilters {
  q?: string;
  category?: string;
  kind?: RecipeKind;
}

export async function fetchRecipes(
  filters: RecipeListFilters = {},
): Promise<ApiResult<RecipeSummary[]>> {
  const qs = new URLSearchParams();
  if (filters.q) qs.set("q", filters.q);
  if (filters.category) qs.set("category", filters.category);
  if (filters.kind) qs.set("kind", filters.kind);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiFetch<Envelope<{ recipes: RecipeSummary[] }>>(
    `/api/v1/recipes${suffix}`,
  );
  return res.ok ? { ok: true, data: res.data.data.recipes } : res;
}

export async function fetchRecipe(id: string): Promise<ApiResult<RecipeDetail>> {
  return unwrap(await apiFetch<Envelope<RecipeDetail>>(`/api/v1/recipes/${id}`));
}

export async function createRecipe(
  input: CreateRecipeInput,
): Promise<ApiResult<RecipeDetail>> {
  return unwrap(
    await apiFetch<Envelope<RecipeDetail>>("/api/v1/recipes", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  );
}

export async function updateRecipe(
  id: string,
  input: UpdateRecipeInput,
): Promise<ApiResult<RecipeDetail>> {
  return unwrap(
    await apiFetch<Envelope<RecipeDetail>>(`/api/v1/recipes/${id}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
  );
}

export async function deleteRecipe(
  id: string,
): Promise<ApiResult<{ deleted: boolean }>> {
  return unwrap(
    await apiFetch<Envelope<{ deleted: boolean }>>(`/api/v1/recipes/${id}`, {
      method: "DELETE",
    }),
  );
}

export async function duplicateRecipe(
  id: string,
): Promise<ApiResult<RecipeDetail>> {
  return unwrap(
    await apiFetch<Envelope<RecipeDetail>>(`/api/v1/recipes/${id}/duplicate`, {
      method: "POST",
    }),
  );
}

export async function scaleRecipe(
  id: string,
  factor: number,
): Promise<ApiResult<RecipeDetail>> {
  return unwrap(
    await apiFetch<Envelope<RecipeDetail>>(`/api/v1/recipes/${id}/scale`, {
      method: "POST",
      body: JSON.stringify({ factor }),
    }),
  );
}

export async function addIngredient(
  id: string,
  input: AddIngredientInput,
): Promise<ApiResult<RecipeDetail>> {
  return unwrap(
    await apiFetch<Envelope<RecipeDetail>>(`/api/v1/recipes/${id}/ingredients`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  );
}

export async function updateIngredient(
  id: string,
  ingredientId: string,
  input: UpdateIngredientInput,
): Promise<ApiResult<RecipeDetail>> {
  return unwrap(
    await apiFetch<Envelope<RecipeDetail>>(
      `/api/v1/recipes/${id}/ingredients/${ingredientId}`,
      { method: "PATCH", body: JSON.stringify(input) },
    ),
  );
}

export async function removeIngredient(
  id: string,
  ingredientId: string,
): Promise<ApiResult<RecipeDetail>> {
  return unwrap(
    await apiFetch<Envelope<RecipeDetail>>(
      `/api/v1/recipes/${id}/ingredients/${ingredientId}`,
      { method: "DELETE" },
    ),
  );
}

export async function addComponent(
  id: string,
  input: AddComponentInput,
): Promise<ApiResult<RecipeDetail>> {
  return unwrap(
    await apiFetch<Envelope<RecipeDetail>>(`/api/v1/recipes/${id}/components`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  );
}

export async function updateComponent(
  id: string,
  componentId: string,
  input: UpdateComponentInput,
): Promise<ApiResult<RecipeDetail>> {
  return unwrap(
    await apiFetch<Envelope<RecipeDetail>>(
      `/api/v1/recipes/${id}/components/${componentId}`,
      { method: "PATCH", body: JSON.stringify(input) },
    ),
  );
}

export async function removeComponent(
  id: string,
  componentId: string,
): Promise<ApiResult<RecipeDetail>> {
  return unwrap(
    await apiFetch<Envelope<RecipeDetail>>(
      `/api/v1/recipes/${id}/components/${componentId}`,
      { method: "DELETE" },
    ),
  );
}

/** Insumos del negocio (endpoint de E5) — para el picker de ingredientes. */
export async function fetchSupplies(
  q?: string,
): Promise<ApiResult<SupplySummary[]>> {
  const suffix = q ? `?q=${encodeURIComponent(q)}` : "";
  const res = await apiFetch<Envelope<{ supplies: SupplySummary[] }>>(
    `/api/v1/supplies${suffix}`,
  );
  return res.ok ? { ok: true, data: res.data.data.supplies } : res;
}

const ERROR_MESSAGES: Record<string, string> = {
  not_found: "No se encontró la receta.",
  used_as_component: "No se puede dar de baja: se usa como sub-receta de otra.",
  supply_not_found: "Ese insumo no existe.",
  child_not_found: "Esa sub-receta no existe.",
  would_create_cycle: "No se puede: crearía un ciclo de recetas.",
  invalid_input: "Revisá los datos cargados.",
  unauthorized: "Tu sesión expiró. Volvé a entrar.",
};
export function errorMessage(code: string): string {
  return ERROR_MESSAGES[code] ?? "Algo salió mal. Probá de nuevo.";
}

const COST_ERROR_LABELS: Record<string, string> = {
  missing_price: "Falta cargar el precio de algún insumo",
  zero_yield: "Definí el rendimiento de alguna sub-receta",
  cycle: "Hay un ciclo de recetas",
  incompatible_units: "Hay unidades incompatibles",
  unknown_unit: "Hay una unidad desconocida",
  negative_value: "Hay un valor negativo",
  error: "No se pudo calcular el costo",
};
export function costErrorLabel(code: string): string {
  return COST_ERROR_LABELS[code] ?? COST_ERROR_LABELS.error;
}

// ─── Unidades ────────────────────────────────────────────────────────────────

type Dim = "mass" | "volume" | "length" | "count";
const DIM_OF: Record<string, Dim> = {
  mg: "mass",
  g: "mass",
  kg: "mass",
  ml: "volume",
  l: "volume",
  mm: "length",
  cm: "length",
  m: "length",
  unit: "count",
  dozen: "count",
};
const DIM_UNITS: Record<Dim, { key: QuantityUnit; label: string }[]> = {
  mass: [
    { key: "g", label: "g" },
    { key: "kg", label: "kg" },
  ],
  volume: [
    { key: "ml", label: "ml" },
    { key: "l", label: "l" },
  ],
  length: [
    { key: "cm", label: "cm" },
    { key: "m", label: "m" },
  ],
  count: [
    { key: "unit", label: "un" },
    { key: "dozen", label: "doc" },
  ],
};

/** Unidades de la misma dimensión que `unit` (para los pickers de cantidad). */
export function unitsFor(unit: string): { key: QuantityUnit; label: string }[] {
  return DIM_UNITS[DIM_OF[unit] ?? "mass"];
}

export const YIELD_UNITS: { key: QuantityUnit; label: string }[] = [
  { key: "g", label: "g" },
  { key: "kg", label: "kg" },
  { key: "ml", label: "ml" },
  { key: "l", label: "l" },
  { key: "unit", label: "unidad" },
  { key: "dozen", label: "docena" },
  { key: "cm", label: "cm" },
  { key: "m", label: "m" },
];

/** "12,5" | "12.5" → 12.5 ; vacío/invalid → null. */
export function parseDecimal(s: string): number | null {
  const t = s.trim().replace(",", ".");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

// ─── Formulario de metadatos de receta ───────────────────────────────────────

export interface RecipeFormValues {
  name: string;
  category: string | null;
  kind: RecipeKind;
  yieldQty: number | null;
  yieldUnit: QuantityUnit | null;
  prepMinutes: number;
  wastePct: number;
  instructions: string | null;
}

export interface RecipeFormProps {
  mode: "create" | "edit";
  initial?: Partial<RecipeFormValues>;
  submitting?: boolean;
  error?: string | null;
  submitLabel: string;
  onSubmit: (values: RecipeFormValues) => void;
}

export function RecipeForm({
  mode,
  initial,
  submitting,
  error,
  submitLabel,
  onSubmit,
}: RecipeFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [kind, setKind] = useState<RecipeKind>(initial?.kind ?? "final");
  const [yieldQty, setYieldQty] = useState(
    initial?.yieldQty != null ? String(initial.yieldQty) : "",
  );
  const [yieldUnit, setYieldUnit] = useState<QuantityUnit>(
    initial?.yieldUnit ?? "g",
  );
  const [prep, setPrep] = useState(
    initial?.prepMinutes ? String(initial.prepMinutes) : "",
  );
  const [waste, setWaste] = useState(
    initial?.wastePct ? String(initial.wastePct) : "",
  );
  const [instructions, setInstructions] = useState(initial?.instructions ?? "");
  const [touched, setTouched] = useState(false);
  const nameError = touched && !name.trim();

  function submit() {
    setTouched(true);
    if (!name.trim()) return;
    const yq = parseDecimal(yieldQty);
    onSubmit({
      name: name.trim(),
      category: category.trim() || null,
      kind,
      yieldQty: yq,
      yieldUnit: yq != null ? yieldUnit : null,
      prepMinutes: Math.round(parseDecimal(prep) ?? 0),
      wastePct: parseDecimal(waste) ?? 0,
      instructions: instructions.trim() || null,
    });
  }

  return (
    <View style={formStyles.form}>
      {error ? (
        <View style={formStyles.errorBox}>
          <Text variant="body" color={COLOR.danger}>
            {error}
          </Text>
        </View>
      ) : null}

      <Field label="Nombre" value={name} onChangeText={setName} placeholder="Bizcochuelo de chocolate" autoFocus={mode === "create"} />
      {nameError ? (
        <Text variant="micro" color={COLOR.danger}>
          El nombre es obligatorio.
        </Text>
      ) : null}

      <Field label="Categoría" value={category} onChangeText={setCategory} placeholder="Tortas, rellenos…" />

      <View style={formStyles.block}>
        <FieldLabel>Tipo</FieldLabel>
        <SegmentedControl
          items={[
            { key: "final", label: "Final" },
            { key: "base", label: "Base / intermedia" },
          ]}
          value={kind}
          onChange={(k) => setKind(k as RecipeKind)}
        />
      </View>

      <View style={formStyles.block}>
        <FieldLabel>Rendimiento (opcional)</FieldLabel>
        <View style={formStyles.row}>
          <View style={formStyles.col}>
            <TextInput
              style={formStyles.input}
              value={yieldQty}
              onChangeText={setYieldQty}
              keyboardType="decimal-pad"
              placeholder="1000"
              placeholderTextColor={COLOR.muted}
            />
          </View>
        </View>
        <CategoryChips
          items={YIELD_UNITS}
          value={yieldUnit}
          onChange={(k) => setYieldUnit(k as QuantityUnit)}
        />
      </View>

      <View style={formStyles.row}>
        <View style={formStyles.col}>
          <Field label="Preparación (min)" value={prep} onChangeText={setPrep} keyboardType="decimal-pad" placeholder="0" />
        </View>
        <View style={formStyles.col}>
          <Field label="Merma (%)" value={waste} onChangeText={setWaste} keyboardType="decimal-pad" placeholder="0" />
        </View>
      </View>

      <Field
        label="Procedimiento (opcional)"
        value={instructions}
        onChangeText={setInstructions}
        placeholder="Pasos de la receta…"
        multiline
        style={formStyles.multiline}
      />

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
  row: { flexDirection: "row", gap: 12 },
  col: { flex: 1 },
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
  multiline: { minHeight: 90, textAlignVertical: "top" },
  errorBox: {
    backgroundColor: COLOR.dangerBg,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
});
