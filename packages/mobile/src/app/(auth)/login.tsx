import { router } from "expo-router";
import { useState } from "react";
import { apiLogin } from "@/lib/auth-api";
import { useSession } from "@/lib/session";
import { AuthScreen, Field, FormError, LinkButton, PrimaryButton } from "@/components/auth-form";
import { authErrorMessage } from "@/lib/auth-errors";

export default function LoginScreen() {
  const { signIn } = useSession();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    if (!identifier.trim() || !password) {
      setError("Completá usuario y contraseña.");
      return;
    }
    setError(null);
    setLoading(true);
    const res = await apiLogin({ identifier: identifier.trim(), password });
    setLoading(false);
    if (!res.ok) {
      setError(authErrorMessage(res.error));
      return;
    }
    // El guard del root layout redirige a (tabs) al cambiar el status.
    await signIn(res.data.token, res.data.user);
  }

  return (
    <AuthScreen title="ValuBakery" subtitle="Entrá a tu negocio">
      <FormError message={error} />
      <Field
        label="Usuario o email"
        value={identifier}
        onChangeText={setIdentifier}
        keyboardType="email-address"
        textContentType="username"
        placeholder="valu"
      />
      <Field
        label="Contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        textContentType="password"
        placeholder="••••••••"
        returnKeyType="done"
        onSubmitEditing={onSubmit}
      />
      <PrimaryButton
        label="Iniciar sesión"
        onPress={onSubmit}
        loading={loading}
        testID="login-submit"
      />
      <LinkButton
        label="Crear una cuenta nueva"
        onPress={() => router.push("/register")}
      />
      <LinkButton
        label="Olvidé mi contraseña"
        onPress={() => router.push("/forgot-password")}
      />
    </AuthScreen>
  );
}
