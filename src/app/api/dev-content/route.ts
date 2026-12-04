import { createHash, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { CONTENT_TAG, LOCAL_CONTENT_FILE } from "@/lib/content";
import { dbConfigured } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Local demo storage for the admin panel. Only answers in `next dev` when no database is configured,
 * and only with the password from ADMIN_DEMO_PASSWORD (.env.local).
 */
function enabled() {
  return process.env.NODE_ENV === "development" && !dbConfigured();
}

const digest = (s: string) => createHash("sha256").update(s).digest();

function guard(req: Request): NextResponse | null {
  if (!enabled()) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const expected = process.env.ADMIN_DEMO_PASSWORD;
  if (!expected) return NextResponse.json({ error: "no_password_configured" }, { status: 403 });
  const given = req.headers.get("x-demo-password") ?? "";
  if (!timingSafeEqual(digest(given), digest(expected))) return NextResponse.json({ error: "wrong_password" }, { status: 401 });
  return null;
}

export async function GET(req: Request) {
  const denied = guard(req);
  if (denied) return denied;
  try {
    return NextResponse.json(JSON.parse(await readFile(LOCAL_CONTENT_FILE, "utf8")));
  } catch {
    return NextResponse.json({ data: null });
  }
}

export async function POST(req: Request) {
  const denied = guard(req);
  if (denied) return denied;
  const body = (await req.json().catch(() => null)) as { data?: unknown } | null;
  if (!body?.data || typeof body.data !== "object") return NextResponse.json({ error: "invalid" }, { status: 400 });
  const updated_at = new Date().toISOString();
  await writeFile(LOCAL_CONTENT_FILE, JSON.stringify({ data: body.data, updated_at, updated_by: "demo@local" }, null, 2));
  revalidateTag(CONTENT_TAG);
  return NextResponse.json({ ok: true, updated_at });
}

export async function PUT(req: Request) {
  const denied = guard(req);
  if (denied) return denied;
  const fd = await req.formData();
  const file = fd.get("file");
  const key = String(fd.get("key") ?? "image").replace(/[^a-zA-Z]/g, "") || "image";
  if (!(file instanceof File)) return NextResponse.json({ error: "no_file" }, { status: 400 });
  const ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as Record<string, string>)[file.type];
  if (!ext) return NextResponse.json({ error: "type" }, { status: 400 });
  if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "size" }, { status: 400 });
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  const name = `${key}-${Date.now()}.${ext}`;
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ url: `/uploads/${name}` });
}
