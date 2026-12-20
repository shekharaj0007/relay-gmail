import { accessPasswordConfigured, createSessionToken, sessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  if (!accessPasswordConfigured()) {
    return Response.json(
      { message: "Set RELAY_ACCESS_PASSWORD on the host before signing in." },
      { status: 400 },
    );
  }

  const body = (await request.json()) as { password?: string };
  if (!body.password || body.password !== process.env.RELAY_ACCESS_PASSWORD) {
    return Response.json({ message: "That access password is not correct." }, { status: 401 });
  }

  const token = await createSessionToken();
  return new Response(JSON.stringify({ ok: true }), {
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": sessionCookie(token),
    },
  });
}
