"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Mail, Users, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Card, PageHeader } from "@/components/ui";
import { api, formatWhen } from "@/lib/client";
import type { Campaign, PublicSettings } from "@/lib/types";

type Stats = {
  settings: PublicSettings;
  contacts: number;
  templates: number;
  campaigns: number;
  sent: number;
  failed: number;
  successRate: number;
  recent: Campaign[];
};

export default function HomePage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Stats>("/api/stats")
      .then(setStats)
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="One request"
        title="Write once. Reach every HR inbox."
        description="Paste every Gmail address, write a single message, and Relay sends a private copy to each person. After a one-time Gmail connection, you never log in again for each recipient."
        action={
          <Link href="/compose">
            <Button>
              Start a send <ArrowRight size={16} />
            </Button>
          </Link>
        }
      />

      {error ? <p className="mb-4 text-[var(--danger)]">{error}</p> : null}

      {!stats?.settings.connected ? (
        <Card className="mb-6 border-[var(--copper)]/30 bg-[#fff4ea]">
          <p className="font-medium">Connect Gmail once before your first send.</p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Relay uses a Google App Password. Do not paste your normal Gmail password.
          </p>
          <Link href="/settings" className="mt-4 inline-block">
            <Button>Open settings</Button>
          </Link>
        </Card>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Emails delivered", value: stats?.sent ?? "—", icon: CheckCircle2 },
          { label: "Failed sends", value: stats?.failed ?? "—", icon: XCircle },
          { label: "Saved contacts", value: stats?.contacts ?? "—", icon: Users },
          { label: "Success rate", value: stats ? `${stats.successRate}%` : "—", icon: Mail },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label}>
              <div className="flex items-center justify-between">
                <p className="text-sm text-[var(--muted)]">{item.label}</p>
                <Icon size={16} className="text-[var(--copper)]" />
              </div>
              <p className="mt-4 font-serif text-4xl">{item.value}</p>
            </Card>
          );
        })}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-2xl">Recent campaigns</h2>
            <Link href="/history" className="text-sm text-[var(--copper)]">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {stats?.recent.length ? (
              stats.recent.map((campaign) => (
                <Link
                  key={campaign.id}
                  href={`/history/${campaign.id}`}
                  className="flex items-center justify-between rounded-2xl border border-[var(--line)] bg-white px-4 py-3"
                >
                  <div>
                    <p className="font-medium">{campaign.name || campaign.subject}</p>
                    <p className="text-sm text-[var(--muted)]">
                      {campaign.recipients.length} recipients · {formatWhen(campaign.createdAt)}
                    </p>
                  </div>
                  <span className="text-sm capitalize text-[var(--muted)]">{campaign.status}</span>
                </Link>
              ))
            ) : (
              <p className="text-sm text-[var(--muted)]">No campaigns yet. Compose your first message to get started.</p>
            )}
          </div>
        </Card>

        <Card>
          <h2 className="font-serif text-2xl">How a send works</h2>
          <ol className="mt-4 space-y-4 text-sm text-[var(--muted)]">
            <li>1. Connect Gmail once with an App Password.</li>
            <li>2. Paste addresses such as john@gmail.com and diva@gmail.com together.</li>
            <li>3. Write one message. Use {"{{firstName}}"} or {"{{company}}"} if you want it personalized.</li>
            <li>4. Press send. Each person receives a separate private email.</li>
          </ol>
        </Card>
      </div>
    </div>
  );
}
