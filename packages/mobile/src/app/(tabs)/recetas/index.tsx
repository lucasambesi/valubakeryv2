/**
 * Lista de recetas: AppBar con "+", buscador, chips por tipo, y filas con costo
 * en vivo (o aviso si todavía no se puede costear).
 */
import type { RecipeKind, RecipeSummary } from "@valubakery/shared/contracts/recipes";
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
import { fetchRecipes } from "./_layout";

const KIND_CHIPS = [
  { key: "all", label: "Todas" },
  { key: "final", label: "Finales" },
  { key: "base", label: "Base" },
];

function meta(r: RecipeSummary): string {
  const parts: string[] = [];
  if (r.kind === "base") parts.push("Base");
  parts.push(r.category ?? "Sin categoría");
  if (r.yieldQty != null && r.yieldUnit) {
    parts.push(`rinde ${r.yieldQty} ${r.yieldUnit}`);
  }
  return parts.join(" · ");
}

export default function RecetasList() {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<RecipeKind | null>(null);
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const res = await fetchRecipes({ q: q.trim() || undefined, kind: kind ?? undefined });
    if (res.ok) setRecipes(res.data);
    else setError(res.error);
    setLoading(false);
  }, [q, kind]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <View style={styles.screen}>
      <AppBar
        overline="Catálogo"
        title="Recetas"
        right={
          <Pressable
            onPress={() => router.push("/recetas/nuevo")}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Nueva receta"
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Feather name="plus" size={26} color="#fff" />
          </Pressable>
        }
      />

      <View style={styles.controls}>
        <SearchBar value={q} onChangeText={setQ} placeholder="Buscar receta…" />
        <View style={styles.chips}>
          <CategoryChips
            items={KIND_CHIPS}
            value={kind ?? "all"}
            onChange={(k) => setKind(k === "all" ? null : (k as RecipeKind))}
          />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        {loading ? (
          <ActivityIndicator color={COLOR.primary} style={styles.center} />
        ) : error ? (
          <Text variant="body" color={COLOR.danger} style={styles.center}>
            No se pudo cargar: {error}
          </Text>
        ) : recipes.length === 0 ? (
          <Text variant="body" color={COLOR.muted} style={styles.center}>
            {q || kind ? "Sin resultados para el filtro." : "Todavía no tenés recetas. Tocá + para crear una."}
          </Text>
        ) : (
          <Card>
            {recipes.map((r, i) => (
              <ListRow
                key={r.id}
                name={r.name}
                meta={meta(r)}
                onPress={() => router.push(`/recetas/${r.id}`)}
                trailingChevron
                divider={i < recipes.length - 1}
                right={
                  r.cost.ok ? (
                    <Money amount={r.cost.breakdown.totalCents / 100} variant="cardAmountSm" />
                  ) : (
                    <Badge tone="amber" label="Sin costo" />
                  )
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
  pressed: { opacity: 0.6 },
});
