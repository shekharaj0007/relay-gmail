import { createId } from "@/lib/ids";
import { isValidEmail, parseRecipientText } from "@/lib/recipients";
import { listContacts, upsertContacts } from "@/lib/store";
import type { Contact } from "@/lib/types";

export async function GET() {
  return Response.json(await listContacts());
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    name?: string;
    email?: string;
    company?: string;
    notes?: string;
    bulkText?: string;
  };

  const incoming: Contact[] = [];

  if (body.bulkText) {
    const parsed = parseRecipientText(body.bulkText);
    for (const recipient of parsed.recipients) {
      incoming.push({
        id: createId("ctc"),
        ...recipient,
        notes: "",
        createdAt: new Date().toISOString(),
      });
    }
  } else {
    const email = body.email?.trim().toLowerCase() || "";
    if (!isValidEmail(email)) {
      return Response.json({ message: "Enter a valid email address." }, { status: 400 });
    }
    incoming.push({
      id: createId("ctc"),
      email,
      name: body.name?.trim() || "",
      company: body.company?.trim() || "",
      notes: body.notes?.trim() || "",
      createdAt: new Date().toISOString(),
    });
  }

  const contacts = await upsertContacts(incoming);
  return Response.json(contacts);
}
