import { getTranslations } from "next-intl/server";

export default async function PaymentReturnPage() {
  const t = await getTranslations("return");
  return <div className="page pt-10 max-w-xl"><h1 className="text-4xl">{t("title")}</h1><p className="mt-4">{t("text")}</p></div>;
}
