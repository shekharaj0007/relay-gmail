export type Recipient = {
  email: string;
  name: string;
  company: string;
};

export type Contact = Recipient & {
  id: string;
  notes: string;
  createdAt: string;
};

export type Template = {
  id: string;
  name: string;
  subject: string;
  body: string;
  createdAt: string;
  updatedAt: string;
};

export type AttachmentMeta = {
  id: string;
  filename: string;
  size: number;
  mimeType: string;
};

export type RecipientStatus = "pending" | "sending" | "sent" | "failed" | "skipped";

export type CampaignRecipient = Recipient & {
  status: RecipientStatus;
  error?: string;
  sentAt?: string;
};

export type CampaignStatus = "queued" | "sending" | "completed" | "cancelled";

export type Campaign = {
  id: string;
  name: string;
  subject: string;
  body: string;
  createdAt: string;
  completedAt?: string;
  status: CampaignStatus;
  delayMs: number;
  attachments: AttachmentMeta[];
  recipients: CampaignRecipient[];
};

export type Settings = {
  gmailAddress: string;
  appPassword: string;
  fromName: string;
  signature: string;
  delayMs: number;
  copyToSelf: boolean;
};

export type PublicSettings = Omit<Settings, "appPassword"> & {
  passwordSet: boolean;
  connected: boolean;
};

export type StoreData = {
  settings: Settings;
  contacts: Contact[];
  templates: Template[];
  campaigns: Campaign[];
};

export type SendProgressEvent =
  | { type: "started"; campaign: Campaign }
  | { type: "recipient"; campaignId: string; recipient: CampaignRecipient; sentCount: number; failedCount: number }
  | { type: "done"; campaign: Campaign }
  | { type: "error"; message: string };
