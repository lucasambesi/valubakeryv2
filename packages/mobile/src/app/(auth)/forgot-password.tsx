import { router } from "expo-router";
import { useState } from "react";
import {
  AuthScreen,
  Field,
  FormError,
  FormNotice,
  LinkButton,
  PrimaryButton,
} from "@/components/auth-form";
import { apiRequestPasswordReset } from "@/lib/auth-api";
import { authErrorMessage } from "@/lib/auth-errors";

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    if (!email.trim()) {
      setError("Ingresá tu email.");
      return;
    }
    setError(null);
    setNotice(null);
    setLoading(true);
    const res = await apiRequestPasswordReset({ email: email.trim() });
    setLoading(false);
    if (!res.ok) {
      setError(authErrorMessage(res.error));
      return;
    }
    setNotice(
      "Si el email está registrado, te enviamos un link para restablecer la contraseña.",
    );
  }

  return (
    <AuthScreen
      title="Recuperar contraseña"
      subtitle="Te mandamos un link por email"
    >
      <FormError message={error} />
      <FormNotice message={notice} />
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        placeholder="valu@bakery.com"
        returnKeyType="done"
        onSubmitEditing={onSubmit}
      />
      <PrimaryButton
        label="Enviar link"
        onPress={onSubmit}
        loading={loading}
        testID="forgot-submit"
      />
      <LinkButton label="Volver a iniciar sesión" onPress={() => router.replace("/login")} />
    </AuthScreen>
  );
}
