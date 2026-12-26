import { findByToken } from "@/server/invitations";
import { listRsvps, toCsv } from "@/server/rsvps";

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const inv = await findByToken((await params).token);
  if (!inv) return new Response("Introuvable", { status: 404 });
  const lang = new URL(req.url).searchParams.get("l") === "ar" ? "ar" : "fr";
  return new Response(toCsv(inv, await listRsvps(inv.id), lang), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="reponses-${inv.slug}.csv"`, "Cache-Control": "no-store" },
  });
}
