import { sleep } from "@/lib/ids";
import { friendlySmtpError, openMailer, runWithConcurrency, SEND_CONCURRENCY } from "@/lib/mailer";
import { saveCampaign } from "@/lib/store";
import type { Campaign, CampaignRecipient, SendProgressEvent, Settings } from "@/lib/types";

function counts(campaign: Campaign) {
  return {
    sentCount: campaign.recipients.filter((item) => item.status === "sent").length,
    failedCount: campaign.recipients.filter((item) => item.status === "failed").length,
  };
}

export async function deliverCampaign(options: {
  campaign: Campaign;
  settings: Settings;
  signal: AbortSignal;
  onEvent: (event: SendProgressEvent) => void;
}) {
  const { campaign, settings, signal, onEvent } = options;
  const pending = campaign.recipients.filter((item) => item.status === "pending");
  const mailer = openMailer(settings);
  const files = await mailer.loadFiles(campaign.attachments);
  const delayMs = Math.max(0, settings.delayMs);
  const concurrency = delayMs > 0 ? 1 : SEND_CONCURRENCY;

  try {
    await runWithConcurrency(
      pending,
      concurrency,
      async (recipient: CampaignRecipient) => {
        if (signal.aborted) return;

        recipient.status = "sending";
        onEvent({
          type: "recipient",
          campaignId: campaign.id,
          recipient,
          ...counts(campaign),
        });

        try {
          await mailer.send(recipient, campaign.subject, campaign.body, files);
          recipient.status = "sent";
          recipient.sentAt = new Date().toISOString();
          recipient.error = undefined;
        } catch (error) {
          recipient.status = "failed";
          recipient.error = friendlySmtpError(error);
        }

        await saveCampaign(campaign);
        onEvent({
          type: "recipient",
          campaignId: campaign.id,
          recipient,
          ...counts(campaign),
        });

        if (delayMs > 0 && !signal.aborted) {
          await sleep(delayMs);
        }
      },
      signal,
    );

    if (signal.aborted) {
      campaign.recipients = campaign.recipients.map((recipient) =>
        recipient.status === "pending" || recipient.status === "sending"
          ? { ...recipient, status: "skipped" }
          : recipient,
      );
      campaign.status = "cancelled";
    } else {
      campaign.status = "completed";
    }
    campaign.completedAt = new Date().toISOString();
    await saveCampaign(campaign);
  } finally {
    mailer.close();
  }
}
