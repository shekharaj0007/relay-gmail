import type { Recipient } from "@/lib/types";

export function firstNameOf(name: string, email: string) {
  const trimmed = name.trim();
  if (trimmed) return trimmed.split(/\s+/)[0];
  const local = email.split("@")[0] || "";
  const token = local.split(/[._-]/)[0] || local;
  return token ? token.charAt(0).toUpperCase() + token.slice(1) : "there";
}

export function displayNameOf(name: string, email: string) {
  const trimmed = name.trim();
  if (trimmed) return trimmed;
  const local = email.split("@")[0] || "";
  return local
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function personalize(template: string, recipient: Recipient) {
  const name = displayNameOf(recipient.name, recipient.email);
  const firstName = firstNameOf(recipient.name, recipient.email);
  return template
    .replaceAll("{{name}}", name)
    .replaceAll("{{firstName}}", firstName)
    .replaceAll("{{email}}", recipient.email)
    .replaceAll("{{company}}", recipient.company.trim() || "your team");
}

export function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function toHtmlEmail(text: string) {
  const escaped = escapeHtml(text).replaceAll("\n", "<br />");
  return `<div style="font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:1.65;color:#1c1917;">${escaped}</div>`;
}
