/**
 * Componentes de formulario compartidos por las pantallas de `(auth)`. Vive en
 * `components/` (fuera de `app/`) para que Expo Router no lo trate como ruta.
 * Estética sobre los tokens de `@valubakery/shared` (shell mínimo mobile; el
 * diseño fino es E3, diferido).
 */
import { COLOR, RADIUS, SPACING } from "@valubakery/shared/design/tokens";
import { type ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function AuthScreen({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: COLOR.appBg }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.logo, { backgroundColor: COLOR.logo }]}>
            <Text style={styles.logoTxt}>V</Text>
          </View>
          <Text style={[styles.title, { color: COLOR.ink }]}>{title}</Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: COLOR.inkSoft }]}>
              {subtitle}
            </Text>
          ) : null}
          <View style={styles.form}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Field({
  label,
  ...props
}: { label: string } & TextInputProps) {
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: COLOR.inkSoft }]}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          { backgroundColor: COLOR.card, borderColor: COLOR.cardBorder, color: COLOR.ink },
        ]}
        placeholderTextColor={COLOR.muted}
        autoCapitalize="none"
        autoCorrect={false}
        {...props}
      />
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  loading,
  disabled,
  testID,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
}) {
  const off = loading || disabled;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: COLOR.primary, opacity: off ? 0.6 : pressed ? 0.9 : 1 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text style={styles.btnTxt}>{label}</Text>
      )}
    </Pressable>
  );
}

export function LinkButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.link} hitSlop={8}>
      <Text style={[styles.linkTxt, { color: COLOR.primary }]}>{label}</Text>
    </Pressable>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View style={[styles.errBox, { backgroundColor: COLOR.dangerBg }]}>
      <Text style={[styles.errTxt, { color: COLOR.danger }]}>{message}</Text>
    </View>
  );
}

export function FormNotice({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View style={[styles.noticeBox, { backgroundColor: COLOR.successBg }]}>
      <Text style={[styles.noticeTxt, { color: COLOR.success }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: SPACING.screenX,
    paddingVertical: 32,
    gap: 6,
  },
  logo: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.lg,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 8,
  },
  logoTxt: { color: COLOR.pinkTint, fontSize: 26, fontWeight: "800" },
  title: { fontSize: 26, fontWeight: "800", textAlign: "center" },
  subtitle: { fontSize: 14, textAlign: "center", marginBottom: 8 },
  form: { gap: 14, marginTop: 12 },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: "600" },
  input: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  btn: {
    borderRadius: RADIUS.pill,
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  btnTxt: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  link: { alignItems: "center", paddingVertical: 8 },
  linkTxt: { fontSize: 14, fontWeight: "600" },
  errBox: { borderRadius: RADIUS.md, paddingHorizontal: 14, paddingVertical: 10 },
  errTxt: { fontSize: 14, fontWeight: "600", textAlign: "center" },
  noticeBox: { borderRadius: RADIUS.md, paddingHorizontal: 14, paddingVertical: 10 },
  noticeTxt: { fontSize: 14, fontWeight: "600", textAlign: "center" },
});
