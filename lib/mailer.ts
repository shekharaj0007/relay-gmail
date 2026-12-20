import nodemailer from "nodemailer";
import { personalize, toHtmlEmail } from "@/lib/personalize";
import { readUpload } from "@/lib/store";
import type { AttachmentMeta, Recipient, Settings } from "@/lib/types";

function createTransport(settings: Settings) {
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: settings.gmailAddress,
      pass: settings.appPassword,
    },
  });
}

export async function verifyGmail(settings: Settings) {
  const transporter = createTransport(settings);
  await transporter.verify();
}

export async function sendPersonalizedEmail(options: {
  settings: Settings;
  recipient: Recipient;
  subject: string;
  body: string;
  attachments: AttachmentMeta[];
}) {
  const { settings, recipient, subject, body, attachments } = options;
  const transporter = createTransport(settings);
  const signedBody = settings.signature.trim()
    ? `${personalize(body, recipient)}\n\n${settings.signature.trim()}`
    : personalize(body, recipient);
  const personalizedSubject = personalize(subject, recipient);

  const files = await Promise.all(
    attachments.map(async (attachment) => ({
      filename: attachment.filename,
      content: await readUpload(attachment.id),
      contentType: attachment.mimeType,
    })),
  );

  await transporter.sendMail({
    from: settings.fromName
      ? `"${settings.fromName.replaceAll('"', "")}" <${settings.gmailAddress}>`
      : settings.gmailAddress,
    to: recipient.name ? `"${recipient.name.replaceAll('"', "")}" <${recipient.email}>` : recipient.email,
    subject: personalizedSubject,
    text: signedBody,
    html: toHtmlEmail(signedBody),
    attachments: files,
    bcc: settings.copyToSelf ? settings.gmailAddress : undefined,
  });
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
