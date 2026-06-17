import { createProductInput } from "@valubakery/shared/contracts/products";
import { requireActiveUser } from "@/lib/auth/guards";
import { jsonOk, parseBody } from "@/lib/http";
import { createProduct, listProducts } from "@/lib/products/products";

/** GET /api/v1/products — lista del negocio (filtros: q, category, published). */
export async function GET(req: Request) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const params = new URL(req.url).searchParams;
  const publishedRaw = params.get("published");
  const products = await listProducts(auth.user.businessId, {
    q: params.get("q") ?? undefined,
    category: params.get("category") ?? undefined,
    published:
      publishedRaw === "true"
        ? true
        : publishedRaw === "false"
          ? false
          : undefined,
  });
  return jsonOk({ products });
}

/** POST /api/v1/products — alta de producto. */
export async function POST(req: Request) {
  const auth = await requireActiveUser(req);
  if (!auth.ok) return auth.response;

  const body = await parseBody(req, createProductInput);
  if (!body.ok) return body.response;

  const detail = await createProduct(auth.user.businessId, body.data);
  return jsonOk(detail, { status: 201 });
}
