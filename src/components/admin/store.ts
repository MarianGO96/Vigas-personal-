"use client";

import type { Session, SupabaseClient } from "@supabase/supabase-js";
import type { Content } from "@/lib/content";

export type Stored = { data: Partial<Content> | null; updated_at?: string; updated_by?: string; error?: string };
export type SaveResult = { error?: string; live: boolean; at: string };

/** Where the panel reads and writes content: Supabase in production, a local file in the dev demo. */
export interface ContentStore {
  email: string;
  demo: boolean;
  load(): Promise<Stored>;
  save(content: Content): Promise<SaveResult>;
  upload(key: string, file: File): Promise<{ url?: string; error?: string }>;
}

export function supabaseStore(supabase: SupabaseClient, session: Session): ContentStore {
  const email = session.user.email ?? "";
  return {
    email,
    demo: false,
    async load() {
      const { data, error } = await supabase.from("site_content").select("data, updated_at, updated_by").eq("id", "main").maybeSingle();
      return { data: (data?.data as Partial<Content>) ?? null, updated_at: data?.updated_at ?? undefined, updated_by: data?.updated_by ?? undefined, error: error?.message };
    },
    async save(content) {
      const at = new Date().toISOString();
      const { error } = await supabase.from("site_content").upsert({ id: "main", data: content, updated_at: at, updated_by: email || null });
      if (error) return { error: error.message, live: false, at };
      let live = false;
      try {
        const { data } = await supabase.auth.getSession();
        const res = await fetch("/api/revalidate", { method: "POST", headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` } });
        live = res.ok;
      } catch {
        live = false;
      }
      return { live, at };
    },
    async upload(key, file) {
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${key}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("site-images").upload(path, file, { cacheControl: "31536000", contentType: file.type, upsert: false });
      if (error) return { error: error.message };
      return { url: supabase.storage.from("site-images").getPublicUrl(path).data.publicUrl };
    },
  };
}

/** Checks the demo password; returns "ok", "wrong" or "missing" (no ADMIN_DEMO_PASSWORD in .env.local). */
export async function checkDemoPassword(password: string): Promise<"ok" | "wrong" | "missing"> {
  const res = await fetch("/api/dev-content", { cache: "no-store", headers: { "x-demo-password": password } });
  return res.ok ? "ok" : res.status === 403 ? "missing" : "wrong";
}

/** Local demo for `npm run dev` without Supabase: content goes to .local-content.json, images to public/uploads. */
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
