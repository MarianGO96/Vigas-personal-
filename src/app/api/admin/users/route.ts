import { hashPassword, passwordProblem } from "@/lib/auth";
import { guardAdmin, json } from "@/lib/admin-api";
import { query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Row = { id: number; email: string; created_at: Date | string };

export async function GET(req: Request) {
  const g = await guardAdmin(req, { mutating: false });
  if (g.error) return g.error;
  const rows = await query<Row[]>("SELECT id, email, created_at FROM admin_users ORDER BY created_at");
  return json({ me: g.admin.id, users: rows.map((r) => ({ id: r.id, email: r.email, created_at: new Date(r.created_at).toISOString() })) });
}

/** Add another admin (e.g. the managing director). */
export async function POST(req: Request) {
  const g = await guardAdmin(req, { mutating: true });
  if (g.error) return g.error;
  const body = (await req.json().catch(() => ({}))) as { email?: string; password?: string };
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: "bad_email" }, 400);
  const problem = passwordProblem(String(body.password ?? ""));
  if (problem) return json({ error: problem }, 400);
  const exists = await query<Row[]>("SELECT id FROM admin_users WHERE email = ?", [email]);
  if (exists.length) return json({ error: "exists" }, 409);
  await query("INSERT INTO admin_users (email, password_hash) VALUES (?, ?)", [email, await hashPassword(String(body.password))]);
  return json({ ok: true });
}

/** Remove an admin. You cannot remove yourself, so the site never ends up without one. */
export async function DELETE(req: Request) {
  const g = await guardAdmin(req, { mutating: true });
  if (g.error) return g.error;
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!id) return json({ error: "invalid" }, 400);
  if (id === g.admin.id) return json({ error: "self" }, 400);
  await query("DELETE FROM admin_users WHERE id = ?", [id]);
  return json({ ok: true });
}
