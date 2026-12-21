import { deliverCampaign } from "@/lib/campaign-send";
import { createId } from "@/lib/ids";
import { friendlySmtpError } from "@/lib/mailer";
import { isValidEmail } from "@/lib/recipients";
import { beginCampaign, finishCampaign } from "@/lib/send-lock";
import { getSettings, listCampaigns, saveCampaign, upsertContacts } from "@/lib/store";
import type { AttachmentMeta, Campaign, Recipient, SendProgressEvent } from "@/lib/types";

export async function GET() {
  return Response.json(await listCampaigns());
}

function encode(event: SendProgressEvent) {
  return new TextEncoder().encode(`${JSON.stringify(event)}\n`);
}

export async function POST(request: Request) {
  const payload = (await request.json()) as {
    name?: string;
    subject?: string;
    body?: string;
    recipients?: Recipient[];
    attachments?: AttachmentMeta[];
    saveContacts?: boolean;
  };

  const subject = payload.subject?.trim() || "";
  const body = payload.body?.trim() || "";
  const recipients = (payload.recipients || []).filter((item) => isValidEmail(item.email));

  if (!subject || !body) {
    return Response.json({ message: "Subject and message are required." }, { status: 400 });
  }
  if (!recipients.length) {
    return Response.json({ message: "Add at least one valid recipient." }, { status: 400 });
  }
  if (recipients.length > 400) {
    return Response.json({ message: "Send at most 400 emails in one campaign." }, { status: 400 });
  }

  const settings = await getSettings();
  if (!settings.gmailAddress || !settings.appPassword) {
    return Response.json({ message: "Connect Gmail in Settings before sending." }, { status: 400 });
  }

  const campaign: Campaign = {
    id: createId("cmp"),
    name: payload.name?.trim() || subject,
    subject,
    body,
    createdAt: new Date().toISOString(),
    status: "sending",
    delayMs: settings.delayMs,
    attachments: payload.attachments || [],
    recipients: recipients.map((recipient) => ({
      email: recipient.email.toLowerCase(),
      name: recipient.name || "",
      company: recipient.company || "",
      status: "pending",
    })),
  };

  let controller: AbortController;
  try {
    controller = beginCampaign(campaign.id);
  } catch (error) {
    return Response.json({ message: error instanceof Error ? error.message : "Send already running." }, { status: 409 });
  }

  await saveCampaign(campaign);
  if (payload.saveContacts !== false) {
    await upsertContacts(
      campaign.recipients.map((recipient) => ({
        id: createId("ctc"),
        email: recipient.email,
        name: recipient.name,
        company: recipient.company,
        notes: "",
        createdAt: new Date().toISOString(),
      })),
    );
  }

  const stream = new ReadableStream({
    async start(streamController) {
      const push = (event: SendProgressEvent) => streamController.enqueue(encode(event));
      push({ type: "started", campaign });

      try {
        await deliverCampaign({
          campaign,
          settings,
          signal: controller.signal,
          onEvent: push,
        });
        push({ type: "done", campaign });
      } catch (error) {
        campaign.status = "completed";
        campaign.completedAt = new Date().toISOString();
        await saveCampaign(campaign);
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
