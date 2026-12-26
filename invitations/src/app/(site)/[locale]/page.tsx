import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";
import { Link } from "@/i18n/routing";
import type { Lang } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/server/settings";
import { activeTemplates } from "@/server/templates";
import { starPath } from "@/templates/shared/ornaments";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [locale, t, settings, templates] = await Promise.all([getLocale(), getTranslations("home"), getSettings(), activeTemplates()]);
  const lang = locale as Lang;
  return (
    <>
      <section className="flap">
        <div className="page pt-12 sm:pt-20 text-center">
          <h1 className="text-[2.6rem] sm:text-6xl max-w-3xl mx-auto">{t("title")}</h1>
          <p className="mt-5 text-lg max-w-2xl mx-auto text-pretty">{t("lead")}</p>
          <Link href="/creer" className="btn btn-saffron mt-8 text-lg">{t("cta")}</Link>
          <p className="mt-4">{t("price", { price: formatMoney(settings.priceCentimes, lang) })}</p>
        </div>
        <svg className="flap-seal" viewBox="0 0 120 120" aria-hidden="true"><path d={starPath(60, 60, 58)} /><path d={starPath(60, 60, 42)} fill="none" stroke="#fff" strokeWidth="2" /></svg>
      </section>

      <section id="modeles" className="page pt-[calc(clamp(5rem,15vw,11rem)+5rem)]">
        <h2 className="text-3xl sm:text-4xl">{t("models")}</h2>
        <p className="mt-3 text-slate">{t("modelsLead")}</p>
        {templates.length === 0 && <p className="mt-8">{t("none")}</p>}
        <ul className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-6">
          {templates.map((m) => (
            <li key={m.id} className="flex flex-col">
              <a href={`/demo/${m.id}?lang=${lang}`} className="block rounded-2xl overflow-hidden border border-rule" aria-label={`${t("demo")} : ${m.name[lang]}`}>
                <Image src={`/previews/${m.id}-${lang}.webp`} alt={t("previewAlt", { name: m.name[lang] })} width={390} height={760} unoptimized className="w-full h-auto" />
              </a>
              <h3 className="mt-5 text-2xl">{m.name[lang]}</h3>
              <p className="mt-1 mb-4 text-slate">{m.description[lang]}</p>
              <div className="mt-auto grid gap-2">
                <a href={`/demo/${m.id}?lang=${lang}`} className="btn btn-quiet px-3">{t("demo")}</a>
                <Link href={`/creer?modele=${m.id}`} className="btn px-3">{t("choose")}</Link>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="page mt-24">
        <h2 className="text-3xl sm:text-4xl">{t("how")}</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {([1, 2, 3] as const).map((n) => (
            <li key={n} className="border-t-2 border-majorelle pt-4">
              <span className="font-display text-4xl text-majorelle" aria-hidden="true">{n}</span>
              <h3 className="mt-2 text-xl">{t(`s${n}`)}</h3>
              <p className="mt-2 text-slate leading-relaxed">{t(`s${n}t`)}</p>
            </li>
          ))}
        </ol>
        <Link href="/creer" className="btn mt-12">{t("cta")}</Link>
      </section>
    </>
  );
}
