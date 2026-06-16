/**
 * Traduce los códigos de error del backend (`{ ok:false, error }`) a mensajes
 * para la repostera.
 */
const MESSAGES: Record<string, string> = {
  email_taken: "Ese email ya está registrado.",
  username_taken: "Ese usuario ya está en uso.",
  invalid_credentials: "Usuario o contraseña incorrectos.",
  invalid_input: "Revisá los datos ingresados.",
  invalid_json: "No se pudo procesar la solicitud.",
  unauthorized: "Tu sesión expiró. Volvé a iniciar sesión.",
  forbidden: "No tenés permiso para esta acción.",
  invalid_token: "El link no es válido.",
  expired: "El link venció. Pedí uno nuevo.",
  used: "Ese link ya fue usado.",
};

export function authErrorMessage(code: string): string {
  return MESSAGES[code] ?? "Algo salió mal. Probá de nuevo.";
}
