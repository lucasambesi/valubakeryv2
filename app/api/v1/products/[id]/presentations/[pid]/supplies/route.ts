import { addPresentationSupplyInput } from "@valubakery/shared/contracts/products";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonError, jsonOk, parseBody } from "@/lib/http";
import { addPresentationSupply } from "@/lib/products/composition";

const ERROR_STATUS: Record<string, number> = {
  not_found: 404,
  supply_not_found: 422,
};

/** POST …/presentations/:pid/supplies — agrega packaging a la composición. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string; pid: string }> },
) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, addPresentationSupplyInput);
  if (!body.ok) return body.response;

  const { id, pid } = await params;
  const result = await addPresentationSupply(
    auth.user.businessId,
    id,
    pid,
    body.data,
  );
  if (!result.ok) return jsonError(result.error, ERROR_STATUS[result.error] ?? 400);
  return jsonOk(result.data, { status: 201 });
}
