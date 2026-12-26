import { notFound } from "next/navigation";
import { findByToken, toView } from "@/server/invitations";
import { InvitationView } from "@/templates/shared/InvitationView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Aperçu" };

export default async function PreviewPage({ params }: { params: Promise<{ token: string }> }) {
  const inv = await findByToken((await params).token);
  if (!inv) notFound();
  return <InvitationView data={toView(inv)} mode="preview" />;
}
