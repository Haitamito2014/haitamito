import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { templateConfigs } from "@/templates/configs";
import { demoView } from "@/templates/demo";
import { InvitationView } from "@/templates/shared/InvitationView";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ template: string }>; searchParams: Promise<{ lang?: string; ouvert?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const config = templateConfigs[(await params).template];
  return { title: config ? `${config.name.fr} · ${config.name.ar}` : "Démo" };
}

export default async function DemoPage({ params, searchParams }: Props) {
  const { template } = await params;
  const { lang, ouvert } = await searchParams;
  if (!templateConfigs[template] || !(await db.template.findFirst({ where: { id: template, active: true } }))) notFound();
  const l = lang === "ar" ? "ar" : "fr";
  return <InvitationView data={demoView(template)} mode="demo" initialLang={l} startOpen={ouvert === "1"} chooseHref={`/${l}/creer?modele=${template}`} />;
}
