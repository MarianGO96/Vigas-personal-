import { clientIp, createSessionCookie, recordFailedAttempt, sameOrigin, tooManyAttempts, verifyPassword } from "@/lib/auth";
import { json } from "@/lib/admin-api";
import { dbConfigured, query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!dbConfigured()) return json({ error: "db_not_configured" }, 503);
  if (!sameOrigin(req)) return json({ error: "bad_origin" }, 403);
  const ip = clientIp(req);
  if (tooManyAttempts(`login:${ip}`)) return json({ error: "too_many_attempts" }, 429);

  const body = (await req.json().catch(() => ({}))) as { email?: string; password?: string };
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const rows = email ? await query<{ id: number; email: string; password_hash: string }[]>("SELECT id, email, password_hash FROM admin_users WHERE email = ?", [email]) : [];
  const user = rows[0];
  // Always run a hash check, so a wrong email and a wrong password take the same time.
  const ok = await verifyPassword(password, user?.password_hash ?? "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA$AAAA");
  if (!user || !ok) {
    recordFailedAttempt(`login:${ip}`);
    await new Promise((r) => setTimeout(r, 400));
    return json({ error: "invalid_credentials" }, 401);
  }
  createSessionCookie(user);
  return json({ ok: true, email: user.email });
}
