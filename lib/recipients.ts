import { displayNameOf } from "@/lib/personalize";
import type { Recipient } from "@/lib/types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;

export function isValidEmail(email: string) {
  return EMAIL_RE.test(email.trim());
}

function splitCsvLine(line: string) {
  const cells: string[] = [];
  let current = "";
  let quoted = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if ((char === "," || char === "\t" || char === ";") && !quoted) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

function looksLikeHeader(cells: string[]) {
  const joined = cells.join(" ").toLowerCase();
  return joined.includes("email") || joined.includes("e-mail");
}

function recipientFromParts(email: string, name = "", company = ""): Recipient | null {
  const cleaned = email.replace(/^mailto:/i, "").trim().toLowerCase();
  if (!isValidEmail(cleaned)) return null;
  return {
    email: cleaned,
    name: name.trim() || displayNameOf("", cleaned),
    company: company.trim(),
  };
}

export function parseRecipientText(input: string): {
  recipients: Recipient[];
  invalid: string[];
} {
  const recipients: Recipient[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();

  const lines = input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  let header: string[] | null = null;

  for (const line of lines) {
    const angle = line.match(/^(.*)<([^>]+)>\s*$/);
    if (angle) {
      const parsed = recipientFromParts(angle[2], angle[1].replace(/["']/g, ""));
      if (!parsed) {
        invalid.push(line);
        continue;
      }
      if (!seen.has(parsed.email)) {
        seen.add(parsed.email);
        recipients.push(parsed);
      }
      continue;
    }

    const cells = splitCsvLine(line);
    if (!header && looksLikeHeader(cells) && !cells.some((cell) => isValidEmail(cell))) {
      header = cells.map((cell) => cell.toLowerCase());
      continue;
    }

    if (header) {
      const emailIndex = header.findIndex((cell) => cell.includes("email") || cell.includes("e-mail"));
      const nameIndex = header.findIndex((cell) => cell === "name" || cell.includes("full name") || cell === "hr");
      const companyIndex = header.findIndex((cell) => cell.includes("company") || cell.includes("org"));
      const parsed = recipientFromParts(
        cells[emailIndex] || "",
        nameIndex >= 0 ? cells[nameIndex] : "",
        companyIndex >= 0 ? cells[companyIndex] : "",
      );
      if (!parsed) {
        invalid.push(line);
        continue;
      }
      if (!seen.has(parsed.email)) {
        seen.add(parsed.email);
        recipients.push(parsed);
      }
      continue;
    }

    const emailCell = cells.find((cell) => isValidEmail(cell.replace(/^mailto:/i, "")));
    if (!emailCell) {
      invalid.push(line);
      continue;
    }
    const extras = cells.filter((cell) => cell !== emailCell);
    const parsed = recipientFromParts(emailCell, extras[0] || "", extras[1] || "");
    if (!parsed) {
      invalid.push(line);
      continue;
    }
    if (!seen.has(parsed.email)) {
      seen.add(parsed.email);
      recipients.push(parsed);
    }
  }

  return { recipients, invalid };
}

export function mergeRecipients(existing: Recipient[], incoming: Recipient[]) {
  const map = new Map(existing.map((item) => [item.email, item]));
  for (const item of incoming) {
    const current = map.get(item.email);
    map.set(item.email, {
      email: item.email,
      name: item.name || current?.name || displayNameOf("", item.email),
      company: item.company || current?.company || "",
    });
  }
  return Array.from(map.values());
}
