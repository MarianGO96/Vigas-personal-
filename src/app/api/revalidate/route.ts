import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { CONTENT_TAG } from "@/lib/content";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Called by the admin panel right after saving, so visitors see the change immediately. */
export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!url || !key || !token) return NextResponse.json({ ok: false }, { status: 401 });

  // Check the admin's session with Supabase, then that the user is listed in public.admins.
  try {
    const headers = { apikey: key, Authorization: `Bearer ${token}` };
    const userRes = await fetch(`${url}/auth/v1/user`, { headers, cache: "no-store" });
    if (!userRes.ok) return NextResponse.json({ ok: false }, { status: 401 });
    const user = (await userRes.json()) as { id?: string };
    if (!user.id || !/^[0-9a-f-]{36}$/i.test(user.id)) return NextResponse.json({ ok: false }, { status: 401 });
    const adminRes = await fetch(`${url}/rest/v1/admins?user_id=eq.${user.id}&select=user_id`, { headers, cache: "no-store" });
    const rows = adminRes.ok ? ((await adminRes.json()) as unknown[]) : [];
    if (!rows.length) return NextResponse.json({ ok: false }, { status: 403 });
  } catch (err) {
    console.error("[revalidate] could not verify the admin with Supabase", err);
    return NextResponse.json({ ok: false, error: "supabase_unreachable" }, { status: 502 });
  }

  revalidateTag(CONTENT_TAG);
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
