import { buildIcs } from "@/lib/ics";
import type { Lang } from "@/lib/dates";
import { env } from "@/server/env";
import { findLive, toView } from "@/server/invitations";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const inv = await findLive(slug);
  const query = new URL(req.url).searchParams;
  const event = inv && toView(inv).events.find((e) => e.id === query.get("e"));
  if (!inv || !event) return new Response("Introuvable", { status: 404 });
  const lang: Lang = query.get("l") === "ar" ? "ar" : "fr";
  const view = toView(inv);
  const other = lang === "fr" ? "ar" : "fr";
  const names = [view.name1, view.name2].map((n) => n[lang] || n[other]).filter(Boolean).join(lang === "fr" ? " & " : " و ");
  return new Response(buildIcs({ event, names, lang, url: `${env.appUrl}/i/${slug}`, stamp: inv.updatedAt }), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="invitation.ics"', "Cache-Control": "no-store" },
  });
}
