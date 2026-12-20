import { cancelCampaign, getActiveCampaignId } from "@/lib/send-lock";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (getActiveCampaignId() !== id) {
    return Response.json({ message: "That campaign is not currently sending." }, { status: 400 });
  }
  cancelCampaign(id);
  return Response.json({ ok: true });
}
