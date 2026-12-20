"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ContactRound,
  History,
  LayoutDashboard,
  MailPlus,
  Menu,
  NotebookPen,
  Send,
  Settings,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import type { PublicSettings } from "@/lib/types";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/compose", label: "Compose", icon: MailPlus },
  { href: "/contacts", label: "Contacts", icon: ContactRound },
  { href: "/templates", label: "Templates", icon: NotebookPen },
  { href: "/history", label: "History", icon: History },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [authRequired, setAuthRequired] = useState(false);

  useEffect(() => {
    if (pathname === "/login") return;
    api<PublicSettings>("/api/settings")
      .then(setSettings)
      .catch(() => setSettings(null));
    api<{ required: boolean }>("/api/auth/status")
      .then((status) => setAuthRequired(status.required))
      .catch(() => setAuthRequired(false));
  }, [pathname]);

  if (pathname === "/login") {
    return <div className="min-h-screen px-4 py-10">{children}</div>;
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[260px] bg-[var(--sidebar)] text-[#f6efe4] transition-transform lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-full flex-col px-5 py-6">
          <div className="mb-8 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[var(--copper)] text-white">
                <Send size={18} />
              </span>
              <span>
                <span className="block font-serif text-2xl leading-none">Relay</span>
                <span className="text-xs tracking-[0.18em] text-[#cbbba6] uppercase">Gmail studio</span>
              </span>
            </Link>
            <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
              <X size={18} />
            </button>
          </div>

          <nav className="space-y-1">
            {NAV.map((item) => {
              const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition ${
                    active ? "bg-[var(--sidebar-2)] text-white" : "text-[#d8cbb8] hover:bg-[var(--sidebar-2)]"
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto rounded-3xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs tracking-[0.16em] text-[#cbbba6] uppercase">Gmail</p>
            <p className="mt-2 text-sm">
              {settings?.connected ? settings.gmailAddress : "Not connected yet"}
            </p>
            <Link href="/settings" className="mt-3 inline-block text-sm text-[#f0b089]">
              {settings?.connected ? "Manage connection" : "Connect once"}
            </Link>
            {authRequired ? (
              <button
                className="mt-3 block text-sm text-[#cbbba6]"
                onClick={async () => {
                  await api("/api/auth/logout", { method: "POST" });
                  router.push("/login");
                }}
              >
                Sign out
              </button>
            ) : null}
          </div>
        </div>
      </aside>

      {open ? <button className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} /> : null}

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--line)] bg-[rgba(244,239,230,0.86)] px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <span className="font-serif text-xl">Relay</span>
          <span className="w-5" />
        </header>
        <main className="px-4 py-6 sm:px-8 lg:px-10 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
