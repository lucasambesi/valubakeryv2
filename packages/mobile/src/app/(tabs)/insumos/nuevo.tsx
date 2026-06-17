/** Alta de insumo. Usa el formulario compartido y crea vía POST /api/v1/supplies. */
import type { SupplyCategoryDto } from "@valubakery/shared/contracts/supplies";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { AppBar } from "@/components/ui";
import { COLOR, SPACING } from "@/theme";
import {
  SupplyForm,
  type SupplyFormValues,
  createSupply,
  errorMessage,
  fetchCategories,
} from "./_layout";

export default function NuevoInsumo() {
  const [categories, setCategories] = useState<SupplyCategoryDto[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCategories().then((res) => {
      if (res.ok) setCategories(res.data);
    });
  }, []);

  async function onSubmit(v: SupplyFormValues) {
    setSubmitting(true);
    setError(null);
    const res = await createSupply({
      name: v.name,
      categoryId: v.categoryId,
      baseUnit: v.baseUnit,
      costMode: v.costMode,
      defaultWastePct: v.defaultWastePct,
      initialCostCents: v.costCents ?? undefined,
      lowStockThreshold: v.lowStockThreshold,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(errorMessage(res.error));
      return;
    }
    router.replace(`/insumos/${res.data.id}`);
  }

  return (
    <View style={styles.screen}>
      <AppBar
        onBack={() => router.back()}
        overline="Inventario"
        title="Nuevo insumo"
      />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <SupplyForm
          mode="create"
          categories={categories}
          submitting={submitting}
          error={error}
          submitLabel="Crear insumo"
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
