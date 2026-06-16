import { and, eq, or } from "drizzle-orm";
import type {
  AcceptInvitationInput,
  AuthSuccess,
  InviteMemberInput,
  MemberSummary,
  SessionUser,
} from "@valubakery/shared/contracts/auth";
import { txDb } from "@/lib/auth/db-tx";
import { signAccessToken } from "@/lib/auth/jwt";
import { sendInvitationEmail } from "@/lib/auth/mailer";
import { hashPassword } from "@/lib/auth/password";
import { generateToken } from "@/lib/auth/tokens";
import { db } from "@/lib/db";
import {
  businessMembers,
  businesses,
  invitations,
  users,
} from "@/lib/db/schema";

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 días

type InviteError = "already_member" | "already_invited";

/**
 * El `owner` invita a un employee a su negocio (E2.6). Crea la `invitation`
 * (rol fijo `employee`) y dispara el email con el link de aceptación.
 */
export async function inviteMember(
  businessId: string,
  input: InviteMemberInput,
): Promise<
  | { ok: true; data: { email: string; token: string; expiresAt: Date } }
  | { ok: false; error: InviteError }
> {
  const [alreadyMember] = await db
    .select({ userId: users.id })
    .from(users)
    .innerJoin(businessMembers, eq(businessMembers.userId, users.id))
    .where(
      and(
        eq(users.email, input.email),
        eq(businessMembers.businessId, businessId),
      ),
    )
    .limit(1);
  if (alreadyMember) return { ok: false, error: "already_member" };

  const [pending] = await db
    .select({
      expiresAt: invitations.expiresAt,
      acceptedAt: invitations.acceptedAt,
    })
    .from(invitations)
    .where(
      and(
        eq(invitations.businessId, businessId),
        eq(invitations.email, input.email),
      ),
    )
    .limit(1);
  if (pending && !pending.acceptedAt && pending.expiresAt.getTime() > Date.now()) {
    return { ok: false, error: "already_invited" };
  }

  const token = generateToken();
  const expiresAt = new Date(Date.now() + INVITE_TTL_MS);
  await db.insert(invitations).values({
    businessId,
    email: input.email,
    role: "employee",
    token,
    expiresAt,
  });

  const [business] = await db
    .select({ name: businesses.name })
    .from(businesses)
    .where(eq(businesses.id, businessId))
    .limit(1);
  await sendInvitationEmail(input.email, token, business?.name ?? "tu negocio");

  return { ok: true, data: { email: input.email, token, expiresAt } };
}

type AcceptError =
  | "invalid_token"
  | "expired"
  | "used"
  | "username_taken"
  | "email_taken";

/**
 * El invitado acepta: valida el token, crea su `user` (email fijado por la
 * invitación) + `business_member(employee)`, marca la invitación como aceptada
 * y emite el token de sesión ya scopeado a ese negocio.
 */
export async function acceptInvitation(
  input: AcceptInvitationInput,
): Promise<{ ok: true; data: AuthSuccess } | { ok: false; error: AcceptError }> {
  const [invite] = await db
    .select()
    .from(invitations)
    .where(eq(invitations.token, input.token))
    .limit(1);
  if (!invite) return { ok: false, error: "invalid_token" };
  if (invite.acceptedAt) return { ok: false, error: "used" };
  if (invite.expiresAt.getTime() < Date.now()) {
    return { ok: false, error: "expired" };
  }

  const clash = await db
    .select({ username: users.username, email: users.email })
    .from(users)
    .where(or(eq(users.username, input.username), eq(users.email, invite.email)));
  if (clash.some((u) => u.email === invite.email)) {
    return { ok: false, error: "email_taken" };
  }
  if (clash.some((u) => u.username === input.username)) {
    return { ok: false, error: "username_taken" };
  }

  const passwordHash = await hashPassword(input.password);
  const created = await txDb.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({
        email: invite.email,
        username: input.username,
        passwordHash,
        name: input.name ?? null,
      })
      .returning({ id: users.id, username: users.username });
    if (!user) throw new Error("no se pudo crear el usuario");

    await tx.insert(businessMembers).values({
      businessId: invite.businessId,
      userId: user.id,
      role: invite.role,
    });
    await tx
      .update(invitations)
      .set({ acceptedAt: new Date() })
      .where(eq(invitations.id, invite.id));

    return { userId: user.id, username: user.username };
  });

  const user: SessionUser = {
    userId: created.userId,
    businessId: invite.businessId,
    role: invite.role,
    username: created.username,
  };
  return { ok: true, data: { token: await signAccessToken(user), user } };
}

/** Lista los miembros del negocio (E2.6, sólo `owner`). */
export async function listMembers(businessId: string): Promise<MemberSummary[]> {
  const rows = await db
    .select({
      userId: users.id,
      username: users.username,
      email: users.email,
      name: users.name,
      role: businessMembers.role,
      joinedAt: businessMembers.joinedAt,
    })
    .from(businessMembers)
    .innerJoin(users, eq(users.id, businessMembers.userId))
    .where(eq(businessMembers.businessId, businessId));
  return rows.map((r) => ({ ...r, joinedAt: r.joinedAt.toISOString() }));
}

type RevokeError = "cannot_revoke_self" | "cannot_revoke_owner" | "not_found";

/** El `owner` revoca el acceso de un miembro (no a sí mismo ni a otro owner). */
export async function revokeMember(
  businessId: string,
  actingUserId: string,
  targetUserId: string,
): Promise<{ ok: true } | { ok: false; error: RevokeError }> {
  if (targetUserId === actingUserId) {
    return { ok: false, error: "cannot_revoke_self" };
  }
  const [member] = await db
    .select({ role: businessMembers.role })
    .from(businessMembers)
    .where(
      and(
        eq(businessMembers.businessId, businessId),
        eq(businessMembers.userId, targetUserId),
      ),
    )
    .limit(1);
  if (!member) return { ok: false, error: "not_found" };
  if (member.role === "owner") return { ok: false, error: "cannot_revoke_owner" };

  await db
    .delete(businessMembers)
    .where(
      and(
        eq(businessMembers.businessId, businessId),
        eq(businessMembers.userId, targetUserId),
      ),
    );
  return { ok: true };
}
