"use client";

import { useEffect, useState } from "react";
import { Button, Card, Field, PageHeader, inputClass } from "@/components/ui";
import { api } from "@/lib/client";
import type { Contact } from "@/lib/types";

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const visible = contacts.filter((contact) =>
    `${contact.name} ${contact.email} ${contact.company}`.toLowerCase().includes(query.toLowerCase()),
  );

  useEffect(() => {
    api<Contact[]>("/api/contacts")
      .then(setContacts)
      .catch((err: Error) => setError(err.message));
  }, []);

  async function addOne(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      setContacts(await api<Contact[]>("/api/contacts", { method: "POST", body: JSON.stringify({ name, email, company }) }));
      setName("");
      setEmail("");
      setCompany("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save contact.");
    }
  }

  async function addBulk() {
    setError("");
    try {
      setContacts(await api<Contact[]>("/api/contacts", { method: "POST", body: JSON.stringify({ bulkText }) }));
      setBulkText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not import contacts.");
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Address book"
        title="Keep every HR contact in one list"
        description="Save people once, then add the whole list to a campaign instead of typing Gmail addresses again."
      />
      {error ? <p className="mb-4 text-sm text-[var(--danger)]">{error}</p> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-serif text-2xl">Add one person</h2>
          <form className="mt-4 space-y-3" onSubmit={addOne}>
            <Field label="Name">
              <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} />
            </Field>
            <Field label="Gmail address">
              <input className={inputClass} value={email} onChange={(event) => setEmail(event.target.value)} />
            </Field>
            <Field label="Company">
              <input className={inputClass} value={company} onChange={(event) => setCompany(event.target.value)} />
            </Field>
            <Button type="submit">Save contact</Button>
          </form>
        </Card>

        <Card>
          <h2 className="font-serif text-2xl">Paste many at once</h2>
          <textarea
            className={`${inputClass} mt-4 min-h-40`}
            value={bulkText}
            onChange={(event) => setBulkText(event.target.value)}
            placeholder={"John, john@gmail.com, Acme\nDiva <diva@gmail.com>"}
          />
          <div className="mt-3">
            <Button onClick={addBulk}>Import list</Button>
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-serif text-2xl">
            {contacts.length} saved contact{contacts.length === 1 ? "" : "s"}
          </h2>
          <input
            className={`${inputClass} sm:max-w-xs`}
            placeholder="Search contacts"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          {visible.map((contact) => (
            <div key={contact.id} className="flex items-center justify-between rounded-2xl bg-white px-4 py-3">
              <div>
                <p className="font-medium">{contact.name || contact.email}</p>
                <p className="text-sm text-[var(--muted)]">
                  {contact.email}
                  {contact.company ? ` · ${contact.company}` : ""}
                </p>
              </div>
              <Button
                variant="ghost"
                onClick={async () => {
                  setContacts(await api<Contact[]>(`/api/contacts/${contact.id}`, { method: "DELETE" }));
                }}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
