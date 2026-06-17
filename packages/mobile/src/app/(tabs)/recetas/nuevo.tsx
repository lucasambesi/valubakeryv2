/** Alta de receta (metadatos). Tras crear, va al editor para cargar ingredientes. */
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { AppBar } from "@/components/ui";
import { COLOR, SPACING } from "@/theme";
import {
  RecipeForm,
  type RecipeFormValues,
  createRecipe,
  errorMessage,
} from "./_layout";

export default function NuevaReceta() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(v: RecipeFormValues) {
    setSubmitting(true);
    setError(null);
    const res = await createRecipe({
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
    router.replace(`/recetas/${res.data.id}`);
  }

  return (
    <View style={styles.screen}>
      <AppBar onBack={() => router.back()} overline="Catálogo" title="Nueva receta" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <RecipeForm
          mode="create"
          submitting={submitting}
          error={error}
          submitLabel="Crear receta"
          onSubmit={onSubmit}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLOR.appBg },
  content: { padding: SPACING.screenX, paddingBottom: 120 },
});
