import { getActiveCampaignId } from "@/lib/send-lock";
import { getSettings, getStore, toPublicSettings } from "@/lib/store";

export async function GET() {
  const store = await getStore();
  const settings = await getSettings();
  const sent = store.campaigns.reduce(
    (sum, campaign) => sum + campaign.recipients.filter((item) => item.status === "sent").length,
    0,
  );
  const failed = store.campaigns.reduce(
    (sum, campaign) => sum + campaign.recipients.filter((item) => item.status === "failed").length,
    0,
  );
  const attempted = sent + failed;

  return Response.json({
    settings: toPublicSettings(settings),
    contacts: store.contacts.length,
    templates: store.templates.length,
    campaigns: store.campaigns.length,
    sent,
    failed,
    successRate: attempted ? Math.round((sent / attempted) * 100) : 0,
    activeCampaignId: getActiveCampaignId(),
    hosted: process.env.NODE_ENV === "production",
    recent: store.campaigns
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5),
  });
}
