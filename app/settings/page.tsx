"use client";

import { useEffect, useState } from "react";
import { Button, Card, Field, PageHeader, inputClass } from "@/components/ui";
import { api } from "@/lib/client";
import type { PublicSettings } from "@/lib/types";

export default function SettingsPage() {
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [gmailAddress, setGmailAddress] = useState("");
  const [appPassword, setAppPassword] = useState("");
  const [fromName, setFromName] = useState("");
  const [signature, setSignature] = useState("");
  const [delayMs, setDelayMs] = useState(0);
  const [copyToSelf, setCopyToSelf] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<PublicSettings>("/api/settings")
      .then((data) => {
        setSettings(data);
        setGmailAddress(data.gmailAddress);
        setFromName(data.fromName);
        setSignature(data.signature);
        setDelayMs(data.delayMs);
        setCopyToSelf(Boolean(data.copyToSelf));
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const saved = await api<PublicSettings>("/api/settings", {
        method: "PUT",
        body: JSON.stringify({ gmailAddress, appPassword, fromName, signature, delayMs, copyToSelf }),
      });
      setSettings(saved);
      setAppPassword("");
      setMessage("Settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setBusy(false);
    }
  }

  async function testConnection() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await api<{ message: string }>("/api/settings/test", { method: "POST" });
      setMessage(result.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connection test failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="One-time setup"
        title="Connect Gmail without sharing your real password"
        description="Relay stores an App Password on the host or this computer. After that, every campaign can send without opening Gmail or logging in again."
      />

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <form className="space-y-4" onSubmit={save}>
            <Field label="Your Gmail address">
              <input className={inputClass} value={gmailAddress} onChange={(event) => setGmailAddress(event.target.value)} />
            </Field>
            <Field label={settings?.passwordSet ? "App Password · leave blank to keep the saved one" : "16-character App Password"}>
              <input
                className={inputClass}
                type="password"
                value={appPassword}
                onChange={(event) => setAppPassword(event.target.value)}
                placeholder="xxxx xxxx xxxx xxxx"
              />
            </Field>
            <Field label="From name">
              <input className={inputClass} value={fromName} onChange={(event) => setFromName(event.target.value)} />
            </Field>
            <Field label="Signature added to every email">
              <textarea className={`${inputClass} min-h-28`} value={signature} onChange={(event) => setSignature(event.target.value)} />
            </Field>
            <label className="flex items-center gap-3 text-sm">
              <input type="checkbox" checked={copyToSelf} onChange={(event) => setCopyToSelf(event.target.checked)} />
              Send a BCC copy of every email to myself
            </label>
            <Field label="Extra pause between emails, in milliseconds. Use 0 for the fastest send.">
              <input
                className={inputClass}
                type="number"
                min={0}
                max={10000}
                value={delayMs}
                onChange={(event) => setDelayMs(Number(event.target.value))}
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy}>
                Save settings
              </Button>
              <Button variant="secondary" onClick={testConnection} disabled={busy}>
                Send test email to myself
              </Button>
            </div>
            {message ? <p className="text-sm text-[var(--forest)]">{message}</p> : null}
            {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
          </form>
        </Card>

        <Card>
          <h2 className="font-serif text-2xl">How to create an App Password</h2>
          <ol className="mt-4 space-y-3 text-sm leading-7 text-[var(--muted)]">
            <li>1. Open your Google Account and turn on 2-Step Verification.</li>
            <li>2. Search for App Passwords in the Google Account security page.</li>
            <li>3. Create a password named Relay. Google will show 16 characters.</li>
            <li>4. Paste those 16 characters here. Do not paste your normal Gmail password.</li>
            <li>5. Click Save, then Send test email to myself.</li>
          </ol>
          <p className="mt-5 text-sm leading-7 text-[var(--muted)]">
            A regular Gmail account can usually send about 500 messages a day. Leave the pause at 0 for the fastest send. Raise it only if Gmail starts limiting the campaign.
          </p>
        </Card>
      </div>
    </div>
  );
}
