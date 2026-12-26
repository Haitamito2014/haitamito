import { getLocale, getTranslations } from "next-intl/server";
import { Todo } from "@/components/Todo";

export async function generateMetadata() {
  return { title: (await getTranslations("nav"))("legal") };
}

export default async function LegalPage() {
  const lang = await getLocale();
  const t = await getTranslations("nav");
  const T = ({ children }: { children: React.ReactNode }) => <Todo lang={lang}>{children}</Todo>;
  return (
    <article className="page pt-10 max-w-3xl leading-loose">
      <h1 className="text-4xl mb-8">{t("legal")}</h1>
      {lang === "ar" ? <>
        <h2 className="text-2xl mt-8 mb-2">ناشر الموقع</h2>
        <ul><li>الاسم أو العنوان التجاري: <T>الاسم الكامل أو اسم الشركة</T></li><li>الصفة القانونية: <T>مقاول ذاتي، شركة…</T></li>
          <li>العنوان: <T>العنوان البريدي</T></li><li>أرقام التعريف: <T>ICE، السجل التجاري أو رقم المقاول الذاتي</T></li>
          <li>البريد والهاتف: <T>وسائل الاتصال</T></li><li>مسؤول النشر: <T>الاسم</T></li></ul>
        <h2 className="text-2xl mt-8 mb-2">الاستضافة</h2><p><T>اسم المستضيف وعنوانه وبلد الخادم</T></p>
        <h2 className="text-2xl mt-8 mb-2">الأداء والاسترجاع</h2><p><T>شروط البيع والإلغاء والاسترجاع بعد مراجعة قانونية</T></p>
        <h2 className="text-2xl mt-8 mb-2">المحتوى</h2><p>يبقى أصحاب الدعوة مسؤولين عن النصوص والصور والموسيقى التي يرسلونها. يمكن الإبلاغ عن أي محتوى مخالف عبر <T>البريد الإلكتروني</T>.</p>
      </> : <>
        <h2 className="text-2xl mt-8 mb-2">Éditeur</h2>
        <ul><li>Nom ou raison sociale : <T>nom complet ou société</T></li><li>Statut : <T>auto-entrepreneur, SARL…</T></li>
          <li>Adresse : <T>adresse postale</T></li><li>Identifiants : <T>ICE, registre du commerce ou numéro d&apos;auto-entrepreneur</T></li>
          <li>Contact : <T>e-mail et téléphone</T></li><li>Responsable de la publication : <T>nom</T></li></ul>
        <h2 className="text-2xl mt-8 mb-2">Hébergement</h2><p><T>nom et adresse de l&apos;hébergeur, pays du serveur</T></p>
        <h2 className="text-2xl mt-8 mb-2">Paiement et remboursement</h2><p><T>conditions de vente, d&apos;annulation et de remboursement, après relecture juridique</T></p>
        <h2 className="text-2xl mt-8 mb-2">Contenus</h2><p>Les hôtes restent responsables des textes, photos et musiques qu&apos;ils envoient. Un contenu illicite peut être signalé à <T>e-mail</T>.</p>
      </>}
    </article>
  );
}
