import { Stack } from "expo-router";

/** El grupo público arranca siempre en login. */
export const unstable_settings = { initialRouteName: "login" };

/** Stack del grupo público (auth): login → registro / recuperación. */
export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
