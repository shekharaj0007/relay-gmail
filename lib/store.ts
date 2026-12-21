import { promises as fs } from "fs";
import path from "path";
import { DEFAULT_TEMPLATES } from "@/lib/defaults";
import type {
  AttachmentMeta,
  Campaign,
  Contact,
  PublicSettings,
  Settings,
  StoreData,
  Template,
} from "@/lib/types";

const DATA_DIR =
  process.env.DATA_DIR ||
  (process.env.VERCEL ? path.join("/tmp", "relay-data") : path.join(process.cwd(), "data"));
const STORE_PATH = path.join(DATA_DIR, "store.json");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

function normalizeDelay(value: number | undefined) {
  const delay = Number(value);
  if (!Number.isFinite(delay) || delay === 1600) return 0;
  return Math.min(10000, Math.max(0, Math.round(delay)));
}

const DEFAULT_SETTINGS: Settings = {
  gmailAddress: process.env.GMAIL_ADDRESS || "",
  appPassword: process.env.GMAIL_APP_PASSWORD || "",
  fromName: process.env.FROM_NAME || "",
  signature: "",
  delayMs: 0,
  copyToSelf: false,
};

let writeQueue = Promise.resolve();

async function ensureDirs() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
}

function emptyStore(): StoreData {
  return {
    settings: { ...DEFAULT_SETTINGS },
    contacts: [],
    templates: DEFAULT_TEMPLATES,
    campaigns: [],
  };
}

async function readStore(): Promise<StoreData> {
  await ensureDirs();
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
      contacts: parsed.contacts || [],
      templates: parsed.templates?.length ? parsed.templates : DEFAULT_TEMPLATES,
      campaigns: parsed.campaigns || [],
    };
  } catch {
    const initial = emptyStore();
    await fs.writeFile(STORE_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
}

async function writeStore(data: StoreData) {
  await ensureDirs();
  const tempPath = `${STORE_PATH}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tempPath, STORE_PATH);
}

export async function getStore() {
  return readStore();
}

export async function updateStore(mutator: (store: StoreData) => StoreData | Promise<StoreData>) {
  const run = writeQueue.then(async () => {
    const current = await readStore();
    const next = await mutator(current);
    await writeStore(next);
    return next;
  });
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function toPublicSettings(settings: Settings): PublicSettings {
  return {
    gmailAddress: settings.gmailAddress,
    fromName: settings.fromName,
    signature: settings.signature,
    delayMs: normalizeDelay(settings.delayMs),
    copyToSelf: Boolean(settings.copyToSelf),
    passwordSet: Boolean(settings.appPassword),
    connected: Boolean(settings.gmailAddress && settings.appPassword),
  };
}

export async function getSettings() {
  const store = await readStore();
  return {
    ...store.settings,
    gmailAddress: store.settings.gmailAddress || process.env.GMAIL_ADDRESS || "",
    appPassword: store.settings.appPassword || process.env.GMAIL_APP_PASSWORD || "",
    fromName: store.settings.fromName || process.env.FROM_NAME || "",
    copyToSelf: Boolean(store.settings.copyToSelf),
    delayMs: normalizeDelay(store.settings.delayMs),
  };
}

export async function saveSettings(patch: Partial<Settings>) {
  const store = await updateStore((current) => ({
    ...current,
    settings: {
      ...current.settings,
      ...patch,
      appPassword:
        patch.appPassword === undefined || patch.appPassword === ""
          ? current.settings.appPassword
          : patch.appPassword.replaceAll(" ", ""),
      delayMs: normalizeDelay(patch.delayMs ?? current.settings.delayMs),
      copyToSelf: patch.copyToSelf ?? current.settings.copyToSelf ?? false,
    },
  }));
  return store.settings;
}

export async function listContacts() {
  return (await readStore()).contacts;
}

export async function upsertContacts(contacts: Contact[]) {
  const store = await updateStore((current) => {
    const map = new Map(current.contacts.map((item) => [item.email, item]));
    for (const contact of contacts) {
      const existing = map.get(contact.email);
      map.set(contact.email, {
        ...existing,
        ...contact,
        id: existing?.id || contact.id,
        createdAt: existing?.createdAt || contact.createdAt,
      });
    }
    return { ...current, contacts: Array.from(map.values()) };
  });
  return store.contacts;
}

export async function deleteContact(id: string) {
  const store = await updateStore((current) => ({
    ...current,
    contacts: current.contacts.filter((item) => item.id !== id),
  }));
  return store.contacts;
}

export async function listTemplates() {
  return (await readStore()).templates;
}

export async function saveTemplate(template: Template) {
  const store = await updateStore((current) => {
    const exists = current.templates.some((item) => item.id === template.id);
    return {
      ...current,
      templates: exists
        ? current.templates.map((item) => (item.id === template.id ? template : item))
        : [template, ...current.templates],
    };
  });
  return store.templates;
}

export async function deleteTemplate(id: string) {
  const store = await updateStore((current) => ({
    ...current,
    templates: current.templates.filter((item) => item.id !== id),
  }));
  return store.templates;
}

export async function listCampaigns() {
  const campaigns = (await readStore()).campaigns;
  return campaigns.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getCampaign(id: string) {
  return (await readStore()).campaigns.find((item) => item.id === id) || null;
}

export async function saveCampaign(campaign: Campaign) {
  const store = await updateStore((current) => {
    const exists = current.campaigns.some((item) => item.id === campaign.id);
    return {
      ...current,
      campaigns: exists
        ? current.campaigns.map((item) => (item.id === campaign.id ? campaign : item))
        : [campaign, ...current.campaigns],
    };
  });
  return store.campaigns.find((item) => item.id === campaign.id)!;
}

export function uploadDir() {
  return UPLOAD_DIR;
}

export async function saveUpload(file: AttachmentMeta, bytes: Buffer) {
  await ensureDirs();
  await fs.writeFile(path.join(UPLOAD_DIR, file.id), bytes);
}

export async function readUpload(id: string) {
  return fs.readFile(path.join(UPLOAD_DIR, id));
}
