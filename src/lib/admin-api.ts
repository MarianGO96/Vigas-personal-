import "server-only";
import { NextResponse } from "next/server";
import { currentAdmin, sameOrigin } from "@/lib/auth";
import { dbConfigured } from "@/lib/db";

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Shared guard for admin routes: database configured, same-origin for changes, logged-in admin. */
export async function guardAdmin(req: Request, { mutating }: { mutating: boolean }) {
  if (!dbConfigured()) return { error: json({ error: "db_not_configured" }, 503) };
  if (mutating && !sameOrigin(req)) return { error: json({ error: "bad_origin" }, 403) };
  const admin = await currentAdmin();
  if (!admin) return { error: json({ error: "unauthorized" }, 401) };
  return { admin };
}
