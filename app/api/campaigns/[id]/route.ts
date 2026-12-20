import { getCampaign } from "@/lib/store";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const campaign = await getCampaign(id);
  if (!campaign) return Response.json({ message: "Campaign not found." }, { status: 404 });
  return Response.json(campaign);
}
