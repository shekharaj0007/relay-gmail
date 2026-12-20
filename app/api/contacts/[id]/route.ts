import { deleteContact } from "@/lib/store";

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const contacts = await deleteContact(id);
  return Response.json(contacts);
}
