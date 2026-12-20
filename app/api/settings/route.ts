import { getSettings, saveSettings, toPublicSettings } from "@/lib/store";

export async function GET() {
  const settings = await getSettings();
  return Response.json(toPublicSettings(settings));
}

export async function PUT(request: Request) {
  const body = (await request.json()) as {
    gmailAddress?: string;
    appPassword?: string;
    fromName?: string;
    signature?: string;
    delayMs?: number;
    copyToSelf?: boolean;
  };

  await saveSettings({
    gmailAddress: body.gmailAddress?.trim().toLowerCase(),
    appPassword: body.appPassword,
    fromName: body.fromName?.trim(),
    signature: body.signature ?? undefined,
    delayMs: body.delayMs,
    copyToSelf: body.copyToSelf,
  });

  return Response.json(toPublicSettings(await getSettings()));
}
