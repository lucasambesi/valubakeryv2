/** Edición de insumo. Pre-llena el formulario compartido y hace PATCH. */
import type { SupplyCategoryDto } from "@valubakery/shared/contracts/supplies";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";

import { AppBar, Text } from "@/components/ui";
import { COLOR, SPACING } from "@/theme";
import {
  SupplyForm,
  type SupplyFormValues,
  errorMessage,
  fetchCategories,
  fetchSupply,
  updateSupply,
} from "../_layout";

export default function EditarInsumo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [categories, setCategories] = useState<SupplyCategoryDto[]>([]);
  const [initial, setInitial] = useState<SupplyFormValues | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCategories().then((res) => {
      if (res.ok) setCategories(res.data);
    });
    fetchSupply(id).then((res) => {
      if (res.ok) {
        const s = res.data;
        setInitial({
          name: s.name,
          categoryId: s.categoryId,
          baseUnit: s.baseUnit,
          costMode: s.costMode,
          defaultWastePct: s.defaultWastePct,
          costCents: s.currentCostCents,
          lowStockThreshold: s.lowStockThreshold,
        });
      } else {
        setLoadError(errorMessage(res.error));
      }
    });
  }, [id]);

  async function onSubmit(v: SupplyFormValues) {
    setSubmitting(true);
    setError(null);
    const res = await updateSupply(id, {
      name: v.name,
      categoryId: v.categoryId,
      costMode: v.costMode,
      defaultWastePct: v.defaultWastePct,
      currentCostCents: v.costCents ?? undefined,
      lowStockThreshold: v.lowStockThreshold,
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
      <AppBar
        onBack={() => router.back()}
        overline="Inventario"
        title="Editar insumo"
      />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {loadError ? (
          <Text variant="body" color={COLOR.danger} style={styles.center}>
            {loadError}
          </Text>
        ) : !initial ? (
          <ActivityIndicator color={COLOR.primary} style={styles.center} />
        ) : (
          <SupplyForm
            mode="edit"
            categories={categories}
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
