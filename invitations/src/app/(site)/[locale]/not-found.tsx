import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return <div className="page pt-16 max-w-xl"><h1 className="text-4xl">{t("title")}</h1><p className="mt-4 mb-8">{t("text")}</p><Link href="/" className="btn">{t("home")}</Link></div>;
}
