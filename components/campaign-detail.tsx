"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Card, PageHeader } from "@/components/ui";
import { api, formatWhen, readNdjsonStream } from "@/lib/client";
import type { Campaign } from "@/lib/types";

export function CampaignDetail() {
  const params = useParams<{ id: string }>();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [error, setError] = useState("");
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    api<Campaign>(`/api/campaigns/${params.id}`)
      .then(setCampaign)
      .catch((err: Error) => setError(err.message));
  }, [params.id]);

  async function retryFailed() {
    if (!campaign) return;
    setRetrying(true);
    setError("");
    try {
      const response = await fetch(`/api/campaigns/${campaign.id}/retry`, { method: "POST" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Retry failed.");
      }
      await readNdjsonStream(response, (event) => {
        if (event.type === "started" || event.type === "done") setCampaign(event.campaign);
        if (event.type === "recipient") {
          setCampaign((current) =>
            current
              ? {
                  ...current,
                  recipients: current.recipients.map((item) =>
                    item.email === event.recipient.email ? event.recipient : item,
                  ),
                }
              : current,
          );
        }
        if (event.type === "error") setError(event.message);
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Retry failed.");
    } finally {
      setRetrying(false);
    }
  }

  if (!campaign) {
    return <p>{error || "Loading campaign..."}</p>;
  }

  const failed = campaign.recipients.filter((item) => item.status === "failed" || item.status === "skipped").length;

  return (
    <div>
      <PageHeader
        eyebrow="Campaign"
        title={campaign.name || campaign.subject}
        description={`${campaign.recipients.length} private emails · ${formatWhen(campaign.createdAt)} · ${campaign.status}`}
        action={
          <div className="flex flex-wrap gap-2">
            <a href={`/api/campaigns/${campaign.id}/export`}>
              <Button variant="secondary">Export CSV</Button>
            </a>
            {failed ? (
              <Button onClick={retryFailed} disabled={retrying}>
                {retrying ? "Retrying..." : `Retry ${failed} unsent`}
              </Button>
            ) : null}
          </div>
        }
      />
      {error ? <p className="mb-4 text-sm text-[var(--danger)]">{error}</p> : null}
      <Card className="mb-4">
        <p className="whitespace-pre-wrap leading-7">{campaign.body}</p>
      </Card>
      <div className="space-y-2">
        {campaign.recipients.map((recipient) => (
          <Card key={recipient.email}>
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">{recipient.name || recipient.email}</p>
                <p className="text-sm text-[var(--muted)]">{recipient.email}</p>
              </div>
              <p className="text-sm capitalize text-[var(--muted)]">
                {recipient.status}
                {recipient.error ? ` · ${recipient.error}` : ""}
              </p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
