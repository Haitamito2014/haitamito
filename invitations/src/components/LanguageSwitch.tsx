"use client";
import { useLocale } from "next-intl";
import { usePathname } from "@/i18n/routing";

/** Lien ordinaire : la page se recharge avec la bonne direction d'écriture. */
export function LanguageSwitch({ label }: { label: string }) {
  const other = useLocale() === "fr" ? "ar" : "fr";
  const path = usePathname();
  return <a className="link py-2" href={`/${other}${path === "/" ? "" : path}`} lang={other} hrefLang={other}>{label}</a>;
}
