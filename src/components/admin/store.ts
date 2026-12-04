"use client";

import type { Content } from "@/lib/content";

export type Stored = { data: Partial<Content> | null; updated_at?: string; updated_by?: string; error?: string };
export type SaveResult = { error?: string; live: boolean; at: string };

/** Where the panel reads and writes content: the site's MySQL database, or a local file in the dev demo. */
export interface ContentStore {
  email: string;
  demo: boolean;
  load(): Promise<Stored>;
  save(content: Content): Promise<SaveResult>;
  upload(key: string, file: File): Promise<{ url?: string; error?: string }>;
}

async function errorOf(res: Response) {
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  return body.error ?? `HTTP ${res.status}`;
}

/** Production: everything goes through /api/admin/* with the login cookie. */
export function serverStore(email: string): ContentStore {
  return {
    email,
    demo: false,
    async load() {
      const res = await fetch("/api/admin/content", { cache: "no-store" });
      if (!res.ok) return { data: null, error: await errorOf(res) };
      return (await res.json()) as Stored;
    },
    async save(content) {
      const res = await fetch("/api/admin/content", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data: content }) });
      if (!res.ok) return { error: await errorOf(res), live: false, at: new Date().toISOString() };
      const body = (await res.json()) as { updated_at: string };
      return { live: true, at: body.updated_at };
    },
    async upload(_key, file) {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      if (!res.ok) return { error: await errorOf(res) };
      return (await res.json()) as { url: string };
    },
  };
}

/** Checks the demo password; returns "ok", "wrong" or "missing" (no ADMIN_DEMO_PASSWORD in .env.local). */
export async function checkDemoPassword(password: string): Promise<"ok" | "wrong" | "missing"> {
  const res = await fetch("/api/dev-content", { cache: "no-store", headers: { "x-demo-password": password } });
  return res.ok ? "ok" : res.status === 403 ? "missing" : "wrong";
}

/** Local demo for `npm run dev` without a database: content goes to .local-content.json, images to public/uploads. */
export function devStore(password: string): ContentStore {
  const auth = { "x-demo-password": password };
  return {
    email: "demo@local",
    demo: true,
    async load() {
      const res = await fetch("/api/dev-content", { cache: "no-store", headers: auth });
      if (!res.ok) return { data: null, error: `HTTP ${res.status}` };
      return (await res.json()) as Stored;
    },
    async save(content) {
      const res = await fetch("/api/dev-content", { method: "POST", headers: { "Content-Type": "application/json", ...auth }, body: JSON.stringify({ data: content }) });
      const body = (await res.json().catch(() => ({}))) as { updated_at?: string; error?: string };
      return { error: res.ok ? undefined : body.error ?? `HTTP ${res.status}`, live: res.ok, at: body.updated_at ?? new Date().toISOString() };
    },
    async upload(key, file) {
      const fd = new FormData();
      fd.set("key", key);
      fd.set("file", file);
      const res = await fetch("/api/dev-content", { method: "PUT", body: fd, headers: auth });
      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      return res.ok ? { url: body.url } : { error: body.error ?? `HTTP ${res.status}` };
    },
  };
}
