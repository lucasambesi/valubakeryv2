import { createPresentationInput } from "@valubakery/shared/contracts/products";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk, parseBody } from "@/lib/http";
import { addPresentation } from "@/lib/products/presentations";

/** POST /api/v1/products/:id/presentations — agrega una presentación (tamaño). */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, createPresentationInput);
  if (!body.ok) return body.response;

  const { id } = await params;
  const result = await addPresentation(auth.user.businessId, id, body.data);
  if (!result.ok) return jsonError(result.error, 404);
  return jsonOk(result.data, { status: 201 });
}
