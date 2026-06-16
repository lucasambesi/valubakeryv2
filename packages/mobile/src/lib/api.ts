/**
 * Cliente HTTP de la app → backend (API v1). Base configurable por env
 * (`EXPO_PUBLIC_API_URL`). Adjunta el bearer token de la sesión (track de auth)
 * cuando hay una, y propaga el `error` del backend en respuestas 4xx/5xx.
 */
import { getAuthToken } from "@/lib/token-store";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000";

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<ApiResult<T>> {
  try {
    const token = getAuthToken();
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init?.headers,
      },
    });
    if (!res.ok) {
      let error = `HTTP ${res.status}`;
      try {
        const body = (await res.json()) as { error?: unknown };
        if (typeof body?.error === "string") error = body.error;
      } catch {
        // respuesta sin body JSON → queda el `HTTP <status>`
      }
      return { ok: false, status: res.status, error };
    }
    return { ok: true, data: (await res.json()) as T };
  } catch (e) {
    return { ok: false, status: 0, error: String(e) };
  }
}
