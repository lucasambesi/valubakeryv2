/**
 * Almacenamiento del access token. En nativo usa `expo-secure-store` (keychain
 * / keystore); en web cae a `localStorage` (SecureStore no soporta web). Mantiene
 * una copia en memoria para que `apiFetch` adjunte el bearer sin async en cada call.
 */
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const TOKEN_KEY = "vb_access_token";
const isWeb = Platform.OS === "web";

let cached: string | null = null;

/** Token en memoria (sincrónico). `null` si no hay sesión cargada. */
export function getAuthToken(): string | null {
  return cached;
}

/** Carga el token persistido al arrancar la app. Devuelve el token o `null`. */
export async function loadAuthToken(): Promise<string | null> {
  if (isWeb) {
    cached =
      typeof localStorage !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
  } else {
    cached = await SecureStore.getItemAsync(TOKEN_KEY);
  }
  return cached;
}

/** Persiste el token (login/registro/aceptar invitación). */
export async function setAuthToken(token: string): Promise<void> {
  cached = token;
  if (isWeb) {
    if (typeof localStorage !== "undefined") localStorage.setItem(TOKEN_KEY, token);
  } else {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  }
}

/** Borra el token (logout o token inválido). */
export async function clearAuthToken(): Promise<void> {
  cached = null;
  if (isWeb) {
    if (typeof localStorage !== "undefined") localStorage.removeItem(TOKEN_KEY);
  } else {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }
}
