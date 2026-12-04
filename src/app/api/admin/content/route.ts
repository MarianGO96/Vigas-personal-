import { revalidatePath, revalidateTag } from "next/cache";
import { CONTENT_TAG, type Content } from "@/lib/content";
import { readStoredContent, writeStoredContent } from "@/lib/content-server";
import { guardAdmin, json } from "@/lib/admin-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const g = await guardAdmin(req, { mutating: false });
  if (g.error) return g.error;
  return json(await readStoredContent());
}

export async function PUT(req: Request) {
  const g = await guardAdmin(req, { mutating: true });
  if (g.error) return g.error;
  const body = (await req.json().catch(() => null)) as { data?: Content } | null;
  const data = body?.data;
  if (!data || typeof data !== "object" || typeof data.texts !== "object" || typeof data.settings !== "object") {
    return json({ error: "invalid" }, 400);
  }
  const updated_at = await writeStoredContent(data, g.admin.email);
  revalidateTag(CONTENT_TAG);
  revalidatePath("/", "layout");
  return json({ ok: true, updated_at });
}
