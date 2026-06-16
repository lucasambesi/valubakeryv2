/**
 * Sesión de la app: carga el token persistido al arrancar, valida contra
 * `/api/v1/me` y expone `signIn`/`signOut`. El root layout usa `status` para
 * decidir entre el grupo `(tabs)` (autenticado) y `(auth)` (login/registro).
 */
import type { SessionUser } from "@valubakery/shared/contracts/auth";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiFetch } from "@/lib/api";
import { clearAuthToken, loadAuthToken, setAuthToken } from "@/lib/token-store";

type Status = "loading" | "authenticated" | "unauthenticated";

interface SessionValue {
  status: Status;
  user: SessionUser | null;
  signIn: (token: string, user: SessionUser) => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error("useSession debe usarse dentro de <SessionProvider>");
  }
  return value;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const token = await loadAuthToken();
      if (!token) {
        if (active) setStatus("unauthenticated");
        return;
      }
      // El token existe: lo validamos y traemos el usuario actual.
      const res = await apiFetch<{ ok: true; data: SessionUser }>("/api/v1/me");
      if (!active) return;
      if (res.ok) {
        setUser(res.data.data);
        setStatus("authenticated");
      } else {
        await clearAuthToken();
        setStatus("unauthenticated");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo<SessionValue>(
    () => ({
      status,
      user,
      async signIn(token, nextUser) {
        await setAuthToken(token);
        setUser(nextUser);
        setStatus("authenticated");
      },
      async signOut() {
        await clearAuthToken();
        setUser(null);
        setStatus("unauthenticated");
      },
    }),
    [status, user],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}
