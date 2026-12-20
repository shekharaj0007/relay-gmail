"use client";

import { useEffect, useState } from "react";
import { Button, Card, Field, PageHeader, inputClass } from "@/components/ui";
import { api } from "@/lib/client";
import type { Template } from "@/lib/types";

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api<Template[]>("/api/templates")
      .then(setTemplates)
      .catch((err: Error) => setError(err.message));
  }, []);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      setTemplates(await api<Template[]>("/api/templates", { method: "POST", body: JSON.stringify({ name, subject, body }) }));
      setName("");
      setSubject("");
      setBody("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save template.");
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Reusable copy"
        title="Save the message you send most"
        description="Keep HR introductions and follow-ups ready. Tokens such as {{firstName}} fill in automatically for each person."
      />
      {error ? <p className="mb-4 text-sm text-[var(--danger)]">{error}</p> : null}

      <Card>
        <form className="space-y-3" onSubmit={save}>
          <Field label="Template name">
            <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} />
          </Field>
          <Field label="Subject">
            <input className={inputClass} value={subject} onChange={(event) => setSubject(event.target.value)} />
          </Field>
          <Field label="Body">
            <textarea className={`${inputClass} min-h-40`} value={body} onChange={(event) => setBody(event.target.value)} />
          </Field>
          <Button type="submit">Save template</Button>
        </form>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {templates.map((template) => (
          <Card key={template.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl">{template.name}</h2>
                <p className="mt-2 text-sm text-[var(--muted)]">{template.subject}</p>
              </div>
              <Button
                variant="ghost"
                onClick={async () => {
                  setTemplates(await api<Template[]>(`/api/templates/${template.id}`, { method: "DELETE" }));
                }}
              >
                Delete
              </Button>
            </div>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-7">{template.body}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
