import { sleep } from "@/lib/ids";
import { friendlySmtpError, sendPersonalizedEmail } from "@/lib/mailer";
import { beginCampaign, finishCampaign } from "@/lib/send-lock";
import { getCampaign, getSettings, saveCampaign } from "@/lib/store";
import type { SendProgressEvent } from "@/lib/types";

function encode(event: SendProgressEvent) {
  return new TextEncoder().encode(`${JSON.stringify(event)}\n`);
}

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const campaign = await getCampaign(id);
  if (!campaign) return Response.json({ message: "Campaign not found." }, { status: 404 });

  const settings = await getSettings();
  if (!settings.gmailAddress || !settings.appPassword) {
    return Response.json({ message: "Connect Gmail in Settings before sending." }, { status: 400 });
  }

  const retryable = campaign.recipients.filter((item) => item.status === "failed" || item.status === "skipped");
  if (!retryable.length) {
    return Response.json({ message: "There are no failed emails to retry." }, { status: 400 });
  }

  let controller: AbortController;
  try {
    controller = beginCampaign(campaign.id);
  } catch (error) {
    return Response.json({ message: error instanceof Error ? error.message : "Send already running." }, { status: 409 });
  }

  campaign.status = "sending";
  campaign.completedAt = undefined;
  for (const recipient of campaign.recipients) {
    if (recipient.status === "failed" || recipient.status === "skipped") {
      recipient.status = "pending";
      recipient.error = undefined;
    }
  }
  await saveCampaign(campaign);

  const stream = new ReadableStream({
    async start(streamController) {
      const push = (event: SendProgressEvent) => streamController.enqueue(encode(event));
      push({ type: "started", campaign });

      try {
        const pending = campaign.recipients.filter((item) => item.status === "pending");
        for (let index = 0; index < pending.length; index += 1) {
          if (controller.signal.aborted) {
            campaign.recipients = campaign.recipients.map((recipient) =>
              recipient.status === "pending" || recipient.status === "sending"
                ? { ...recipient, status: "skipped" }
                : recipient,
            );
            campaign.status = "cancelled";
            break;
          }

          const recipient = pending[index];
          recipient.status = "sending";
          await saveCampaign(campaign);

          try {
            await sendPersonalizedEmail({
              settings,
              recipient,
              subject: campaign.subject,
              body: campaign.body,
              attachments: campaign.attachments,
            });
            recipient.status = "sent";
            recipient.sentAt = new Date().toISOString();
          } catch (error) {
            recipient.status = "failed";
            recipient.error = friendlySmtpError(error);
          }

          await saveCampaign(campaign);
          push({
            type: "recipient",
            campaignId: campaign.id,
            recipient,
            sentCount: campaign.recipients.filter((item) => item.status === "sent").length,
            failedCount: campaign.recipients.filter((item) => item.status === "failed").length,
          });

          if (index < pending.length - 1 && !controller.signal.aborted) {
            await sleep(settings.delayMs);
          }
        }

        if (campaign.status !== "cancelled") campaign.status = "completed";
        campaign.completedAt = new Date().toISOString();
        await saveCampaign(campaign);
        push({ type: "done", campaign });
      } catch (error) {
        push({ type: "error", message: friendlySmtpError(error) });
      } finally {
        finishCampaign(campaign.id);
        streamController.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
