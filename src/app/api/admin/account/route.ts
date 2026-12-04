import { hashPassword, passwordProblem, verifyPassword } from "@/lib/auth";
import { guardAdmin, json } from "@/lib/admin-api";
import { query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Change your own password (needs the current one). */
export async function PUT(req: Request) {
  const g = await guardAdmin(req, { mutating: true });
  if (g.error) return g.error;
  const body = (await req.json().catch(() => ({}))) as { current?: string; next?: string };
  const [row] = await query<{ password_hash: string }[]>("SELECT password_hash FROM admin_users WHERE id = ?", [g.admin.id]);
  if (!row || !(await verifyPassword(String(body.current ?? ""), row.password_hash))) return json({ error: "wrong_password" }, 401);
  const problem = passwordProblem(String(body.next ?? ""));
  if (problem) return json({ error: problem }, 400);
  await query("UPDATE admin_users SET password_hash = ? WHERE id = ?", [await hashPassword(String(body.next)), g.admin.id]);
  return json({ ok: true });
}
