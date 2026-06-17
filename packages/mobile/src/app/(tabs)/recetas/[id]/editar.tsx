/** Edición de los metadatos de la receta (nombre, tipo, rendimiento, merma…). */
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";

import { AppBar, Text } from "@/components/ui";
import { COLOR, SPACING } from "@/theme";
import {
  RecipeForm,
  type RecipeFormValues,
  errorMessage,
  fetchRecipe,
  updateRecipe,
} from "../_layout";

export default function EditarReceta() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [initial, setInitial] = useState<RecipeFormValues | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRecipe(id).then((res) => {
      if (res.ok) {
        const r = res.data;
        setInitial({
          name: r.name,
          category: r.category,
          kind: r.kind,
          yieldQty: r.yieldQty,
          yieldUnit: r.yieldUnit,
          prepMinutes: r.prepMinutes,
          wastePct: r.wastePct,
          instructions: r.instructions,
        });
      } else {
        setLoadError(errorMessage(res.error));
      }
    });
  }, [id]);

  async function onSubmit(v: RecipeFormValues) {
    setSubmitting(true);
    setError(null);
    const res = await updateRecipe(id, {
      name: v.name,
      category: v.category,
      kind: v.kind,
      yieldQty: v.yieldQty,
      yieldUnit: v.yieldUnit,
      prepMinutes: v.prepMinutes,
      wastePct: v.wastePct,
      instructions: v.instructions,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(errorMessage(res.error));
      return;
    }
    router.back();
  }

  return (
    <View style={styles.screen}>
      <AppBar onBack={() => router.back()} overline="Receta" title="Editar receta" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {loadError ? (
          <Text variant="body" color={COLOR.danger} style={styles.center}>
            {loadError}
          </Text>
        ) : !initial ? (
          <ActivityIndicator color={COLOR.primary} style={styles.center} />
        ) : (
          <RecipeForm
            mode="edit"
            initial={initial}
            submitting={submitting}
            error={error}
            submitLabel="Guardar cambios"
            onSubmit={onSubmit}
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLOR.appBg },
  content: { padding: SPACING.screenX, paddingBottom: 120 },
  center: { textAlign: "center", marginTop: 48 },
});
