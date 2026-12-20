"use client";

import { Paperclip, Send, Trash2, Upload } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button, Card, Field, PageHeader, inputClass } from "@/components/ui";
import { api, formatBytes, readNdjsonStream } from "@/lib/client";
import { personalize } from "@/lib/personalize";
import { mergeRecipients, parseRecipientText } from "@/lib/recipients";
import type { AttachmentMeta, Campaign, Contact, PublicSettings, Recipient, Template } from "@/lib/types";

export function ComposeStudio() {
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [paste, setPaste] = useState("john@gmail.com\ndiva@gmail.com");
  const [invalid, setInvalid] = useState<string[]>([]);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [campaignName, setCampaignName] = useState("HR outreach");
  const [subject, setSubject] = useState("Exploring opportunities at {{company}}");
  const [body, setBody] = useState(
    "Hi {{firstName}},\n\nI hope you are doing well.\n\nI am writing to explore current openings and would be grateful if you could review my resume.\n\nThank you for your time.\n\nBest regards,",
  );
  const [attachments, setAttachments] = useState<AttachmentMeta[]>([]);
  const [previewEmail, setPreviewEmail] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [campaign, setCampaign] = useState<Campaign | null>(null);

  useEffect(() => {
    Promise.all([
      api<PublicSettings>("/api/settings"),
      api<Contact[]>("/api/contacts"),
      api<Template[]>("/api/templates"),
    ])
      .then(([nextSettings, nextContacts, nextTemplates]) => {
        setSettings(nextSettings);
        setContacts(nextContacts);
        setTemplates(nextTemplates);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  const previewRecipient = useMemo(() => {
    return recipients.find((item) => item.email === previewEmail) || recipients[0] || null;
  }, [previewEmail, recipients]);

  function addFromPaste() {
    const parsed = parseRecipientText(paste);
    setInvalid(parsed.invalid);
    setRecipients((current) => mergeRecipients(current, parsed.recipients));
    setStatus(`${parsed.recipients.length} address${parsed.recipients.length === 1 ? "" : "es"} added.`);
  }

  function addContacts() {
    setRecipients((current) => mergeRecipients(current, contacts));
    setStatus(`${contacts.length} saved contacts added.`);
  }

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const form = new FormData();
    Array.from(files).forEach((file) => form.append("files", file));
    try {
      const saved = await api<AttachmentMeta[]>("/api/uploads", { method: "POST", body: form });
      setAttachments((current) => [...current, ...saved].slice(0, 5));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    }
  }

  async function sendCampaign() {
    setError("");
    if (!settings?.connected) {
      setError("Connect Gmail in Settings before sending.");
      return;
    }
    if (!recipients.length) {
      setError("Add at least one recipient.");
      return;
    }
    const confirmed = window.confirm(
      `Send a private copy to ${recipients.length} recipient${recipients.length === 1 ? "" : "s"}?`,
    );
    if (!confirmed) return;
    setSending(true);
    setCampaign(null);
    try {
      const response = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: campaignName, subject, body, recipients, attachments, saveContacts: true }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Could not start the send.");
      }
      await readNdjsonStream(response, (event) => {
        if (event.type === "started" || event.type === "done") setCampaign(event.campaign);
        if (event.type === "recipient") {
          setCampaign((current) => {
            if (!current) return current;
            return {
              ...current,
              recipients: current.recipients.map((item) =>
                item.email === event.recipient.email ? event.recipient : item,
              ),
            };
          });
        }
        if (event.type === "error") setError(event.message);
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Send failed.");
    } finally {
      setSending(false);
    }
  }

  async function cancelSend() {
    if (!campaign) return;
    await api(`/api/campaigns/${campaign.id}/cancel`, { method: "POST" });
  }

  const sentCount = campaign?.recipients.filter((item) => item.status === "sent").length || 0;
  const failedCount = campaign?.recipients.filter((item) => item.status === "failed").length || 0;

  return (
    <div>
      <PageHeader
        eyebrow="Compose"
        title="One message, many private emails"
        description="Paste every HR Gmail address at once. Relay sends a separate copy to each person, so nobody sees the rest of the list."
      />

      {error ? <p className="mb-4 rounded-2xl bg-[#fde8e6] px-4 py-3 text-sm text-[var(--danger)]">{error}</p> : null}
      {status ? <p className="mb-4 text-sm text-[var(--forest)]">{status}</p> : null}

      <div className="grid gap-4 xl:grid-cols-[0.92fr_1.08fr]">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-2xl">Recipients</h2>
            <span className="text-sm text-[var(--muted)]">{recipients.length} ready</span>
          </div>
          <Field label="Paste emails, one per line, or CSV with name, email, company">
            <textarea
              className={`${inputClass} min-h-40`}
              value={paste}
              onChange={(event) => setPaste(event.target.value)}
              placeholder={"john@gmail.com\nDiva <diva@gmail.com>\nAsha, asha@gmail.com, Acme"}
            />
          </Field>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={addFromPaste}>Add pasted addresses</Button>
            <Button variant="secondary" onClick={addContacts} disabled={!contacts.length}>
              Add saved contacts
            </Button>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--line)] bg-white px-4 py-2.5 text-sm">
              <Upload size={14} />
              Import CSV
              <input
                type="file"
                accept=".csv,text/csv,text/plain"
                className="hidden"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  setPaste(await file.text());
                }}
              />
            </label>
          </div>
          {invalid.length ? (
            <p className="mt-3 text-sm text-[var(--danger)]">Could not read: {invalid.slice(0, 4).join(", ")}</p>
          ) : null}

          <div className="mt-5 max-h-80 space-y-2 overflow-auto">
            {recipients.map((recipient) => (
              <div key={recipient.email} className="flex items-center justify-between rounded-2xl border border-[var(--line)] bg-white px-3 py-2">
                <button className="text-left" onClick={() => setPreviewEmail(recipient.email)}>
                  <p className="text-sm font-medium">{recipient.name || recipient.email}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {recipient.email}
                    {recipient.company ? ` · ${recipient.company}` : ""}
                  </p>
                </button>
                <button
                  onClick={() => setRecipients((current) => current.filter((item) => item.email !== recipient.email))}
                  aria-label={`Remove ${recipient.email}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-2xl">Message</h2>
              <select
                className="rounded-full border border-[var(--line)] bg-white px-3 py-2 text-sm"
                defaultValue=""
                onChange={(event) => {
                  const template = templates.find((item) => item.id === event.target.value);
                  if (!template) return;
                  setSubject(template.subject);
                  setBody(template.body);
                }}
              >
                <option value="">Load a template</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-4">
              <Field label="Campaign name">
                <input className={inputClass} value={campaignName} onChange={(event) => setCampaignName(event.target.value)} />
              </Field>
              <Field label="Subject">
                <input className={inputClass} value={subject} onChange={(event) => setSubject(event.target.value)} />
              </Field>
              <Field label="Body · tokens: {{firstName}}, {{name}}, {{email}}, {{company}}">
                <textarea className={`${inputClass} min-h-64`} value={body} onChange={(event) => setBody(event.target.value)} />
              </Field>
              <div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--line)] bg-white px-4 py-2.5 text-sm">
                  <Paperclip size={14} />
                  Attach resume or files
                  <input type="file" multiple className="hidden" onChange={(event) => onFiles(event.target.files)} />
                </label>
                <div className="mt-3 flex flex-wrap gap-2">
                  {attachments.map((file) => (
                    <span key={file.id} className="rounded-full bg-[#efe6d8] px-3 py-1 text-xs">
                      {file.filename} · {formatBytes(file.size)}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="font-serif text-2xl">Preview</h2>
            {previewRecipient ? (
              <div className="mt-4 rounded-3xl bg-white p-4">
                <p className="text-sm text-[var(--muted)]">To {previewRecipient.email}</p>
                <p className="mt-2 font-medium">{personalize(subject, previewRecipient)}</p>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-7">{personalize(body, previewRecipient)}</p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-[var(--muted)]">Add recipients to preview a personalized copy.</p>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              <Button onClick={sendCampaign} disabled={sending}>
                <Send size={16} />
                {sending ? "Sending privately..." : `Send to ${recipients.length || 0} people`}
              </Button>
              {sending ? (
                <Button variant="danger" onClick={cancelSend}>
                  Cancel remaining
                </Button>
              ) : null}
            </div>
          </Card>
        </div>
      </div>

      {campaign ? (
        <Card className="mt-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-2xl">Live delivery</h2>
            <p className="text-sm text-[var(--muted)]">
              {sentCount} sent · {failedCount} failed · {campaign.recipients.length} total
            </p>
          </div>
          <div className="space-y-2">
            {campaign.recipients.map((recipient) => (
              <div key={recipient.email} className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 text-sm">
                <span>{recipient.email}</span>
                <span className="capitalize text-[var(--muted)]">
                  {recipient.status}
                  {recipient.error ? ` · ${recipient.error}` : ""}
                </span>
              </div>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
