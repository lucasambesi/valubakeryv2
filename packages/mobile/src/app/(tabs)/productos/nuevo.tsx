/** Alta de producto. Tras crear, va al editor para cargar presentaciones. */
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { AppBar } from "@/components/ui";
import { COLOR, SPACING } from "@/theme";
import {
  ProductForm,
  type ProductFormValues,
  createProduct,
  errorMessage,
} from "./_layout";

export default function NuevoProducto() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(v: ProductFormValues) {
    setSubmitting(true);
    setError(null);
    const res = await createProduct({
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
    router.replace(`/productos/${res.data.id}`);
  }

  return (
    <View style={styles.screen}>
      <AppBar onBack={() => router.back()} overline="Catálogo" title="Nuevo producto" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ProductForm mode="create" submitting={submitting} error={error} submitLabel="Crear producto" onSubmit={onSubmit} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLOR.appBg },
  content: { padding: SPACING.screenX, paddingBottom: 120 },
});
