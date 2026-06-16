import { z } from "zod";

/**
 * Contratos de auth & cuentas (la frontera frontend ↔ backend del track T3).
 * Otros módulos definen su propio `contracts/<modulo>.ts` en su track —
 * imports directos, sin barrel index, para no colisionar.
 */

export const registerInput = z.object({
  username: z.string().trim().min(3).max(40),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(200),
  businessName: z.string().trim().min(1).max(120),
});
export type RegisterInput = z.infer<typeof registerInput>;

export const loginInput = z.object({
  // usuario o email
  identifier: z.string().trim().min(1),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginInput>;

export const requestPasswordResetInput = z.object({
  email: z.string().trim().email(),
});
export type RequestPasswordResetInput = z.infer<
  typeof requestPasswordResetInput
>;

export const resetPasswordInput = z.object({
  token: z.string().min(1),
  password: z.string().min(8).max(200),
});
export type ResetPasswordInput = z.infer<typeof resetPasswordInput>;

// Sólo se invitan employees: el owner es quien crea el negocio al registrarse.
export const inviteMemberInput = z.object({
  email: z.string().trim().email(),
});
export type InviteMemberInput = z.infer<typeof inviteMemberInput>;

// El invitado crea su cuenta al aceptar; su email queda fijado por la invitación.
export const acceptInvitationInput = z.object({
  token: z.string().min(1),
  username: z.string().trim().min(3).max(40),
  password: z.string().min(8).max(200),
  name: z.string().trim().max(120).optional(),
});
export type AcceptInvitationInput = z.infer<typeof acceptInvitationInput>;

/** Lo que el guard del service layer resuelve desde la sesión. */
export interface SessionUser {
  userId: string;
  businessId: string;
  role: "owner" | "employee";
  username: string;
}

/** Respuesta de register / login / accept-invitation: access token + usuario. */
export interface AuthSuccess {
  token: string;
  user: SessionUser;
}

/** Fila de la lista de miembros del negocio (E2.6, sólo `owner`). */
export interface MemberSummary {
  userId: string;
  username: string;
  email: string;
  name: string | null;
  role: "owner" | "employee";
  joinedAt: string;
}
