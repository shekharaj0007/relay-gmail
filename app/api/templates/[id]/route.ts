import { deleteTemplate, listTemplates, saveTemplate } from "@/lib/store";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const existing = (await listTemplates()).find((item) => item.id === id);
  if (!existing) return Response.json({ message: "Template not found." }, { status: 404 });

  const body = (await request.json()) as { name?: string; subject?: string; body?: string };
  const templates = await saveTemplate({
    ...existing,
    name: body.name?.trim() || existing.name,
    subject: body.subject?.trim() || existing.subject,
    body: body.body ?? existing.body,
    updatedAt: new Date().toISOString(),
  });
  return Response.json(templates);
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return Response.json(await deleteTemplate(id));
}
