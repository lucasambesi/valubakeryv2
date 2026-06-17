/** Lista de productos: precio (rango) + alerta de margen por fila. */
import type { ProductSummary } from "@valubakery/shared/contracts/products";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import {
  AppBar,
  Badge,
  Card,
  ListRow,
  Money,
  SearchBar,
  Text,
} from "@/components/ui";
import { COLOR, SPACING } from "@/theme";
import { fetchProducts, marginBadge } from "./_layout";

function meta(p: ProductSummary): string {
  const parts: string[] = [];
  parts.push(p.category ?? "Sin categoría");
  parts.push(`${p.presentationCount} ${p.presentationCount === 1 ? "presentación" : "presentaciones"}`);
  if (!p.published) parts.push("borrador");
  return parts.join(" · ");
}

export default function ProductosList() {
  const [q, setQ] = useState("");
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const res = await fetchProducts({ q: q.trim() || undefined });
    if (res.ok) setProducts(res.data);
    else setError(res.error);
    setLoading(false);
  }, [q]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <View style={styles.screen}>
      <AppBar
        overline="Catálogo"
        title="Productos"
        right={
          <Pressable
            onPress={() => router.push("/productos/nuevo")}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Nuevo producto"
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Feather name="plus" size={26} color="#fff" />
          </Pressable>
        }
      />
      <View style={styles.controls}>
        <SearchBar value={q} onChangeText={setQ} placeholder="Buscar producto…" />
      </View>

      <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        {loading ? (
          <ActivityIndicator color={COLOR.primary} style={styles.center} />
        ) : error ? (
          <Text variant="body" color={COLOR.danger} style={styles.center}>No se pudo cargar: {error}</Text>
        ) : products.length === 0 ? (
          <Text variant="body" color={COLOR.muted} style={styles.center}>
            {q ? "Sin resultados." : "Todavía no tenés productos. Tocá + para crear uno."}
          </Text>
        ) : (
          <Card>
            {products.map((p, i) => {
              const badge = p.marginAlert && p.marginAlert !== "ok" ? marginBadge(p.marginAlert) : null;
              return (
                <ListRow
                  key={p.id}
                  name={p.name}
                  meta={meta(p)}
                  onPress={() => router.push(`/productos/${p.id}`)}
                  trailingChevron
                  divider={i < products.length - 1}
                  right={
                    <View style={styles.right}>
                      {p.priceRangeCents ? (
                        <Money amount={p.priceRangeCents.min / 100} variant="cardAmountSm" />
                      ) : (
                        <Text variant="micro" color={COLOR.muted}>Sin precio</Text>
                      )}
                      {badge ? <Badge tone={badge.tone} label={badge.label} /> : null}
                    </View>
                  }
                />
              );
            })}
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLOR.appBg },
  controls: { paddingHorizontal: SPACING.screenX, paddingTop: 16 },
  list: { padding: SPACING.screenX, paddingBottom: 120, gap: 12 },
  center: { textAlign: "center", marginTop: 48 },
  right: { alignItems: "flex-end", gap: 4 },
  pressed: { opacity: 0.6 },
});
