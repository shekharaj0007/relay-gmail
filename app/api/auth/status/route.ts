import { accessPasswordConfigured, authRequired, requestIsAuthorized } from "@/lib/auth";

export async function GET(request: Request) {
  return Response.json({
    required: authRequired(),
    configured: accessPasswordConfigured(),
    authenticated: await requestIsAuthorized(request),
  });
}
