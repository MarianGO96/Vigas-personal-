import { dbConfigured, query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Serves photos uploaded from the panel. Each upload gets a new id, so they can be cached forever. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  if (!dbConfigured() || !/^[a-f0-9]{24}\.(jpg|png|webp)$/.test(params.id)) return new Response("Not found", { status: 404 });
  const rows = await query<{ mime: string; data: Buffer }[]>("SELECT mime, data FROM site_images WHERE id = ?", [params.id]);
  const img = rows[0];
  if (!img) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(img.data), {
    headers: {
      "Content-Type": img.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
