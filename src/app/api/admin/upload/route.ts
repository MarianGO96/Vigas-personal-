import { randomBytes } from "node:crypto";
import { guardAdmin, json } from "@/lib/admin-api";
import { query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Photos from the panel are stored in the database, so they survive every redeploy. */
export async function POST(req: Request) {
  const g = await guardAdmin(req, { mutating: true });
  if (g.error) return g.error;
  const fd = await req.formData().catch(() => null);
  const file = fd?.get("file");
  if (!(file instanceof File)) return json({ error: "no_file" }, 400);
  const ext = TYPES[file.type];
  if (!ext) return json({ error: "type" }, 400);
  if (file.size > 5 * 1024 * 1024) return json({ error: "size" }, 400);
  const id = `${randomBytes(12).toString("hex")}.${ext}`;
  await query("INSERT INTO site_images (id, mime, data) VALUES (?, ?, ?)", [id, file.type, Buffer.from(await file.arrayBuffer())]);
  return json({ url: `/api/images/${id}` });
}
