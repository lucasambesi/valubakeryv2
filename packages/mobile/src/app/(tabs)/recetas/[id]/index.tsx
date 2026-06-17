/**
 * Editor de receta: CostCard "costo en vivo" + composición, secciones de
 * ingredientes y sub-recetas (agregar/editar vía BottomSheet), y acciones
 * (editar metadatos, duplicar, escalar, baja). Programado contra el contrato.
 */
import type {
  QuantityUnit,
  RecipeDetail,
  RecipeSummary,
} from "@valubakery/shared/contracts/recipes";
import type { SupplySummary } from "@valubakery/shared/contracts/supplies";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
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
  SearchBar,
  Text,
} from "@/components/ui";
import { COLOR, RADIUS, SPACING } from "@/theme";
import {
  Field,
  addComponent,
  addIngredient,
  costErrorLabel,
  deleteRecipe,
  duplicateRecipe,
  errorMessage,
  fetchRecipe,
  fetchRecipes,
  fetchSupplies,
  parseDecimal,
  removeComponent,
  removeIngredient,
  scaleRecipe,
  unitsFor,
  updateComponent,
  updateIngredient,
} from "../_layout";

export default function RecetaEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [recipe, setRecipe] = useState<RecipeDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Sheet de ingrediente (alta/edición)
  const [ingOpen, setIngOpen] = useState(false);
  const [ingEditId, setIngEditId] = useState<string | null>(null);
  const [ingSupply, setIngSupply] = useState<{
    id: string;
    name: string;
    baseUnit: string;
  } | null>(null);
  const [ingQty, setIngQty] = useState("");
  const [ingUnit, setIngUnit] = useState("g");
  const [supplyQuery, setSupplyQuery] = useState("");
  const [supplyList, setSupplyList] = useState<SupplySummary[]>([]);

  // Sheet de sub-receta (alta/edición)
  const [compOpen, setCompOpen] = useState(false);
  const [compEditId, setCompEditId] = useState<string | null>(null);
  const [compChild, setCompChild] = useState<{
    id: string;
    name: string;
    yieldUnit: string | null;
  } | null>(null);
  const [compQty, setCompQty] = useState("");
  const [compUnit, setCompUnit] = useState("g");
  const [recipeList, setRecipeList] = useState<RecipeSummary[]>([]);

  // Sheet de escalar
  const [scaleOpen, setScaleOpen] = useState(false);
  const [scaleFactor, setScaleFactor] = useState("");

  const load = useCallback(async () => {
    const res = await fetchRecipe(id);
    if (res.ok) setRecipe(res.data);
    else setError(errorMessage(res.error));
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  function apply(res: Awaited<ReturnType<typeof fetchRecipe>>, okNotice?: string) {
    setBusy(false);
    if (!res.ok) {
      setNotice(errorMessage(res.error));
      return false;
    }
    setRecipe(res.data);
    if (okNotice) setNotice(okNotice);
    return true;
  }

  // ── Ingredientes ──
  async function openIngAdd() {
    setIngEditId(null);
    setIngSupply(null);
    setIngQty("");
    setSupplyQuery("");
    setIngOpen(true);
    const res = await fetchSupplies();
    if (res.ok) setSupplyList(res.data);
  }
  function openIngEdit(ing: RecipeDetail["ingredients"][number]) {
    setIngEditId(ing.id);
    setIngSupply({ id: ing.supplyId, name: ing.supplyName, baseUnit: ing.supplyBaseUnit });
    setIngQty(String(ing.qty));
    setIngUnit(ing.unit);
    setIngOpen(true);
  }
  function pickSupply(s: SupplySummary) {
    setIngSupply({ id: s.id, name: s.name, baseUnit: s.baseUnit });
    setIngUnit(unitsFor(s.baseUnit)[0].key);
  }
  async function submitIngredient() {
    if (!ingSupply) return;
    const qty = parseDecimal(ingQty);
    if (!qty || qty <= 0) {
      setNotice("Ingresá una cantidad válida.");
      return;
    }
    setBusy(true);
    const res = ingEditId
      ? await updateIngredient(id, ingEditId, { qty, unit: ingUnit as QuantityUnit })
      : await addIngredient(id, { supplyId: ingSupply.id, qty, unit: ingUnit as QuantityUnit });
    if (apply(res)) setIngOpen(false);
  }
  async function removeIng() {
    if (!ingEditId) return;
    setBusy(true);
    if (apply(await removeIngredient(id, ingEditId))) setIngOpen(false);
  }

  // ── Sub-recetas ──
  async function openCompAdd() {
    setCompEditId(null);
    setCompChild(null);
    setCompQty("");
    setCompOpen(true);
    const res = await fetchRecipes();
    if (res.ok) setRecipeList(res.data.filter((r) => r.id !== id));
  }
  function openCompEdit(c: RecipeDetail["components"][number]) {
    setCompEditId(c.id);
    setCompChild({ id: c.childRecipeId, name: c.childName, yieldUnit: c.childYieldUnit });
    setCompQty(String(c.qty));
    setCompUnit(c.unit);
    setCompOpen(true);
  }
  function pickChild(r: RecipeSummary) {
    setCompChild({ id: r.id, name: r.name, yieldUnit: r.yieldUnit });
    setCompUnit(unitsFor(r.yieldUnit ?? "unit")[0].key);
  }
  async function submitComponent() {
    if (!compChild) return;
    const qty = parseDecimal(compQty);
    if (!qty || qty <= 0) {
      setNotice("Ingresá una cantidad válida.");
      return;
    }
    setBusy(true);
    const res = compEditId
      ? await updateComponent(id, compEditId, { qty, unit: compUnit as QuantityUnit })
      : await addComponent(id, { childRecipeId: compChild.id, qty, unit: compUnit as QuantityUnit });
    if (apply(res)) setCompOpen(false);
  }
  async function removeComp() {
    if (!compEditId) return;
    setBusy(true);
    if (apply(await removeComponent(id, compEditId))) setCompOpen(false);
  }

  // ── Acciones de receta ──
  async function onDuplicate() {
    setBusy(true);
    const res = await duplicateRecipe(id);
    setBusy(false);
    if (res.ok) router.push(`/recetas/${res.data.id}`);
    else setNotice(errorMessage(res.error));
  }
  async function submitScale() {
    const f = parseDecimal(scaleFactor);
    if (!f || f <= 0) {
      setNotice("Ingresá un factor válido (> 0).");
      return;
    }
    setBusy(true);
    if (apply(await scaleRecipe(id, f))) {
      setScaleOpen(false);
      setScaleFactor("");
    }
  }
  function confirmDelete() {
    Alert.alert("Dar de baja", `¿Dar de baja "${recipe?.name}"?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Dar de baja",
        style: "destructive",
        onPress: async () => {
          const res = await deleteRecipe(id);
          if (res.ok) router.back();
          else setNotice(errorMessage(res.error));
        },
      },
    ]);
  }

  if (!recipe) {
    return (
      <View style={styles.screen}>
        <AppBar onBack={() => router.back()} overline="Receta" title="Receta" />
        {error ? (
          <Text variant="body" color={COLOR.danger} style={styles.center}>
            {error}
          </Text>
        ) : (
          <ActivityIndicator color={COLOR.primary} style={styles.center} />
        )}
      </View>
    );
  }

  const cost = recipe.cost;

  return (
    <View style={styles.screen}>
      <AppBar
        onBack={() => router.back()}
        overline={recipe.kind === "base" ? "Sub-receta" : "Receta"}
        title={recipe.name}
        floatingHeader
        right={
          <Pressable
            onPress={() => router.push(`/recetas/${id}/editar`)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Editar receta"
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Feather name="edit-2" size={20} color="#fff" />
          </Pressable>
        }
      />

      <ScrollView contentContainerStyle={styles.content}>
        {cost.ok ? (
          <CostCard
            floating
            amount={cost.breakdown.totalCents / 100}
            composition={cost.breakdown.lines.map((l) => ({
              label: l.name,
              value: l.cents,
            }))}
          />
        ) : (
          <Card style={styles.floatingCard}>
            <View style={styles.live}>
              <Feather name="alert-circle" size={15} color={COLOR.amberDeep} />
              <Text variant="overline" color={COLOR.inkSoft}>
                Costo en vivo
              </Text>
            </View>
            <Text variant="bodyBold" color={COLOR.ink} style={styles.costErr}>
              {costErrorLabel(cost.error)}
            </Text>
          </Card>
        )}

        {cost.ok && recipe.yieldQty != null && recipe.yieldUnit ? (
          <Text variant="micro" color={COLOR.muted} style={styles.yieldLine}>
            Rinde {recipe.yieldQty} {recipe.yieldUnit}
            {cost.breakdown.costPerYieldUnitCents != null
              ? ` · $${(cost.breakdown.costPerYieldUnitCents / 100).toFixed(2)} por ${recipe.yieldUnit}`
              : ""}
          </Text>
        ) : null}

        {notice ? (
          <Pressable onPress={() => setNotice(null)}>
            <View style={styles.notice}>
              <Text variant="body" color={COLOR.inkSoft}>
                {notice}
              </Text>
            </View>
          </Pressable>
        ) : null}

        {/* Ingredientes */}
        <Card>
          <Text variant="section" color={COLOR.inkSoft} style={styles.cardTitle}>
            Ingredientes
          </Text>
          {recipe.ingredients.length === 0 ? (
            <Text variant="micro" color={COLOR.muted}>
              Sin ingredientes todavía.
            </Text>
          ) : (
            recipe.ingredients.map((ing, i) => (
              <ListRow
                key={ing.id}
                name={ing.supplyName}
                meta={`${ing.qty} ${ing.unit}${ing.wastePct != null ? ` · merma ${ing.wastePct}%` : ""}`}
                divider={i < recipe.ingredients.length - 1}
                onPress={() => openIngEdit(ing)}
                right={
                  ing.lineCostCents != null ? (
                    <Money amount={ing.lineCostCents / 100} decimals={2} variant="cardAmountSm" />
                  ) : (
                    <Badge tone="amber" label="sin precio" />
                  )
                }
              />
            ))
          )}
          <PrimaryButton
            variant="dashed"
            label="Agregar ingrediente"
            icon="plus"
            onPress={openIngAdd}
            style={styles.addBtn}
          />
        </Card>

        {/* Sub-recetas */}
        <Card>
          <Text variant="section" color={COLOR.inkSoft} style={styles.cardTitle}>
            Sub-recetas
          </Text>
          {recipe.components.length === 0 ? (
            <Text variant="micro" color={COLOR.muted}>
              Sin sub-recetas.
            </Text>
          ) : (
            recipe.components.map((c, i) => (
              <ListRow
                key={c.id}
                name={c.childName}
                meta={`${c.qty} ${c.unit}`}
                divider={i < recipe.components.length - 1}
                onPress={() => openCompEdit(c)}
                right={
                  c.costCents != null ? (
                    <Money amount={c.costCents / 100} decimals={2} variant="cardAmountSm" />
                  ) : (
                    <Badge tone="amber" label="sin costo" />
                  )
                }
              />
            ))
          )}
          <PrimaryButton
            variant="dashed"
            label="Agregar sub-receta"
            icon="plus"
            onPress={openCompAdd}
            style={styles.addBtn}
          />
        </Card>

        {recipe.instructions ? (
          <Card>
            <Text variant="section" color={COLOR.inkSoft} style={styles.cardTitle}>
              Procedimiento
            </Text>
            <Text variant="body" color={COLOR.ink}>
              {recipe.instructions}
            </Text>
          </Card>
        ) : null}

        {/* Acciones */}
        <View style={styles.actions}>
          <Pressable onPress={() => setScaleOpen(true)} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
            <Feather name="maximize-2" size={16} color={COLOR.primary} />
            <Text variant="button" color={COLOR.primary}>Escalar</Text>
          </Pressable>
          <Pressable onPress={onDuplicate} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
            <Feather name="copy" size={16} color={COLOR.primary} />
            <Text variant="button" color={COLOR.primary}>Duplicar</Text>
          </Pressable>
          <Pressable onPress={confirmDelete} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
            <Feather name="trash-2" size={16} color={COLOR.danger} />
            <Text variant="button" color={COLOR.danger}>Baja</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Sheet ingrediente */}
      <BottomSheet
        visible={ingOpen}
        onClose={() => setIngOpen(false)}
        title={ingEditId ? "Editar ingrediente" : "Agregar ingrediente"}
        footer={
          ingSupply ? (
            <PrimaryButton
              label={busy ? "Guardando…" : ingEditId ? "Guardar" : "Agregar"}
              onPress={submitIngredient}
            />
          ) : undefined
        }
      >
        {!ingSupply ? (
          <View style={styles.sheet}>
            <SearchBar value={supplyQuery} onChangeText={setSupplyQuery} placeholder="Buscar insumo…" />
            {supplyList
              .filter((s) => s.name.toLowerCase().includes(supplyQuery.trim().toLowerCase()))
              .map((s, i, arr) => (
                <ListRow
                  key={s.id}
                  name={s.name}
                  meta={s.categoryName ?? "Sin categoría"}
                  divider={i < arr.length - 1}
                  trailingChevron
                  onPress={() => pickSupply(s)}
                />
              ))}
          </View>
        ) : (
          <View style={styles.sheet}>
            <View style={styles.selectedRow}>
              <Text variant="bodyBold" color={COLOR.ink}>{ingSupply.name}</Text>
              {!ingEditId ? (
                <Pressable onPress={() => setIngSupply(null)} hitSlop={8}>
                  <Text variant="button" color={COLOR.primary}>Cambiar</Text>
                </Pressable>
              ) : null}
            </View>
            <Field label="Cantidad" value={ingQty} onChangeText={setIngQty} keyboardType="decimal-pad" placeholder="500" autoFocus />
            <View style={styles.block}>
              <Text variant="section" color={COLOR.inkSoft}>Unidad</Text>
              <CategoryChips items={unitsFor(ingSupply.baseUnit)} value={ingUnit} onChange={setIngUnit} />
            </View>
            {ingEditId ? (
              <Pressable onPress={removeIng} style={({ pressed }) => [styles.removeBtn, pressed && styles.pressed]}>
                <Feather name="trash-2" size={15} color={COLOR.danger} />
                <Text variant="button" color={COLOR.danger}>Quitar de la receta</Text>
              </Pressable>
            ) : null}
          </View>
        )}
      </BottomSheet>

      {/* Sheet sub-receta */}
      <BottomSheet
        visible={compOpen}
        onClose={() => setCompOpen(false)}
        title={compEditId ? "Editar sub-receta" : "Agregar sub-receta"}
        footer={
          compChild ? (
            <PrimaryButton
              label={busy ? "Guardando…" : compEditId ? "Guardar" : "Agregar"}
              onPress={submitComponent}
            />
          ) : undefined
        }
      >
        {!compChild ? (
          <View style={styles.sheet}>
            {recipeList.length === 0 ? (
              <Text variant="body" color={COLOR.muted}>No hay otras recetas para usar.</Text>
            ) : (
              recipeList.map((r, i) => (
                <ListRow
                  key={r.id}
                  name={r.name}
                  meta={r.yieldQty != null && r.yieldUnit ? `rinde ${r.yieldQty} ${r.yieldUnit}` : "sin rendimiento"}
                  divider={i < recipeList.length - 1}
                  trailingChevron
                  onPress={() => pickChild(r)}
                />
              ))
            )}
          </View>
        ) : (
          <View style={styles.sheet}>
            <View style={styles.selectedRow}>
              <Text variant="bodyBold" color={COLOR.ink}>{compChild.name}</Text>
              {!compEditId ? (
                <Pressable onPress={() => setCompChild(null)} hitSlop={8}>
                  <Text variant="button" color={COLOR.primary}>Cambiar</Text>
                </Pressable>
              ) : null}
            </View>
            <Field label="Cantidad" value={compQty} onChangeText={setCompQty} keyboardType="decimal-pad" placeholder="250" autoFocus />
            <View style={styles.block}>
              <Text variant="section" color={COLOR.inkSoft}>Unidad</Text>
              <CategoryChips items={unitsFor(compChild.yieldUnit ?? "unit")} value={compUnit} onChange={setCompUnit} />
            </View>
            {compEditId ? (
              <Pressable onPress={removeComp} style={({ pressed }) => [styles.removeBtn, pressed && styles.pressed]}>
                <Feather name="trash-2" size={15} color={COLOR.danger} />
                <Text variant="button" color={COLOR.danger}>Quitar de la receta</Text>
              </Pressable>
            ) : null}
          </View>
        )}
      </BottomSheet>

      {/* Sheet escalar */}
      <BottomSheet
        visible={scaleOpen}
        onClose={() => setScaleOpen(false)}
        title="Escalar receta"
        footer={<PrimaryButton label={busy ? "Escalando…" : "Escalar"} onPress={submitScale} />}
      >
        <View style={styles.sheet}>
          <Text variant="body" color={COLOR.muted}>
            Multiplica el rendimiento y todas las cantidades por el factor.
          </Text>
          <Field label="Factor" value={scaleFactor} onChangeText={setScaleFactor} keyboardType="decimal-pad" placeholder="2" autoFocus />
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLOR.appBg },
  content: { padding: SPACING.screenX, paddingBottom: 120, gap: 14 },
  center: { textAlign: "center", marginTop: 60 },
  floatingCard: { marginTop: -32 },
  live: { flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 8 },
  costErr: { marginTop: 2 },
  yieldLine: { marginTop: -6, marginLeft: 2 },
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
  actions: { flexDirection: "row", justifyContent: "space-around", marginTop: 4 },
  action: { flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 10, paddingHorizontal: 8 },
  sheet: { gap: 16 },
  block: { gap: 9 },
  selectedRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  removeBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingVertical: 8 },
  pressed: { opacity: 0.6 },
});
