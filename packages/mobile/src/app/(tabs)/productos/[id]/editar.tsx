/** Edición de metadatos + modo de precio del producto. */
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";

import { AppBar, Text } from "@/components/ui";
import { COLOR, SPACING } from "@/theme";
import {
  ProductForm,
  type ProductFormValues,
  errorMessage,
  fetchProduct,
  updateProduct,
} from "../_layout";

export default function EditarProducto() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [initial, setInitial] = useState<ProductFormValues | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchProduct(id).then((res) => {
      if (res.ok) {
        const p = res.data;
        setInitial({
          name: p.name,
          category: p.category,
          description: p.description,
          pricingMode: p.pricingMode,
          pricingValue: p.pricingValue,
          published: p.published,
        });
      } else setLoadError(errorMessage(res.error));
    });
  }, [id]);

  async function onSubmit(v: ProductFormValues) {
    setSubmitting(true);
    setError(null);
    const res = await updateProduct(id, {
      name: v.name,
      category: v.category,
      description: v.description,
      pricingMode: v.pricingMode,
      pricingValue: v.pricingValue,
      published: v.published,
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
      <AppBar onBack={() => router.back()} overline="Producto" title="Editar producto" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {loadError ? (
          <Text variant="body" color={COLOR.danger} style={styles.center}>{loadError}</Text>
        ) : !initial ? (
          <ActivityIndicator color={COLOR.primary} style={styles.center} />
        ) : (
          <ProductForm mode="edit" initial={initial} submitting={submitting} error={error} submitLabel="Guardar cambios" onSubmit={onSubmit} />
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
