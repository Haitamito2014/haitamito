import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { InvitationForm } from "@/components/InvitationForm";
import { findByToken, toInput } from "@/server/invitations";
import { activeTemplates } from "@/server/templates";
import { templateConfigs } from "@/templates/configs";

export const dynamic = "force-dynamic";

export default async function EditPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [t, inv, active] = await Promise.all([getTranslations("form"), findByToken(token), activeTemplates()]);
  if (!inv) notFound();
  // Un modèle retiré reste utilisable par ceux qui l'ont déjà choisi.
  const current = templateConfigs[inv.templateId];
  const templates = current && !active.includes(current) ? [current, ...active] : active;
  return (
    <div className="page pt-10">
      <h1 className="text-4xl mb-8">{t("editTitle")}</h1>
      <InvitationForm token={token} initial={toInput(inv)} templates={templates.map(({ id, name, description }) => ({ id, name, description }))}
        photoUrl={inv.photoKey && `/media/${inv.photoKey}`} musicUrl={inv.musicKey && `/media/${inv.musicKey}`} />
    </div>
  );
}
