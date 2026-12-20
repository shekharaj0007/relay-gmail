import { createId } from "@/lib/ids";
import { listTemplates, saveTemplate } from "@/lib/store";

export async function GET() {
  return Response.json(await listTemplates());
}

export async function POST(request: Request) {
  const body = (await request.json()) as { name?: string; subject?: string; body?: string };
  if (!body.name?.trim() || !body.subject?.trim() || !body.body?.trim()) {
    return Response.json({ message: "Name, subject, and body are required." }, { status: 400 });
  }

  const now = new Date().toISOString();
  const templates = await saveTemplate({
    id: createId("tpl"),
    name: body.name.trim(),
    subject: body.subject.trim(),
    body: body.body,
    createdAt: now,
    updatedAt: now,
  });
  return Response.json(templates);
}
