import { getCampaign } from "@/lib/store";

function csvEscape(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const campaign = await getCampaign(id);
  if (!campaign) return Response.json({ message: "Campaign not found." }, { status: 404 });

  const rows = [
    ["name", "email", "company", "status", "sentAt", "error"],
    ...campaign.recipients.map((recipient) => [
      recipient.name,
      recipient.email,
      recipient.company,
      recipient.status,
      recipient.sentAt || "",
      recipient.error || "",
    ]),
  ];

  const csv = rows.map((row) => row.map((cell) => csvEscape(cell)).join(",")).join("\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${campaign.id}.csv"`,
    },
  });
}
