import { router } from "expo-router";
import { useState } from "react";
import { apiRegister } from "@/lib/auth-api";
import { useSession } from "@/lib/session";
import { AuthScreen, Field, FormError, LinkButton, PrimaryButton } from "@/components/auth-form";
import { authErrorMessage } from "@/lib/auth-errors";

export default function RegisterScreen() {
  const { signIn } = useSession();
  const [businessName, setBusinessName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    if (!businessName.trim() || !username.trim() || !email.trim() || !password) {
      setError("Completá todos los campos.");
      return;
    }
    if (password.length < 8) {
      setError("La contraseña necesita al menos 8 caracteres.");
      return;
    }
    setError(null);
    setLoading(true);
    const res = await apiRegister({
      businessName: businessName.trim(),
      username: username.trim(),
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (!res.ok) {
      setError(authErrorMessage(res.error));
      return;
    }
    await signIn(res.data.token, res.data.user);
  }

  return (
    <AuthScreen title="Creá tu negocio" subtitle="Registrate y empezá a costear">
      <FormError message={error} />
      <Field
        label="Nombre del negocio"
        value={businessName}
        onChangeText={setBusinessName}
        autoCapitalize="words"
        placeholder="Valu Bakery"
      />
      <Field
        label="Usuario"
        value={username}
        onChangeText={setUsername}
        placeholder="valu"
      />
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        placeholder="valu@bakery.com"
      />
      <Field
        label="Contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholder="mínimo 8 caracteres"
        returnKeyType="done"
        onSubmitEditing={onSubmit}
      />
      <PrimaryButton
        label="Crear cuenta"
        onPress={onSubmit}
        loading={loading}
        testID="register-submit"
      />
      <LinkButton label="Ya tengo cuenta" onPress={() => router.replace("/login")} />
    </AuthScreen>
  );
}
