import nodemailer from "nodemailer";
import { personalize, toHtmlEmail } from "@/lib/personalize";
import { readUpload } from "@/lib/store";
import type { AttachmentMeta, Recipient, Settings } from "@/lib/types";

const SEND_CONCURRENCY = 5;

type PreparedFile = {
  filename: string;
  content: Buffer;
  contentType: string;
};

function createTransport(settings: Settings) {
  return nodemailer.createTransport({
    pool: true,
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    maxConnections: SEND_CONCURRENCY,
    maxMessages: 500,
    auth: {
      user: settings.gmailAddress,
      pass: settings.appPassword,
    },
  });
}

function signedBody(settings: Settings, recipient: Recipient, body: string) {
  const message = personalize(body, recipient);
  return settings.signature.trim() ? `${message}\n\n${settings.signature.trim()}` : message;
}

async function loadFiles(attachments: AttachmentMeta[]): Promise<PreparedFile[]> {
  return Promise.all(
    attachments.map(async (attachment) => ({
      filename: attachment.filename,
      content: await readUpload(attachment.id),
      contentType: attachment.mimeType,
    })),
  );
}

export async function verifyGmail(settings: Settings) {
  const transporter = createTransport(settings);
  try {
    await transporter.verify();
  } finally {
    transporter.close();
  }
}

export async function sendPersonalizedEmail(options: {
  settings: Settings;
  recipient: Recipient;
  subject: string;
  body: string;
  attachments: AttachmentMeta[];
}) {
  const mailer = openMailer(options.settings);
  try {
    const files = await loadFiles(options.attachments);
    await mailer.send(options.recipient, options.subject, options.body, files);
  } finally {
    mailer.close();
  }
}

export function openMailer(settings: Settings) {
  const transporter = createTransport(settings);

  return {
    loadFiles,
    async send(recipient: Recipient, subject: string, body: string, files: PreparedFile[]) {
      const text = signedBody(settings, recipient, body);
      await transporter.sendMail({
        from: settings.fromName
          ? `"${settings.fromName.replaceAll('"', "")}" <${settings.gmailAddress}>`
          : settings.gmailAddress,
        to: recipient.name ? `"${recipient.name.replaceAll('"', "")}" <${recipient.email}>` : recipient.email,
        subject: personalize(subject, recipient),
        text,
        html: toHtmlEmail(text),
        attachments: files,
        bcc: settings.copyToSelf ? settings.gmailAddress : undefined,
      });
    },
    close() {
      transporter.close();
    },
  };
}

export async function runWithConcurrency<T>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<void>,
  signal?: AbortSignal,
) {
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      if (signal?.aborted) return;
      const index = cursor;
      cursor += 1;
      await worker(items[index], index);
    }
  });
  await Promise.all(workers);
}

export function friendlySmtpError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  if (/invalid login|username and password not accepted|535/i.test(message)) {
    return "Gmail rejected the login. Use a 16-character App Password, not your normal Gmail password.";
  }
  if (/application-specific password required/i.test(message)) {
    return "Gmail needs an App Password. Turn on 2-Step Verification, then create an App Password.";
  }
  if (/daily user sending quota|rate limit|421|450|452/i.test(message)) {
    return "Gmail paused sending because of a rate or daily limit. Wait and retry the failed addresses.";
  }
  return message;
}

export { SEND_CONCURRENCY };
