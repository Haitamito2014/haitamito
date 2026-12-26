import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { site } from "@/config/site";
import { Link, routing } from "@/i18n/routing";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import "../site.css";

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Omit<Props, "children">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "meta" });
  const name = locale === "ar" ? site.nameAr : site.nameFr;
  return { title: { default: `${t("title")} · ${name}`, template: `%s · ${name}` }, description: t("description") };
}

export default async function SiteLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("nav");
  // Seuls ces textes servent dans le navigateur.
  const { form, errors, manage } = await getMessages();
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <body className="min-h-dvh flex flex-col">
        <NextIntlClientProvider messages={{ form, errors, manage }}>
          <header className="bg-majorelle text-white">
            <div className="page flex items-center justify-between gap-4 h-16">
              <Link href="/" className="font-display text-2xl font-semibold">{locale === "ar" ? site.nameAr : site.nameFr}</Link>
              <nav className="flex items-center gap-5 text-[.9375rem]">
                <Link href="/creer" className="link hidden sm:inline">{t("create")}</Link>
                <LanguageSwitch label={t("other")} />
              </nav>
            </div>
          </header>
          <main className="flex-1">{children}</main>
          <footer className="mt-20 bg-mist">
            <nav className="page py-8 flex flex-wrap gap-x-7 gap-y-3 text-[.9375rem]">
              <Link href="/lien-perdu" className="link">{t("lost")}</Link>
              <Link href="/mentions-legales" className="link">{t("legal")}</Link>
              <Link href="/confidentialite" className="link">{t("privacy")}</Link>
            </nav>
          </footer>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
