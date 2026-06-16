/**
 * Llamadas tipadas a los endpoints de auth (`/api/v1/auth/**`). Desenvuelven el
 * sobre `{ ok, data }` del backend y devuelven el `ApiResult` ya plano.
 */
import type {
  AuthSuccess,
  LoginInput,
  RegisterInput,
  RequestPasswordResetInput,
} from "@valubakery/shared/contracts/auth";
import { apiFetch, type ApiResult } from "@/lib/api";

interface Envelope<T> {
  ok: true;
  data: T;
}

function unwrap<T>(res: ApiResult<Envelope<T>>): ApiResult<T> {
  return res.ok ? { ok: true, data: res.data.data } : res;
}

export async function apiRegister(
  input: RegisterInput,
): Promise<ApiResult<AuthSuccess>> {
  return unwrap(
    await apiFetch<Envelope<AuthSuccess>>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  );
}

export async function apiLogin(
  input: LoginInput,
): Promise<ApiResult<AuthSuccess>> {
  return unwrap(
    await apiFetch<Envelope<AuthSuccess>>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  );
}

export async function apiRequestPasswordReset(
  input: RequestPasswordResetInput,
): Promise<ApiResult<{ requested: boolean }>> {
  return unwrap(
    await apiFetch<Envelope<{ requested: boolean }>>(
      "/api/v1/auth/password/forgot",
      { method: "POST", body: JSON.stringify(input) },
    ),
  );
}
