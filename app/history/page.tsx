"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card, PageHeader } from "@/components/ui";
import { api, formatWhen } from "@/lib/client";
import type { Campaign } from "@/lib/types";

export default function HistoryPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const visible = campaigns.filter((campaign) =>
    `${campaign.name || ""} ${campaign.subject}`.toLowerCase().includes(query.toLowerCase()),
  );

  useEffect(() => {
    api<Campaign[]>("/api/campaigns")
      .then(setCampaigns)
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="Delivery log"
        title="Every campaign, recipient by recipient"
        description="See who received the message, who failed, and retry only the addresses that still need a send."
      />
      {error ? <p className="mb-4 text-sm text-[var(--danger)]">{error}</p> : null}
      <input
        className="mb-4 w-full rounded-2xl border border-[var(--line)] bg-white px-4 py-3 outline-none"
        placeholder="Search campaigns"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="space-y-3">
        {visible.map((campaign) => {
          const sent = campaign.recipients.filter((item) => item.status === "sent").length;
          const failed = campaign.recipients.filter((item) => item.status === "failed").length;
          return (
            <Link key={campaign.id} href={`/history/${campaign.id}`}>
              <Card className="transition hover:-translate-y-0.5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-serif text-2xl">{campaign.name || campaign.subject}</h2>
                    <p className="text-sm text-[var(--muted)]">{campaign.subject}</p>
                    <p className="text-sm text-[var(--muted)]">{formatWhen(campaign.createdAt)}</p>
                  </div>
                  <p className="text-sm text-[var(--muted)]">
                    {sent} sent · {failed} failed · {campaign.status}
                  </p>
                </div>
              </Card>
            </Link>
          );
        })}
        {!visible.length ? <Card>No campaigns yet.</Card> : null}
      </div>
    </div>
  );
}
