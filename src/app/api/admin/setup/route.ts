import { clientIp, createSessionCookie, hashPassword, passwordProblem, recordFailedAttempt, safeEqual, sameOrigin, tooManyAttempts } from "@/lib/auth";
import { json } from "@/lib/admin-api";
import { dbConfigured, query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Creates an admin account, or sets a new password for an existing one.
 * Needs ADMIN_SETUP_TOKEN (a secret only the site owner knows, set under the hosting's "Secrets").
 * Used for the very first admin and as "forgot password".
 */
export async function POST(req: Request) {
  if (!dbConfigured()) return json({ error: "db_not_configured" }, 503);
  if (!sameOrigin(req)) return json({ error: "bad_origin" }, 403);
  const expected = process.env.ADMIN_SETUP_TOKEN;
  if (!expected || expected.length < 12) return json({ error: "setup_disabled" }, 403);
  const ip = clientIp(req);
  if (tooManyAttempts(`setup:${ip}`, 5)) return json({ error: "too_many_attempts" }, 429);

  const body = (await req.json().catch(() => ({}))) as { token?: string; email?: string; password?: string };
  if (!safeEqual(String(body.token ?? ""), expected)) {
    recordFailedAttempt(`setup:${ip}`);
    await new Promise((r) => setTimeout(r, 600));
    return json({ error: "wrong_token" }, 401);
  }
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: "bad_email" }, 400);
  const problem = passwordProblem(password);
  if (problem) return json({ error: problem }, 400);

  const hash = await hashPassword(password);
  await query(
    "INSERT INTO admin_users (email, password_hash) VALUES (?, ?) ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)",
    [email, hash],
  );
  const [user] = await query<{ id: number; email: string }[]>("SELECT id, email FROM admin_users WHERE email = ?", [email]);
  createSessionCookie(user!);
  return json({ ok: true, email: user!.email });
}
