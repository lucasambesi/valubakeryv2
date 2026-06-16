import type { ZodType } from "zod";

/** Respuesta de éxito uniforme. */
export function jsonOk<T>(data: T, init?: ResponseInit): Response {
  return Response.json({ ok: true, data }, init);
}

/** Respuesta de error uniforme. */
export function jsonError(error: string, status = 400): Response {
  return Response.json({ ok: false, error }, { status });
}

/** Lee y valida el body con un schema Zod. Devuelve los datos o una Response 4xx lista. */
export async function parseBody<T>(
  req: Request,
  schema: ZodType<T>,
): Promise<{ ok: true; data: T } | { ok: false; response: Response }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { ok: false, response: jsonError("invalid_json", 400) };
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    return {
      ok: false,
      response: Response.json(
        { ok: false, error: "invalid_input", details: result.error.flatten() },
        { status: 422 },
      ),
    };
  }
  return { ok: true, data: result.data };
}
