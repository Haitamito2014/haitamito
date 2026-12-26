import { getLocale, getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { queueLinkRecovery } from "@/server/email";
import { allow } from "@/server/ratelimit";
import { clientIp } from "@/server/request";

export const dynamic = "force-dynamic";

async function recover(form: FormData) {
  "use server";
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 254);
  const page = `/${await getLocale()}/lien-perdu`;
  if (!(await allow("recover-ip", clientIp(await headers()), 10, 3600))) redirect(`${page}?etat=limite`);
  // Limite par adresse : silencieuse, pour ne rien révéler.
  if (email && (await allow("recover-mail", email, 3, 3600))) await queueLinkRecovery(email);
  redirect(`${page}?etat=envoye`);
}

export default async function LostPage({ searchParams }: { searchParams: Promise<{ etat?: string }> }) {
  const [t, f, { etat }] = await Promise.all([getTranslations("lost"), getTranslations("form"), searchParams]);
  return (
    <div className="page pt-10 max-w-xl">
      <h1 className="text-4xl">{t("title")}</h1>
      <p className="mt-4">{t("lead")}</p>
      {etat && <p role="status" className="mt-6 font-semibold">{etat === "limite" ? t("limited") : t("done")}</p>}
      <form action={recover} className="mt-8 grid gap-4">
        <label className="grid gap-1.5">{f("email")}<input className="field" type="email" name="email" required autoComplete="email" dir="ltr" /></label>
        <button className="btn justify-self-start">{t("send")}</button>
      </form>
    </div>
  );
}
