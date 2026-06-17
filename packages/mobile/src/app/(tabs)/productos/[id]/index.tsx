/**
 * Editor de producto: resumen de pricing + lista de presentaciones (cada una con
 * su costo, precio y alerta de margen) + acciones. La presentación se edita en
 * su propia pantalla.
 */
import type { ProductDetail } from "@valubakery/shared/contracts/products";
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
  Money,
  PrimaryButton,
  Text,
} from "@/components/ui";
import { COLOR, RADIUS, SPACING } from "@/theme";
import {
  Field,
  addPresentation,
  costErrorLabel,
  deleteProduct,
  duplicateProduct,
  errorMessage,
  fetchProduct,
  marginBadge,
} from "../_layout";

export default function ProductoEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");

  const load = useCallback(async () => {
    const res = await fetchProduct(id);
    if (res.ok) setProduct(res.data);
    else setError(errorMessage(res.error));
  }, [id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function submitAdd() {
    if (!product) return;
    if (!newName.trim()) {
      setNotice("Poné un nombre (ej. 20 cm).");
      return;
    }
    setBusy(true);
    const oldIds = new Set(product.presentations.map((p) => p.id));
    const res = await addPresentation(id, {
      name: newName.trim(),
      laborMinutes: 0,
      priceCents: 0,
    });
    setBusy(false);
    if (!res.ok) {
      setNotice(errorMessage(res.error));
      return;
    }
    setAddOpen(false);
    setNewName("");
    setProduct(res.data);
    const created = res.data.presentations.find((p) => !oldIds.has(p.id));
    if (created) router.push(`/productos/${id}/${created.id}`);
  }

  function confirmDelete() {
    Alert.alert("Dar de baja", `¿Dar de baja "${product?.name}"?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Dar de baja",
        style: "destructive",
        onPress: async () => {
          const res = await deleteProduct(id);
          if (res.ok) router.back();
          else setNotice(errorMessage(res.error));
        },
      },
    ]);
  }
  async function onDuplicate() {
    setBusy(true);
    const res = await duplicateProduct(id);
    setBusy(false);
    if (res.ok) router.push(`/productos/${res.data.id}`);
    else setNotice(errorMessage(res.error));
  }

  if (!product) {
    return (
      <View style={styles.screen}>
        <AppBar onBack={() => router.back()} overline="Producto" title="Producto" />
        {error ? (
          <Text variant="body" color={COLOR.danger} style={styles.center}>{error}</Text>
        ) : (
          <ActivityIndicator color={COLOR.primary} style={styles.center} />
        )}
      </View>
    );
  }

  const pricingLabel = `${product.pricingMode === "markup" ? "Markup" : "Margen"} ${product.pricingValue}%`;

  return (
    <View style={styles.screen}>
      <AppBar
        onBack={() => router.back()}
        overline="Producto"
        title={product.name}
        right={
          <Pressable
            onPress={() => router.push(`/productos/${id}/editar`)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Editar producto"
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Feather name="edit-2" size={20} color="#fff" />
          </Pressable>
        }
      />

      <ScrollView contentContainerStyle={styles.content}>
        {notice ? (
          <Pressable onPress={() => setNotice(null)}>
            <View style={styles.notice}>
              <Text variant="body" color={COLOR.inkSoft}>{notice}</Text>
            </View>
          </Pressable>
        ) : null}

        <Card>
          <View style={styles.pricingRow}>
            <Badge tone="sub" label={pricingLabel} />
            <Badge tone={product.published ? "success" : "neutral"} label={product.published ? "Publicado" : "Borrador"} />
          </View>
          {product.description ? (
            <Text variant="body" color={COLOR.inkSoft} style={styles.desc}>{product.description}</Text>
          ) : null}
        </Card>

        <Text variant="section" color={COLOR.inkSoft} style={styles.sectionTitle}>
          Presentaciones
        </Text>
        {product.presentations.length === 0 ? (
          <Text variant="micro" color={COLOR.muted} style={styles.empty}>
            Sin presentaciones. Agregá un tamaño para empezar a costear.
          </Text>
        ) : (
          product.presentations.map((pres) => {
            const badge = pres.cost.ok ? marginBadge(pres.cost.breakdown.marginAlert) : null;
            return (
              <Pressable
                key={pres.id}
                onPress={() => router.push(`/productos/${id}/${pres.id}`)}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Card>
                  <View style={styles.presHead}>
                    <Text variant="bodyBold" color={COLOR.ink}>{pres.name}</Text>
                    <Feather name="chevron-right" size={18} color={COLOR.navInactive} />
                  </View>
                  {pres.cost.ok ? (
                    <View style={styles.presMetrics}>
                      <Metric label="Costo">
                        <Money amount={pres.cost.breakdown.totalCostCents / 100} variant="cardAmountSm" />
                      </Metric>
                      <Metric label="Precio">
                        {pres.priceCents > 0 ? (
                          <Money amount={pres.priceCents / 100} variant="cardAmountSm" />
                        ) : (
                          <Text variant="micro" color={COLOR.muted}>
                            sug. {Math.round(pres.cost.breakdown.suggestedPriceCents / 100)}
                          </Text>
                        )}
                      </Metric>
                      {badge ? <Badge tone={badge.tone} label={badge.label} /> : null}
                    </View>
                  ) : (
                    <Text variant="micro" color={COLOR.amberDeep} style={styles.presErr}>
                      {costErrorLabel(pres.cost.error)}
                    </Text>
                  )}
                </Card>
              </Pressable>
            );
          })
        )}

        <PrimaryButton variant="dashed" label="Agregar presentación" icon="plus" onPress={() => { setNewName(""); setAddOpen(true); }} style={styles.addBtn} />

        <View style={styles.actions}>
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

      <BottomSheet
        visible={addOpen}
        onClose={() => setAddOpen(false)}
        title="Nueva presentación"
        footer={<PrimaryButton label={busy ? "Creando…" : "Crear"} onPress={submitAdd} />}
      >
        <View style={styles.sheet}>
          <Field label="Nombre" value={newName} onChangeText={setNewName} placeholder="20 cm" autoFocus />
        </View>
      </BottomSheet>
    </View>
  );
}

function Metric({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.metric}>
      <Text variant="micro" color={COLOR.muted}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLOR.appBg },
  content: { padding: SPACING.screenX, paddingBottom: 120, gap: 12 },
  center: { textAlign: "center", marginTop: 60 },
  pricingRow: { flexDirection: "row", gap: 8 },
  desc: { marginTop: 10 },
  sectionTitle: { marginTop: 6, marginLeft: 2 },
  empty: { marginLeft: 2 },
  presHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  presMetrics: { flexDirection: "row", alignItems: "center", gap: 18, marginTop: 10 },
  presErr: { marginTop: 8 },
  metric: { gap: 2 },
  addBtn: { marginTop: 4 },
  notice: {
    backgroundColor: COLOR.pinkTintSoft,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLOR.pinkTint,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  actions: { flexDirection: "row", justifyContent: "space-around", marginTop: 6 },
  action: { flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 10, paddingHorizontal: 8 },
  sheet: { gap: 16 },
  pressed: { opacity: 0.6 },
});
