import "server-only";
import { CONTENT_TAG, LOCAL_CONTENT_FILE, mergeContent, type Content } from "@/lib/content";

/** Read the saved content (public, cached; refreshed right after an admin saves). Falls back to the defaults. */
export async function getContent(): Promise<Content> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    if (process.env.NODE_ENV === "development") {
      try {
        const { readFile } = await import("node:fs/promises");
        const saved = JSON.parse(await readFile(LOCAL_CONTENT_FILE, "utf8")) as { data?: Partial<Content> };
        return mergeContent(saved.data);
      } catch {
        /* no local demo content yet */
      }
    }
    return mergeContent(null);
  }
  try {
    const res = await fetch(`${url}/rest/v1/site_content?id=eq.main&select=data`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      next: { revalidate: 600, tags: [CONTENT_TAG] },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) throw new Error(`Supabase ${res.status}`);
    const rows = (await res.json()) as { data: Partial<Content> }[];
    return mergeContent(rows[0]?.data);
  } catch (err) {
    console.error("[content] using built-in texts:", err);
    return mergeContent(null);
  }
}
