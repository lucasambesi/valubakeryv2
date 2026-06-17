/**
 * Módulo de la sección Insumos: layout (Stack) + el toolkit compartido del slice
 * (cliente API tipado y formulario de alta/edición).
 *
 * Por qué viven acá: Expo Router enruta TODO `.ts/.tsx` bajo `app/` (sólo excluye
 * `+api`/`+html`/`+middleware`; el prefijo `_` NO excluye), y este track sólo
 * puede tocar `app/(tabs)/insumos*`. El `_layout` es el módulo de la sección, y
 * el router ignora sus named exports (sólo usa el default). Así evitamos rutas
 * fantasma sin sacar archivos fuera de `app/`.
 */
import type {
  AdjustStockInput,
  BaseUnit,
  CostMode,
  CreateSupplyInput,
  RegisterPurchaseInput,
  RegisterPurchaseResult,
  SupplyCategoryDto,
  SupplyDetail,
  SupplyKind,
  SupplySummary,
  UpdateSupplyInput,
} from "@valubakery/shared/contracts/supplies";
import { Stack } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

import {
  Badge,
  CategoryChips,
  PrimaryButton,
  SegmentedControl,
  Text,
} from "@/components/ui";
import { COLOR, FONT_FAMILY, RADIUS } from "@/theme";
import { apiFetch, type ApiResult } from "@/lib/api";

export default function InsumosLayout() {
  // Sin header nativo (usamos el AppBar del UI kit). El tab `insumos` resuelve acá.
  return <Stack screenOptions={{ headerShown: false }} />;
}

// ─── Cliente API tipado (mismo patrón Envelope/unwrap que lib/auth-api.ts) ────

interface Envelope<T> {
  ok: true;
  data: T;
}

function unwrap<T>(res: ApiResult<Envelope<T>>): ApiResult<T> {
  return res.ok ? { ok: true, data: res.data.data } : res;
}

export interface SupplyListFilters {
  q?: string;
  categoryId?: string;
  kind?: SupplyKind;
}

export async function fetchSupplies(
  filters: SupplyListFilters = {},
): Promise<ApiResult<SupplySummary[]>> {
  const qs = new URLSearchParams();
  if (filters.q) qs.set("q", filters.q);
  if (filters.categoryId) qs.set("categoryId", filters.categoryId);
  if (filters.kind) qs.set("kind", filters.kind);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiFetch<Envelope<{ supplies: SupplySummary[] }>>(
    `/api/v1/supplies${suffix}`,
  );
  return res.ok ? { ok: true, data: res.data.data.supplies } : res;
}

export async function fetchSupply(
  id: string,
): Promise<ApiResult<SupplyDetail>> {
  return unwrap(await apiFetch<Envelope<SupplyDetail>>(`/api/v1/supplies/${id}`));
}

export async function fetchCategories(): Promise<ApiResult<SupplyCategoryDto[]>> {
  const res = await apiFetch<Envelope<{ categories: SupplyCategoryDto[] }>>(
    "/api/v1/supplies/categories",
  );
  return res.ok ? { ok: true, data: res.data.data.categories } : res;
}

export async function createSupply(
  input: CreateSupplyInput,
): Promise<ApiResult<SupplyDetail>> {
  return unwrap(
    await apiFetch<Envelope<SupplyDetail>>("/api/v1/supplies", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  );
}

export async function updateSupply(
  id: string,
  input: UpdateSupplyInput,
): Promise<ApiResult<SupplyDetail>> {
  return unwrap(
    await apiFetch<Envelope<SupplyDetail>>(`/api/v1/supplies/${id}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
  );
}

export async function deleteSupply(
  id: string,
): Promise<ApiResult<{ deleted: boolean }>> {
  return unwrap(
    await apiFetch<Envelope<{ deleted: boolean }>>(`/api/v1/supplies/${id}`, {
      method: "DELETE",
    }),
  );
}

export async function adjustStock(
  id: string,
  input: AdjustStockInput,
): Promise<ApiResult<SupplyDetail>> {
  return unwrap(
    await apiFetch<Envelope<SupplyDetail>>(`/api/v1/supplies/${id}/stock`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  );
}

export async function registerPurchase(
  input: RegisterPurchaseInput,
): Promise<ApiResult<RegisterPurchaseResult>> {
  return unwrap(
    await apiFetch<Envelope<RegisterPurchaseResult>>("/api/v1/purchases", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  );
}

const ERROR_MESSAGES: Record<string, string> = {
  category_not_found: "La categoría seleccionada no existe.",
  not_found: "No se encontró el insumo.",
  not_tracked: "Este insumo no lleva stock (sólo packaging).",
  insufficient_stock: "No hay stock suficiente para ese ajuste.",
  incompatible_unit: "La unidad de compra no es compatible con la del insumo.",
  supply_not_found: "Alguno de los insumos no existe.",
  invalid_input: "Revisá los datos cargados.",
  unauthorized: "Tu sesión expiró. Volvé a entrar.",
};

/** Traduce el código de error del backend a un mensaje para la UI. */
export function errorMessage(code: string): string {
  return ERROR_MESSAGES[code] ?? "Algo salió mal. Probá de nuevo.";
}

/** Abreviatura de la unidad base, para etiquetas ("$/g", "12 un"). */
export const UNIT_SHORT: Record<BaseUnit, string> = {
  g: "g",
  ml: "ml",
  unit: "un",
  cm: "cm",
};

// ─── Formulario compartido de alta/edición ───────────────────────────────────

export interface SupplyFormValues {
  name: string;
  categoryId: string | null;
  baseUnit: BaseUnit;
  costMode: CostMode;
  defaultWastePct: number;
  /** Costo por unidad base en centavos, o null si quedó vacío. */
  costCents: number | null;
  lowStockThreshold: number | null;
}

export interface SupplyFormProps {
  mode: "create" | "edit";
  categories: SupplyCategoryDto[];
  initial?: Partial<SupplyFormValues>;
  submitting?: boolean;
  error?: string | null;
  submitLabel: string;
  onSubmit: (values: SupplyFormValues) => void;
}

const UNIT_OPTIONS: { key: BaseUnit; label: string }[] = [
  { key: "g", label: "Gramos (g)" },
  { key: "ml", label: "Mililitros (ml)" },
  { key: "unit", label: "Unidad" },
  { key: "cm", label: "Centímetros (cm)" },
];

/** "12,5" | "12.5" → 12.5 ; vacío/invalid → null. */
export function parseDecimal(s: string): number | null {
  const t = s.trim().replace(",", ".");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function SupplyForm({
  mode,
  categories,
  initial,
  submitting,
  error,
  submitLabel,
  onSubmit,
}: SupplyFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [categoryId, setCategoryId] = useState<string | null>(
    initial?.categoryId ?? null,
  );
  const [baseUnit, setBaseUnit] = useState<BaseUnit>(initial?.baseUnit ?? "g");
  const [costMode, setCostMode] = useState<CostMode>(
    initial?.costMode ?? "last",
  );
  const [waste, setWaste] = useState(
    initial?.defaultWastePct != null ? String(initial.defaultWastePct) : "",
  );
  const [cost, setCost] = useState(
    initial?.costCents != null ? (initial.costCents / 100).toString() : "",
  );
  const [threshold, setThreshold] = useState(
    initial?.lowStockThreshold != null
      ? String(initial.lowStockThreshold)
      : "",
  );
  const [touched, setTouched] = useState(false);

  const categoryChips = useMemo(
    () => [
      { key: "none", label: "Sin categoría" },
      ...categories.map((c) => ({ key: c.id, label: c.name })),
    ],
    [categories],
  );
  const isPackaging =
    categories.find((c) => c.id === categoryId)?.kind === "packaging";
  const nameError = touched && !name.trim();

  function submit() {
    setTouched(true);
    if (!name.trim()) return;
    const pesos = parseDecimal(cost);
    onSubmit({
      name: name.trim(),
      categoryId,
      baseUnit,
      costMode,
      defaultWastePct: parseDecimal(waste) ?? 0,
      costCents: pesos == null ? null : Math.round(pesos * 100),
      lowStockThreshold: isPackaging ? parseDecimal(threshold) : null,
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

      <Field
        label="Nombre"
        value={name}
        onChangeText={setName}
        placeholder="Harina 000"
        autoFocus={mode === "create"}
      />
      {nameError ? (
        <Text variant="micro" color={COLOR.danger}>
          El nombre es obligatorio.
        </Text>
      ) : null}

      <View style={formStyles.block}>
        <FieldLabel>Categoría</FieldLabel>
        <CategoryChips
          items={categoryChips}
          value={categoryId ?? "none"}
          onChange={(k) => setCategoryId(k === "none" ? null : k)}
        />
      </View>

      <View style={formStyles.block}>
        <FieldLabel>Unidad de uso</FieldLabel>
        {mode === "edit" ? (
          <Badge
            tone="category"
            label={
              UNIT_OPTIONS.find((u) => u.key === baseUnit)?.label ?? baseUnit
            }
          />
        ) : (
          <CategoryChips
            items={UNIT_OPTIONS.map((u) => ({ key: u.key, label: u.label }))}
            value={baseUnit}
            onChange={(k) => setBaseUnit(k as BaseUnit)}
          />
        )}
      </View>

      <View style={formStyles.block}>
        <FieldLabel>Modo de costo</FieldLabel>
        <SegmentedControl
          items={[
            { key: "last", label: "Último" },
            { key: "avg", label: "Promedio" },
          ]}
          value={costMode}
          onChange={(k) => setCostMode(k as CostMode)}
        />
      </View>

      <View style={formStyles.row}>
        <View style={formStyles.col}>
          <Field
            label={`Costo por ${UNIT_SHORT[baseUnit]} ($)`}
            value={cost}
            onChangeText={setCost}
            keyboardType="decimal-pad"
            placeholder="0,00"
          />
        </View>
        <View style={formStyles.col}>
          <Field
            label="Merma (%)"
            value={waste}
            onChangeText={setWaste}
            keyboardType="decimal-pad"
            placeholder="0"
          />
        </View>
      </View>

      {isPackaging ? (
        <Field
          label={`Stock bajo (umbral, ${UNIT_SHORT[baseUnit]})`}
          value={threshold}
          onChangeText={setThreshold}
          keyboardType="decimal-pad"
          placeholder="10"
        />
      ) : null}

      <PrimaryButton
        label={submitLabel}
        onPress={submit}
        icon={submitting ? undefined : "check"}
      />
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
  ...props
}: { label: string } & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={formStyles.field}>
      <FieldLabel>{label}</FieldLabel>
      <TextInput
        style={formStyles.input}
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
  errorBox: {
    backgroundColor: COLOR.dangerBg,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
});
