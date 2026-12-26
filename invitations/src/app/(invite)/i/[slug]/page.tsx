import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { formatDate, type Lang } from "@/lib/dates";
import { env } from "@/server/env";
import { findLive, toView } from "@/server/invitations";
import { eventTitle } from "@/templates/labels";
import { InvitationView } from "@/templates/shared/InvitationView";

export const dynamic = "force-dynamic";
const load = cache(findLive);
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const inv = await load(slug);
  if (!inv) return { title: "Invitation" };
  const view = toView(inv);
  const lang = (view.locales[0] ?? "fr") as Lang;
  const other = lang === "fr" ? "ar" : "fr";
  const names = [view.name1, view.name2].map((n) => n[lang] || n[other]).filter(Boolean).join(lang === "fr" ? " & " : " و ");
  const first = view.events[0]!;
  const description = `${eventTitle(first, lang)}${lang === "fr" ? ", " : "، "}${formatDate(first.date, lang)}`;
  const url = `${env.appUrl}/i/${slug}`;
  // « v » change à chaque modification : WhatsApp ne réutilise pas l'ancienne image.
  const image = { url: `${url}/og?v=${inv.updatedAt.getTime()}`, width: 1200, height: 630, type: "image/jpeg", alt: names };
  return {
    title: names, description, robots: { index: false, follow: false },
    openGraph: { title: names, description, url, type: "website", locale: lang === "ar" ? "ar_MA" : "fr_MA", images: [image] },
    twitter: { card: "summary_large_image", title: names, description, images: [image.url] },
  };
}

export default async function InvitationPage({ params }: Props) {
  const { slug } = await params;
  const inv = await load(slug);
  if (!inv) notFound();
  return <InvitationView data={toView(inv)} mode="live" slug={slug} />;
}
