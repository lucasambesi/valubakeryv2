/**
 * Envío de emails de auth. En producción usa Resend (si hay `RESEND_API_KEY` +
 * `RESEND_FROM_EMAIL`); en dev (sin credenciales) loguea el link a consola para
 * poder seguir el flujo sin proveedor de email.
 */

function baseUrl(): string {
  return process.env.APP_URL ?? "http://localhost:3000";
}

interface OutgoingMail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

async function deliver(mail: OutgoingMail): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;

  if (apiKey && from) {
    const { Resend } = await import("resend");
    const resend = new Resend(apiKey);
    await resend.emails.send({
      from,
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    });
    return;
  }

  // Dev: sin credenciales Resend → log a consola (el token va en el link).
  console.info(
    `\n[auth/mailer] (dev) → ${mail.to}\n  ${mail.subject}\n  ${mail.text}\n`,
  );
}

/** Email de recuperación de contraseña (link con token, vence en 1 h). */
export async function sendPasswordResetEmail(
  to: string,
  token: string,
): Promise<void> {
  const link = `${baseUrl()}/reset-password?token=${token}`;
  await deliver({
    to,
    subject: "Restablecé tu contraseña — ValuBakery",
    text: `Restablecé tu contraseña entrando a: ${link}\nEl link vence en 1 hora. Si no lo pediste, ignorá este email.`,
    html: `<p>Restablecé tu contraseña con el siguiente link (vence en 1 hora):</p><p><a href="${link}">${link}</a></p><p>Si no lo pediste, ignorá este email.</p>`,
  });
}

/** Email de invitación a un negocio (link con token, vence en 7 días). */
export async function sendInvitationEmail(
  to: string,
  token: string,
  businessName: string,
): Promise<void> {
  const link = `${baseUrl()}/accept-invite?token=${token}`;
  await deliver({
    to,
    subject: `Te invitaron a ${businessName} — ValuBakery`,
    text: `Te sumaron como colaborador en ${businessName}. Aceptá la invitación y creá tu cuenta en: ${link}\nLa invitación vence en 7 días.`,
    html: `<p>Te sumaron como colaborador en <strong>${businessName}</strong>.</p><p>Aceptá la invitación y creá tu cuenta (vence en 7 días):</p><p><a href="${link}">${link}</a></p>`,
  });
}
