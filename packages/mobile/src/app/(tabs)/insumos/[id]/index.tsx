/**
 * Detalle del insumo: costo vigente, stock (packaging), historial de precio, y
 * acciones — editar, registrar compra (deriva costo/stock) y ajustar stock.
 */
import type {
  BaseUnit,
  PurchaseUnit,
  SupplyDetail,
} from "@valubakery/shared/contracts/supplies";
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
  ListRow,
  Money,
  PrimaryButton,
  Text,
} from "@/components/ui";
import { COLOR, RADIUS, SPACING } from "@/theme";
import {
  Field,
  UNIT_SHORT,
  adjustStock,
  deleteSupply,
  errorMessage,
  fetchSupply,
  parseDecimal,
  registerPurchase,
} from "../_layout";

const COST_MODE_LABEL = { last: "Último precio", avg: "Promedio ponderado" };
const PURCHASE_UNITS: Record<BaseUnit, { key: PurchaseUnit; label: string }[]> =
  {
    g: [
      { key: "g", label: "gramos" },
      { key: "kg", label: "kilos" },
    ],
    ml: [
      { key: "ml", label: "ml" },
      { key: "l", label: "litros" },
    ],
    cm: [
      { key: "cm", label: "cm" },
      { key: "m", label: "metros" },
    ],
    unit: [
      { key: "unit", label: "unidades" },
      { key: "dozen", label: "docenas" },
    ],
  };

function fmtDate(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export default function InsumoDetalle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [supply, setSupply] = useState<SupplyDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [pqty, setPqty] = useState("");
  const [punit, setPunit] = useState<PurchaseUnit>("g");
  const [pprice, setPprice] = useState("");

  const [stockOpen, setStockOpen] = useState(false);
  const [sdelta, setSdelta] = useState("");

  const load = useCallback(async () => {
    const res = await fetchSupply(id);
    if (res.ok) setSupply(res.data);
    else setError(errorMessage(res.error));
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  function openPurchase() {
    if (!supply) return;
    setPunit(PURCHASE_UNITS[supply.baseUnit][0].key);
    setPqty("");
    setPprice("");
    setPurchaseOpen(true);
  }

  async function submitPurchase() {
    const qty = parseDecimal(pqty);
    const price = parseDecimal(pprice);
    if (!qty || qty <= 0 || price == null || price < 0) {
      setNotice("Completá cantidad y precio.");
      return;
    }
    setBusy(true);
    const res = await registerPurchase({
      items: [
        { supplyId: id, qty, unit: punit, pricePaidCents: Math.round(price * 100) },
      ],
    });
    setBusy(false);
    if (!res.ok) {
      setNotice(errorMessage(res.error));
      return;
    }
    setPurchaseOpen(false);
    const a = res.data.alerts[0];
    setNotice(
      a
        ? `Compra registrada. Ojo: subió ${Math.round(a.pctChange * 100)}% vs el costo anterior.`
        : "Compra registrada.",
    );
    load();
  }

  async function submitStock() {
    const delta = parseDecimal(sdelta);
    if (delta == null || delta === 0) {
      setNotice("Ingresá un ajuste distinto de 0.");
      return;
    }
    setBusy(true);
    const res = await adjustStock(id, { qtyDelta: delta });
    setBusy(false);
    if (!res.ok) {
      setNotice(errorMessage(res.error));
      return;
    }
    setStockOpen(false);
    setSdelta("");
    load();
  }

  function confirmDelete() {
    Alert.alert(
      "Dar de baja",
      `¿Dar de baja "${supply?.name}"? Se oculta del listado (su historia se conserva).`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Dar de baja",
          style: "destructive",
          onPress: async () => {
            const res = await deleteSupply(id);
            if (res.ok) router.back();
            else setNotice(errorMessage(res.error));
          },
        },
      ],
    );
  }

  return (
    <View style={styles.screen}>
      <AppBar
        onBack={() => router.back()}
        overline="Insumo"
        title={supply?.name ?? "Insumo"}
        right={
          supply ? (
            <Pressable
              onPress={() => router.push(`/insumos/${id}/editar`)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Editar"
              style={({ pressed }) => pressed && styles.pressed}
            >
              <Feather name="edit-2" size={20} color="#fff" />
            </Pressable>
          ) : undefined
        }
      />

      {!supply ? (
        error ? (
          <Text variant="body" color={COLOR.danger} style={styles.center}>
            {error}
          </Text>
        ) : (
          <ActivityIndicator color={COLOR.primary} style={styles.center} />
        )
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {notice ? (
            <Pressable onPress={() => setNotice(null)}>
              <View style={styles.notice}>
                <Text variant="body" color={COLOR.inkSoft}>
                  {notice}
                </Text>
              </View>
            </Pressable>
          ) : null}

          {/* Resumen de costo */}
          <Card>
            <Text variant="section" color={COLOR.muted}>
              Costo por {UNIT_SHORT[supply.baseUnit]}
            </Text>
            <View style={styles.costRow}>
              <Money
                amount={supply.currentCostCents / 100}
                decimals={2}
                variant="heroAmount"
              />
            </View>
            <View style={styles.badges}>
              <Badge
                tone="category"
                label={supply.categoryName ?? "Sin categoría"}
              />
              <Badge tone="neutral" label={COST_MODE_LABEL[supply.costMode]} />
              {supply.defaultWastePct > 0 ? (
                <Badge tone="amber" label={`Merma ${supply.defaultWastePct}%`} />
              ) : null}
            </View>
          </Card>

          {/* Stock (packaging) */}
          {supply.tracksStock ? (
            <Card>
              <View style={styles.stockHead}>
                <View>
                  <Text variant="section" color={COLOR.muted}>
                    Stock
                  </Text>
                  <View style={styles.stockQtyRow}>
                    <Text variant="cardAmount" color={COLOR.ink}>
                      {supply.stockQty}
                    </Text>
                    <Text variant="body" color={COLOR.muted}>
                      {UNIT_SHORT[supply.baseUnit]}
                    </Text>
                    {supply.lowStock ? (
                      <Badge tone="danger" label="Stock bajo" icon="alert-triangle" />
                    ) : null}
                  </View>
                </View>
                <Pressable
                  onPress={() => {
                    setSdelta("");
                    setStockOpen(true);
                  }}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.linkBtn, pressed && styles.pressed]}
                >
                  <Feather name="sliders" size={15} color={COLOR.primary} />
                  <Text variant="button" color={COLOR.primary}>
                    Ajustar
                  </Text>
                </Pressable>
              </View>
              {supply.lowStockThreshold != null ? (
                <Text variant="micro" color={COLOR.muted} style={styles.hint}>
                  Umbral de aviso: {supply.lowStockThreshold}{" "}
                  {UNIT_SHORT[supply.baseUnit]}
                </Text>
              ) : null}
            </Card>
          ) : null}

          <PrimaryButton
            label="Registrar compra"
            icon="shopping-bag"
            onPress={openPurchase}
          />

          {/* Historial de precio */}
          <Card>
            <Text variant="section" color={COLOR.inkSoft} style={styles.cardTitle}>
              Historial de precio
            </Text>
            {supply.priceHistory.length === 0 ? (
              <Text variant="micro" color={COLOR.muted}>
                Sin movimientos de precio todavía.
              </Text>
            ) : (
              supply.priceHistory.map((h, i) => (
                <ListRow
                  key={h.id}
                  name={fmtDate(h.effectiveDate)}
                  meta={h.sourcePurchaseId ? "Compra" : "Ajuste manual"}
                  divider={i < supply.priceHistory.length - 1}
                  right={
                    <Money
                      amount={h.costCents / 100}
                      decimals={2}
                      variant="cardAmountSm"
                    />
                  }
                />
              ))
            )}
          </Card>

          <Pressable
            onPress={confirmDelete}
            accessibilityRole="button"
            style={({ pressed }) => [styles.deleteBtn, pressed && styles.pressed]}
          >
            <Feather name="trash-2" size={16} color={COLOR.danger} />
            <Text variant="button" color={COLOR.danger}>
              Dar de baja
            </Text>
          </Pressable>
        </ScrollView>
      )}

      {/* Sheet: registrar compra */}
      <BottomSheet
        visible={purchaseOpen}
        onClose={() => setPurchaseOpen(false)}
        title="Registrar compra"
        footer={
          <PrimaryButton
            label={busy ? "Registrando…" : "Registrar"}
            onPress={submitPurchase}
          />
        }
      >
        {supply ? (
          <View style={styles.sheet}>
            <Field
              label="Cantidad comprada"
              value={pqty}
              onChangeText={setPqty}
              keyboardType="decimal-pad"
              placeholder="25"
              autoFocus
            />
            <View style={styles.block}>
              <Text variant="section" color={COLOR.inkSoft} style={styles.cardTitle}>
                Unidad de la compra
              </Text>
              <CategoryChips
                items={PURCHASE_UNITS[supply.baseUnit]}
                value={punit}
                onChange={(k) => setPunit(k as PurchaseUnit)}
              />
            </View>
            <Field
              label="Precio pagado ($)"
              value={pprice}
              onChangeText={setPprice}
              keyboardType="decimal-pad"
              placeholder="5000"
            />
          </View>
        ) : null}
      </BottomSheet>

      {/* Sheet: ajustar stock */}
      <BottomSheet
        visible={stockOpen}
        onClose={() => setStockOpen(false)}
        title="Ajustar stock"
        footer={
          <PrimaryButton
            label={busy ? "Aplicando…" : "Aplicar ajuste"}
            onPress={submitStock}
          />
        }
      >
        <View style={styles.sheet}>
          <Field
            label={`Ajuste (+ ingreso / − salida, en ${supply ? UNIT_SHORT[supply.baseUnit] : ""})`}
            value={sdelta}
            onChangeText={setSdelta}
            keyboardType="numbers-and-punctuation"
            placeholder="-2"
            autoFocus
          />
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLOR.appBg },
  content: { padding: SPACING.screenX, paddingBottom: 120, gap: 14 },
  center: { textAlign: "center", marginTop: 48 },
  costRow: { flexDirection: "row", alignItems: "flex-end", marginTop: 4 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 12 },
  stockHead: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  stockQtyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 4,
  },
  linkBtn: { flexDirection: "row", alignItems: "center", gap: 5 },
  hint: { marginTop: 10 },
  cardTitle: { marginBottom: 10 },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 12,
  },
  notice: {
    backgroundColor: COLOR.pinkTintSoft,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLOR.pinkTint,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  sheet: { gap: 16 },
  block: { gap: 9 },
  pressed: { opacity: 0.6 },
});
