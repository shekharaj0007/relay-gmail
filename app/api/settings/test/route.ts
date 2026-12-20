import { friendlySmtpError, sendPersonalizedEmail, verifyGmail } from "@/lib/mailer";
import { getSettings } from "@/lib/store";

export async function POST() {
  const settings = await getSettings();
  if (!settings.gmailAddress || !settings.appPassword) {
    return Response.json({ ok: false, message: "Save your Gmail address and App Password first." }, { status: 400 });
  }

  try {
    await verifyGmail(settings);
    await sendPersonalizedEmail({
      settings,
      recipient: {
        email: settings.gmailAddress,
        name: settings.fromName || "there",
        company: "Relay",
      },
      subject: "Relay is connected",
      body: "This is a test email from Relay. Your Gmail account is ready to send personalized messages to many people in one request.",
      attachments: [],
    });
    return Response.json({ ok: true, message: `Test email sent to ${settings.gmailAddress}.` });
  } catch (error) {
    return Response.json({ ok: false, message: friendlySmtpError(error) }, { status: 400 });
  }
}
