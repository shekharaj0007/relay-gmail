import { createId } from "@/lib/ids";
import { saveUpload } from "@/lib/store";
import type { AttachmentMeta } from "@/lib/types";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export async function POST(request: Request) {
  const form = await request.formData();
  const files = form.getAll("files").filter((item): item is File => item instanceof File);

  if (!files.length) {
    return Response.json({ message: "Choose at least one file." }, { status: 400 });
  }
  if (files.length > 5) {
    return Response.json({ message: "You can attach up to 5 files." }, { status: 400 });
  }

  const saved: AttachmentMeta[] = [];
  for (const file of files) {
    if (file.size > MAX_FILE_SIZE) {
      return Response.json({ message: `${file.name} is larger than 10 MB.` }, { status: 400 });
    }
    const meta: AttachmentMeta = {
      id: createId("file"),
      filename: file.name,
      size: file.size,
      mimeType: file.type || "application/octet-stream",
    };
    await saveUpload(meta, Buffer.from(await file.arrayBuffer()));
    saved.push(meta);
  }

  return Response.json(saved);
}
