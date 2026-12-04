import { currentAdmin } from "@/lib/auth";
import { json } from "@/lib/admin-api";
import { dbConfigured, query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Tells the panel which screen to show: demo (local file), db (login / first setup) or none. */
export async function GET() {
  if (!dbConfigured()) {
    return json({ mode: process.env.NODE_ENV === "development" ? "demo" : "none" });
  }
  try {
    const admin = await currentAdmin();
    const [{ n }] = await query<{ n: number }[]>("SELECT COUNT(*) AS n FROM admin_users");
    return json({ mode: "db", email: admin?.email ?? null, setupNeeded: Number(n) === 0, setupEnabled: !!process.env.ADMIN_SETUP_TOKEN });
  } catch (err) {
    console.error("[admin/me] database error", err);
    return json({ mode: "db", error: "db_unreachable" }, 503);
  }
}
