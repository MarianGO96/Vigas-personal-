import "server-only";
import { unstable_cache } from "next/cache";
import { CONTENT_TAG, LOCAL_CONTENT_FILE, mergeContent, type Content } from "@/lib/content";
import { dbConfigured, query } from "@/lib/db";

type Row = { data: string; updated_at: Date | string; updated_by: string | null };

/** Raw saved row (admin panel). */
export async function readStoredContent(): Promise<{ data: Partial<Content> | null; updated_at?: string; updated_by?: string }> {
  const rows = await query<Row[]>("SELECT data, updated_at, updated_by FROM site_content WHERE id = 'main'");
  const row = rows[0];
  if (!row) return { data: null };
  return {
    data: JSON.parse(row.data) as Partial<Content>,
    updated_at: new Date(row.updated_at).toISOString(),
    updated_by: row.updated_by ?? undefined,
  };
}

export async function writeStoredContent(data: Content, email: string) {
  const now = new Date();
  await query(
    `INSERT INTO site_content (id, data, updated_at, updated_by) VALUES ('main', ?, ?, ?)
     ON DUPLICATE KEY UPDATE data = VALUES(data), updated_at = VALUES(updated_at), updated_by = VALUES(updated_by)`,
    [JSON.stringify(data), now, email],
  );
  return now.toISOString();
}

const cachedFromDb = unstable_cache(
  async (): Promise<Content> => {
    try {
      return mergeContent((await readStoredContent()).data);
    } catch (err) {
      console.error("[content] database unavailable, using built-in texts:", err);
      return mergeContent(null);
    }
  },
  ["site-content"],
  { tags: [CONTENT_TAG], revalidate: 600 },
);

/** Texts for the public site: MySQL when configured, else the local demo file (dev) or the built-in texts. */
export async function getContent(): Promise<Content> {
  if (dbConfigured()) return cachedFromDb();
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
