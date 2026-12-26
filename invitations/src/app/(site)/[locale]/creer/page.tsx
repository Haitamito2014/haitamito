import { getTranslations } from "next-intl/server";
import { InvitationForm } from "@/components/InvitationForm";
import { activeTemplates } from "@/server/templates";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: (await getTranslations("form"))("title") };
}

export default async function CreatePage({ searchParams }: { searchParams: Promise<{ modele?: string }> }) {
  const [t, h, templates, { modele }] = await Promise.all([getTranslations("form"), getTranslations("home"), activeTemplates(), searchParams]);
  return (
    <div className="page pt-10">
      <h1 className="text-4xl mb-8">{t("title")}</h1>
      {templates.length === 0 ? <p>{h("none")}</p> : (
        <InvitationForm templateId={templates.some((m) => m.id === modele) ? modele : undefined}
          templates={templates.map(({ id, name, description }) => ({ id, name, description }))} />
      )}
    </div>
  );
}
