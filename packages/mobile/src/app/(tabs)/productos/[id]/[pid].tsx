/**
 * Editor de presentación: CostCard "costo en vivo" con las 4 capas, control de
 * precio final + alerta de margen, mano de obra/overhead, y composición (recetas
 * + packaging) vía BottomSheet. Programado contra el contrato.
 */
import type {
  PresentationDto,
  ProductDetail,
  QuantityUnit,
} from "@valubakery/shared/contracts/products";
import type { RecipeSummary } from "@valubakery/shared/contracts/recipes";
import type { SupplySummary } from "@valubakery/shared/contracts/supplies";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import {
  AppBar,
  Badge,
  BottomSheet,
  Card,
  CategoryChips,
  CostCard,
  ListRow,
  Money,
  PrimaryButton,
  Text,
} from "@/components/ui";
import { COLOR, RADIUS, SPACING } from "@/theme";
import {
  Field,
  addRecipe,
  addSupply,
  costErrorLabel,
  errorMessage,
  fetchProduct,
  fetchRecipes,
  fetchSupplies,
  marginBadge,
  parseDecimal,
  removePresentation,
  removeRecipeLine,
  removeSupplyLine,
  unitsFor,
  updatePresentation,
  updateRecipeLine,
  updateSupplyLine,
} from "../_layout";

export default function PresentacionEditor() {
  const { id, pid } = useLocalSearchParams<{ id: string; pid: string }>();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [priceInput, setPriceInput] = useState("");

  // Editar metadatos de la presentación
  const [editOpen, setEditOpen] = useState(false);
  const [eName, setEName] = useState("");
  const [eLabor, setELabor] = useState("");
  const [eOverhead, setEOverhead] = useState("");
  const [eQuota, setEQuota] = useState("");

  // Sheet de receta
  const [rOpen, setROpen] = useState(false);
  const [rEditId, setREditId] = useState<string | null>(null);
  const [rChild, setRChild] = useState<{ id: string; name: string; yieldUnit: string | null } | null>(null);
  const [rQty, setRQty] = useState("");
  const [rUnit, setRUnit] = useState("g");
  const [recipeList, setRecipeList] = useState<RecipeSummary[]>([]);

  // Sheet de packaging
  const [sOpen, setSOpen] = useState(false);
  const [sEditId, setSEditId] = useState<string | null>(null);
  const [sSupply, setSSupply] = useState<{ id: string; name: string; baseUnit: string } | null>(null);
  const [sQty, setSQty] = useState("");
  const [sUnit, setSUnit] = useState("unit");
  const [supplyList, setSupplyList] = useState<SupplySummary[]>([]);

  const pres: PresentationDto | undefined = product?.presentations.find((p) => p.id === pid);

  const load = useCallback(async () => {
    const res = await fetchProduct(id);
    if (res.ok) setProduct(res.data);
    else setLoadError(errorMessage(res.error));
  }, [id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  useEffect(() => {
    if (pres) setPriceInput(pres.priceCents > 0 ? String(pres.priceCents / 100) : "");
  }, [pres?.priceCents]);

  function apply(res: Awaited<ReturnType<typeof fetchProduct>>): boolean {
    setBusy(false);
    if (!res.ok) {
      setNotice(errorMessage(res.error));
      return false;
    }
    setProduct(res.data);
    return true;
  }

  // ── Precio ──
  async function savePrice() {
    const pesos = parseDecimal(priceInput);
    setBusy(true);
    apply(await updatePresentation(id, pid, { priceCents: pesos == null ? 0 : Math.round(pesos * 100) }));
  }
  async function useSuggested() {
    if (!pres?.cost.ok) return;
    const sug = pres.cost.breakdown.suggestedPriceCents;
    setBusy(true);
    if (apply(await updatePresentation(id, pid, { priceCents: sug }))) {
      setPriceInput(String(sug / 100));
    }
  }

  // ── Editar metadatos ──
  function openEdit() {
    if (!pres) return;
    setEName(pres.name);
    setELabor(pres.laborMinutes ? String(pres.laborMinutes) : "");
    setEOverhead(pres.overheadPct != null ? String(pres.overheadPct) : "");
    setEQuota(pres.quota != null ? String(pres.quota) : "");
    setEditOpen(true);
  }
  async function saveEdit() {
    if (!eName.trim()) {
      setNotice("El nombre es obligatorio.");
      return;
    }
    setBusy(true);
    const overhead = parseDecimal(eOverhead);
    const quota = parseDecimal(eQuota);
    if (
      apply(
        await updatePresentation(id, pid, {
          name: eName.trim(),
          laborMinutes: Math.round(parseDecimal(eLabor) ?? 0),
          overheadPct: eOverhead.trim() === "" ? null : (overhead ?? 0),
          quota: eQuota.trim() === "" ? null : Math.round(quota ?? 0),
        }),
      )
    ) {
      setEditOpen(false);
    }
  }

  // ── Recetas ──
  async function openRecipeAdd() {
    setREditId(null);
    setRChild(null);
    setRQty("");
    setROpen(true);
    const res = await fetchRecipes();
    if (res.ok) setRecipeList(res.data);
  }
  function openRecipeEdit(line: PresentationDto["recipes"][number]) {
    setREditId(line.id);
    setRChild({ id: line.recipeId, name: line.recipeName, yieldUnit: line.unit });
    setRQty(String(line.qty));
    setRUnit(line.unit);
    setROpen(true);
  }
  function pickRecipe(r: RecipeSummary) {
    setRChild({ id: r.id, name: r.name, yieldUnit: r.yieldUnit });
    setRUnit(unitsFor(r.yieldUnit ?? "unit")[0].key);
  }
  async function submitRecipe() {
    if (!rChild) return;
    const qty = parseDecimal(rQty);
    if (!qty || qty <= 0) { setNotice("Cantidad inválida."); return; }
    setBusy(true);
    const res = rEditId
      ? await updateRecipeLine(id, pid, rEditId, { qty, unit: rUnit as QuantityUnit })
      : await addRecipe(id, pid, { recipeId: rChild.id, qty, unit: rUnit as QuantityUnit });
    if (apply(res)) setROpen(false);
  }
  async function removeRecipe() {
    if (!rEditId) return;
    setBusy(true);
    if (apply(await removeRecipeLine(id, pid, rEditId))) setROpen(false);
  }

  // ── Packaging ──
  async function openSupplyAdd() {
    setSEditId(null);
    setSSupply(null);
    setSQty("");
    setSOpen(true);
    const res = await fetchSupplies();
    if (res.ok) setSupplyList(res.data);
  }
  function openSupplyEdit(line: PresentationDto["supplies"][number]) {
    setSEditId(line.id);
    setSSupply({ id: line.supplyId, name: line.supplyName, baseUnit: line.supplyBaseUnit });
    setSQty(String(line.qty));
    setSUnit(line.unit);
    setSOpen(true);
  }
  function pickSupply(s: SupplySummary) {
    setSSupply({ id: s.id, name: s.name, baseUnit: s.baseUnit });
    setSUnit(unitsFor(s.baseUnit)[0].key);
  }
  async function submitSupply() {
    if (!sSupply) return;
    const qty = parseDecimal(sQty);
    if (!qty || qty <= 0) { setNotice("Cantidad inválida."); return; }
    setBusy(true);
    const res = sEditId
      ? await updateSupplyLine(id, pid, sEditId, { qty, unit: sUnit as QuantityUnit })
      : await addSupply(id, pid, { supplyId: sSupply.id, qty, unit: sUnit as QuantityUnit });
    if (apply(res)) setSOpen(false);
  }
  async function removeSupply() {
    if (!sEditId) return;
    setBusy(true);
    if (apply(await removeSupplyLine(id, pid, sEditId))) setSOpen(false);
  }

  function confirmDelete() {
    Alert.alert("Quitar presentación", `¿Quitar "${pres?.name}"?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Quitar",
        style: "destructive",
        onPress: async () => {
          const res = await removePresentation(id, pid);
          if (res.ok) router.back();
          else setNotice(errorMessage(res.error));
        },
      },
    ]);
  }

  if (!pres) {
    return (
      <View style={styles.screen}>
        <AppBar onBack={() => router.back()} overline="Presentación" title="Presentación" />
        {loadError ? (
          <Text variant="body" color={COLOR.danger} style={styles.center}>{loadError}</Text>
        ) : (
          <ActivityIndicator color={COLOR.primary} style={styles.center} />
        )}
      </View>
    );
  }

  const cost = pres.cost;
  const composition = cost.ok
    ? [
        { label: "Ingredientes", value: cost.breakdown.layers.ingredientsCents },
        { label: "Packaging", value: cost.breakdown.layers.packagingCents },
        { label: "Mano de obra", value: cost.breakdown.layers.laborCents },
        { label: "Overhead", value: cost.breakdown.layers.overheadCents },
      ].filter((s) => s.value > 0)
    : [];
  const badge = cost.ok ? marginBadge(cost.breakdown.marginAlert) : null;

  return (
    <View style={styles.screen}>
      <AppBar
        onBack={() => router.back()}
        overline="Presentación"
        title={pres.name}
        floatingHeader
        right={
          <Pressable onPress={openEdit} hitSlop={10} accessibilityRole="button" accessibilityLabel="Editar presentación" style={({ pressed }) => pressed && styles.pressed}>
            <Feather name="sliders" size={20} color="#fff" />
          </Pressable>
        }
      />

      <ScrollView contentContainerStyle={styles.content}>
        {cost.ok ? (
          <CostCard floating amount={cost.breakdown.totalCostCents / 100} composition={composition} />
        ) : (
          <Card style={styles.floatingCard}>
            <View style={styles.live}>
              <Feather name="alert-circle" size={15} color={COLOR.amberDeep} />
              <Text variant="overline" color={COLOR.inkSoft}>Costo en vivo</Text>
            </View>
            <Text variant="bodyBold" color={COLOR.ink} style={styles.costErr}>{costErrorLabel(cost.error)}</Text>
          </Card>
        )}

        {notice ? (
          <Pressable onPress={() => setNotice(null)}>
            <View style={styles.notice}>
              <Text variant="body" color={COLOR.inkSoft}>{notice}</Text>
            </View>
          </Pressable>
        ) : null}

        {/* Precio */}
        <Card>
          <View style={styles.priceHead}>
            <Text variant="section" color={COLOR.inkSoft}>Precio de venta</Text>
            {badge ? <Badge tone={badge.tone} label={badge.label} /> : null}
          </View>
          {cost.ok ? (
            <Text variant="micro" color={COLOR.muted} style={styles.suggested}>
              Sugerido ({product?.pricingMode === "markup" ? "markup" : "margen"} {product?.pricingValue}%): $
              {(cost.breakdown.suggestedPriceCents / 100).toFixed(0)}
              {cost.breakdown.profitCents != null && cost.breakdown.marginPct != null
                ? ` · ganancia $${(cost.breakdown.profitCents / 100).toFixed(0)} (${Math.round(cost.breakdown.marginPct * 100)}%)`
                : ""}
            </Text>
          ) : null}
          <View style={styles.priceRow}>
            <View style={styles.priceField}>
              <Field label="Precio final ($)" value={priceInput} onChangeText={setPriceInput} keyboardType="decimal-pad" placeholder="0" />
            </View>
            <PrimaryButton label={busy ? "…" : "Guardar"} onPress={savePrice} fullWidth={false} style={styles.priceSave} />
          </View>
          {cost.ok ? (
            <Pressable onPress={useSuggested} hitSlop={6} style={({ pressed }) => pressed && styles.pressed}>
              <Text variant="button" color={COLOR.primary} style={styles.useSuggested}>Usar precio sugerido</Text>
            </Pressable>
          ) : null}
        </Card>

        {/* Recetas */}
        <Card>
          <Text variant="section" color={COLOR.inkSoft} style={styles.cardTitle}>Recetas</Text>
          {pres.recipes.length === 0 ? (
            <Text variant="micro" color={COLOR.muted}>Sin recetas todavía.</Text>
          ) : (
            pres.recipes.map((r, i) => (
              <ListRow
                key={r.id}
                name={r.recipeName}
                meta={`${r.qty} ${r.unit}`}
                divider={i < pres.recipes.length - 1}
                onPress={() => openRecipeEdit(r)}
                right={r.costCents != null ? <Money amount={r.costCents / 100} decimals={2} variant="cardAmountSm" /> : <Badge tone="amber" label="sin costo" />}
              />
            ))
          )}
          <PrimaryButton variant="dashed" label="Agregar receta" icon="plus" onPress={openRecipeAdd} style={styles.addBtn} />
        </Card>

        {/* Packaging */}
        <Card>
          <Text variant="section" color={COLOR.inkSoft} style={styles.cardTitle}>Packaging</Text>
          {pres.supplies.length === 0 ? (
            <Text variant="micro" color={COLOR.muted}>Sin packaging.</Text>
          ) : (
            pres.supplies.map((s, i) => (
              <ListRow
                key={s.id}
                name={s.supplyName}
                meta={`${s.qty} ${s.unit}`}
                divider={i < pres.supplies.length - 1}
                onPress={() => openSupplyEdit(s)}
                right={s.costCents != null ? <Money amount={s.costCents / 100} decimals={2} variant="cardAmountSm" /> : <Badge tone="amber" label="sin precio" />}
              />
            ))
          )}
          <PrimaryButton variant="dashed" label="Agregar packaging" icon="plus" onPress={openSupplyAdd} style={styles.addBtn} />
        </Card>

        <Pressable onPress={confirmDelete} style={({ pressed }) => [styles.deleteBtn, pressed && styles.pressed]}>
          <Feather name="trash-2" size={16} color={COLOR.danger} />
          <Text variant="button" color={COLOR.danger}>Quitar presentación</Text>
        </Pressable>
      </ScrollView>

      {/* Sheet editar metadatos */}
      <BottomSheet
        visible={editOpen}
        onClose={() => setEditOpen(false)}
        title="Editar presentación"
        footer={<PrimaryButton label={busy ? "Guardando…" : "Guardar"} onPress={saveEdit} />}
      >
        <View style={styles.sheet}>
          <Field label="Nombre" value={eName} onChangeText={setEName} placeholder="20 cm" />
          <Field label="Mano de obra (min)" value={eLabor} onChangeText={setELabor} keyboardType="decimal-pad" placeholder="0" />
          <Field label="Overhead (%) — vacío = hereda" value={eOverhead} onChangeText={setEOverhead} keyboardType="decimal-pad" placeholder="hereda settings" />
          <Field label="Cupo (opcional)" value={eQuota} onChangeText={setEQuota} keyboardType="decimal-pad" placeholder="sin cupo" />
        </View>
      </BottomSheet>

      {/* Sheet receta */}
      <BottomSheet
        visible={rOpen}
        onClose={() => setROpen(false)}
        title={rEditId ? "Editar receta" : "Agregar receta"}
        footer={rChild ? <PrimaryButton label={busy ? "Guardando…" : rEditId ? "Guardar" : "Agregar"} onPress={submitRecipe} /> : undefined}
      >
        {!rChild ? (
          <View style={styles.sheet}>
            {recipeList.length === 0 ? (
              <Text variant="body" color={COLOR.muted}>No hay recetas. Creá una primero.</Text>
            ) : (
              recipeList.map((r, i) => (
                <ListRow key={r.id} name={r.name} meta={r.yieldQty != null && r.yieldUnit ? `rinde ${r.yieldQty} ${r.yieldUnit}` : "sin rendimiento"} divider={i < recipeList.length - 1} trailingChevron onPress={() => pickRecipe(r)} />
              ))
            )}
          </View>
        ) : (
          <View style={styles.sheet}>
            <SelectedRow name={rChild.name} onChange={rEditId ? undefined : () => setRChild(null)} />
            <Field label="Cantidad" value={rQty} onChangeText={setRQty} keyboardType="decimal-pad" placeholder="1" autoFocus />
            <UnitPicker unit={rChild.yieldUnit ?? "unit"} value={rUnit} onChange={setRUnit} />
            {rEditId ? <RemoveBtn label="Quitar receta" onPress={removeRecipe} /> : null}
          </View>
        )}
      </BottomSheet>

      {/* Sheet packaging */}
      <BottomSheet
        visible={sOpen}
        onClose={() => setSOpen(false)}
        title={sEditId ? "Editar packaging" : "Agregar packaging"}
        footer={sSupply ? <PrimaryButton label={busy ? "Guardando…" : sEditId ? "Guardar" : "Agregar"} onPress={submitSupply} /> : undefined}
      >
        {!sSupply ? (
          <View style={styles.sheet}>
            {supplyList.length === 0 ? (
              <Text variant="body" color={COLOR.muted}>No hay insumos. Cargá uno primero.</Text>
            ) : (
              supplyList.map((s, i) => (
                <ListRow key={s.id} name={s.name} meta={s.categoryName ?? "Sin categoría"} divider={i < supplyList.length - 1} trailingChevron onPress={() => pickSupply(s)} />
              ))
            )}
          </View>
        ) : (
          <View style={styles.sheet}>
            <SelectedRow name={sSupply.name} onChange={sEditId ? undefined : () => setSSupply(null)} />
            <Field label="Cantidad" value={sQty} onChangeText={setSQty} keyboardType="decimal-pad" placeholder="1" autoFocus />
            <UnitPicker unit={sSupply.baseUnit} value={sUnit} onChange={setSUnit} />
            {sEditId ? <RemoveBtn label="Quitar packaging" onPress={removeSupply} /> : null}
          </View>
        )}
      </BottomSheet>
    </View>
  );
}

function SelectedRow({ name, onChange }: { name: string; onChange?: () => void }) {
  return (
    <View style={styles.selectedRow}>
      <Text variant="bodyBold" color={COLOR.ink}>{name}</Text>
      {onChange ? (
        <Pressable onPress={onChange} hitSlop={8}>
          <Text variant="button" color={COLOR.primary}>Cambiar</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
function UnitPicker({ unit, value, onChange }: { unit: string; value: string; onChange: (k: string) => void }) {
  return (
    <View style={styles.block}>
      <Text variant="section" color={COLOR.inkSoft}>Unidad</Text>
      <CategoryChips items={unitsFor(unit)} value={value} onChange={onChange} />
    </View>
  );
}
function RemoveBtn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.removeBtn, pressed && styles.pressed]}>
      <Feather name="trash-2" size={15} color={COLOR.danger} />
      <Text variant="button" color={COLOR.danger}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLOR.appBg },
  content: { padding: SPACING.screenX, paddingBottom: 120, gap: 14 },
  center: { textAlign: "center", marginTop: 60 },
  floatingCard: { marginTop: -32 },
  live: { flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 8 },
  costErr: { marginTop: 2 },
  priceHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  suggested: { marginBottom: 12 },
  priceRow: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  priceField: { flex: 1 },
  priceSave: { paddingHorizontal: 20 },
  useSuggested: { marginTop: 12, textAlign: "center" },
  cardTitle: { marginBottom: 12 },
  addBtn: { marginTop: 14 },
  notice: {
    backgroundColor: COLOR.pinkTintSoft,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLOR.pinkTint,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  deleteBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingVertical: 12 },
  sheet: { gap: 16 },
  block: { gap: 9 },
  selectedRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  removeBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingVertical: 8 },
  pressed: { opacity: 0.6 },
});
