"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Button, Card, Field, inputClass } from "@/components/ui";
import { api } from "@/lib/client";

function nextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/login")) {
    return "/";
  }
  return value;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [configured, setConfigured] = useState(true);
  const destination = nextPath(searchParams.get("next"));

  useEffect(() => {
    api<{ required: boolean; configured: boolean; authenticated: boolean }>("/api/auth/status")
      .then((status) => {
        setConfigured(status.configured || !status.required);
        if (!status.required || status.authenticated) {
          router.replace(destination);
        }
      })
      .catch(() => undefined);
  }, [destination, router]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await api("/api/auth/login", { method: "POST", body: JSON.stringify({ password }) });
      router.replace(destination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center">
      <Card className="w-full">
        <p className="text-xs tracking-[0.2em] text-[var(--copper)] uppercase">Owner access</p>
        <h1 className="mt-2 font-serif text-4xl">Sign in to Relay</h1>
        <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
          Recipients never need an account. This lock only keeps strangers from sending mail through your Gmail.
        </p>
        {!configured ? (
          <p className="mt-4 text-sm text-[var(--danger)]">
            Set RELAY_ACCESS_PASSWORD in the host environment, then reload this page.
          </p>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={onSubmit}>
            <Field label="Access password">
              <input
                className={inputClass}
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </Field>
            <Button type="submit">Open Relay</Button>
            {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
          </form>
        )}
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<p>Loading sign-in...</p>}>
      <LoginForm />
    </Suspense>
  );
}
