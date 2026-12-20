import type { SendProgressEvent } from "@/lib/types";

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...init?.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (
    response.status === 401 &&
    typeof window !== "undefined" &&
    !url.startsWith("/api/auth/") &&
    window.location.pathname !== "/login"
  ) {
    window.location.replace(`/login?next=${encodeURIComponent(window.location.pathname)}`);
  }
  if (!response.ok) {
    throw new Error((data as { message?: string }).message || "Request failed.");
  }
  return data as T;
}

export async function readNdjsonStream(
  response: Response,
  onEvent: (event: SendProgressEvent) => void,
) {
  if (!response.body) throw new Error("The server did not return a send stream.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      if (line.trim()) onEvent(JSON.parse(line) as SendProgressEvent);
    }
  }

  if (buffer.trim()) onEvent(JSON.parse(buffer) as SendProgressEvent);
}

export function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatWhen(value?: string) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
