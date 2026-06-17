/**
 * Lista de insumos: AppBar con acción "+", buscador, chips de categoría y filas
 * con costo por unidad de uso + estado de stock (packaging). Programada contra el
 * contrato `@valubakery/shared/contracts/supplies`.
 */
import type {
  SupplyCategoryDto,
  SupplySummary,
} from "@valubakery/shared/contracts/supplies";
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
  CategoryChips,
  ListRow,
  Money,
  SearchBar,
  Text,
} from "@/components/ui";
import { COLOR, SPACING } from "@/theme";
import { UNIT_SHORT, fetchCategories, fetchSupplies } from "./_layout";

export default function InsumosList() {
  const [q, setQ] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [categories, setCategories] = useState<SupplyCategoryDto[]>([]);
  const [supplies, setSupplies] = useState<SupplySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCategories().then((res) => {
      if (res.ok) setCategories(res.data);
    });
  }, []);

  const load = useCallback(async () => {
    setError(null);
    const res = await fetchSupplies({
      q: q.trim() || undefined,
      categoryId: categoryId ?? undefined,
    });
    if (res.ok) setSupplies(res.data);
    else setError(res.error);
    setLoading(false);
  }, [q, categoryId]);

  // Debounce de la búsqueda / cambio de filtro.
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  // Refrescar al volver del alta/edición/detalle.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const chips = [
    { key: "all", label: "Todas" },
    ...categories.map((c) => ({ key: c.id, label: c.name })),
  ];

  return (
    <View style={styles.screen}>
      <AppBar
        overline="Inventario"
        title="Insumos"
        right={
          <Pressable
            onPress={() => router.push("/insumos/nuevo")}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Agregar insumo"
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Feather name="plus" size={26} color="#fff" />
          </Pressable>
        }
      />

      <View style={styles.controls}>
        <SearchBar
          value={q}
          onChangeText={setQ}
          placeholder="Buscar insumo…"
        />
        <View style={styles.chips}>
          <CategoryChips
            items={chips}
            value={categoryId ?? "all"}
            onChange={(k) => setCategoryId(k === "all" ? null : k)}
          />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
      >
        {loading ? (
          <ActivityIndicator color={COLOR.primary} style={styles.center} />
        ) : error ? (
          <Text variant="body" color={COLOR.danger} style={styles.center}>
            No se pudo cargar: {error}
          </Text>
        ) : supplies.length === 0 ? (
          <Text variant="body" color={COLOR.muted} style={styles.center}>
            {q || categoryId
              ? "Sin resultados para el filtro."
              : "Todavía no cargaste insumos. Tocá + para empezar."}
          </Text>
        ) : (
          <Card>
            {supplies.map((s, i) => (
              <ListRow
                key={s.id}
                name={s.name}
                meta={s.categoryName ?? "Sin categoría"}
                onPress={() => router.push(`/insumos/${s.id}`)}
                trailingChevron
                divider={i < supplies.length - 1}
                right={
                  <View style={styles.right}>
                    <Money
                      amount={s.currentCostCents / 100}
                      decimals={2}
                      variant="cardAmountSm"
                    />
                    <Text variant="micro" color={COLOR.muted}>
                      /{UNIT_SHORT[s.baseUnit]}
                    </Text>
                    {s.tracksStock ? (
                      <Badge
                        tone={s.lowStock ? "danger" : "neutral"}
                        label={`${s.stockQty} ${UNIT_SHORT[s.baseUnit]}`}
                      />
                    ) : null}
                  </View>
                }
              />
            ))}
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLOR.appBg },
  controls: { paddingHorizontal: SPACING.screenX, paddingTop: 16, gap: 12 },
  chips: { marginHorizontal: -SPACING.screenX, paddingHorizontal: SPACING.screenX },
  list: { padding: SPACING.screenX, paddingBottom: 120, gap: 12 },
  center: { textAlign: "center", marginTop: 48 },
  right: { alignItems: "flex-end", gap: 3 },
  pressed: { opacity: 0.6 },
});
