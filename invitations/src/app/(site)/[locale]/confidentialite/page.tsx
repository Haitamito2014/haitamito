import { getLocale, getTranslations } from "next-intl/server";
import { Todo } from "@/components/Todo";
import { getSettings } from "@/server/settings";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: (await getTranslations("nav"))("privacy") };
}

export default async function PrivacyPage() {
  const [lang, t, s] = await Promise.all([getLocale(), getTranslations("nav"), getSettings()]);
  const T = ({ children }: { children: React.ReactNode }) => <Todo lang={lang}>{children}</Todo>;
  const h = "text-2xl mt-8 mb-2";
  return (
    <article className="page pt-10 max-w-3xl leading-loose">
      <h1 className="text-4xl mb-8">{t("privacy")}</h1>
      {lang === "ar" ? <>
        <p>يخضع هذا الموقع للقانون رقم 09-08 المتعلق بحماية الأشخاص الذاتيين تجاه معالجة المعطيات ذات الطابع الشخصي.</p>
        <h2 className={h}>المسؤول عن المعالجة</h2><p><T>الاسم والعنوان والبريد الإلكتروني</T></p>
        <h2 className={h}>التصريح لدى اللجنة الوطنية (CNDP)</h2><p><T>رقم الوصل أو الإذن، ونقل المعطيات إلى الخارج إن وُجد</T></p>
        <h2 className={h}>المعطيات والغاية منها</h2>
        <ul className="list-disc ps-6"><li>أصحاب الدعوة: البريد الإلكتروني، الهاتف (اختياري)، الأسماء والأماكن والنصوص والصورة والموسيقى، من أجل إنشاء الدعوة وإدارتها.</li>
          <li>الضيوف: الاسم والحضور وعدد الأشخاص، من أجل إخبار أصحاب الدعوة.</li><li>الطلبات: المرجع والمبلغ والحالة. لا تُحفظ أي معطيات بنكية.</li><li>بصمة مشفرة لعنوان IP لمدة أقصاها يومان، لمنع الإزعاج.</li></ul>
        <h2 className={h}>المستفيدون</h2><p>أصحاب الدعوة بالنسبة لردود ضيوفهم، ومدير الموقع، والمستضيف ومزود البريد: <T>أسماؤهم وبلدانهم</T>. الصفحة متاحة لكل من يملك رابطها.</p>
        <h2 className={h}>مدة الحفظ</h2><p>تُحذف الدعوة والردود والملفات ومعلومات الاتصال تلقائياً بعد آخر مناسبة بـ {s.retentionMonths} أشهر. وتُحذف المسودات غير المؤداة بعد {s.draftRetentionDays} يوماً دون تعديل، ما لم يُبلَّغ عن أداء قيد التحقق. تختفي النسخ الاحتياطية بعد 14 يوماً إضافياً. وتُحفظ المبيعات دون هوية.</p>
        <h2 className={h}>حقوقكم</h2><p>لكم حق الولوج إلى معطياتكم وتصحيحها والتعرض على معالجتها. للضيوف أيضاً هذه الحقوق. راسلونا على <T>البريد الإلكتروني</T>.</p>
        <h2 className={h}>ملفات الارتباط</h2><p>لا توجد إعلانات ولا قياس للجمهور. تُستعمل فقط العناصر الضرورية: اللغة، وحفظ ما تكتبونه، وتذكر ردكم على جهازكم.</p>
      </> : <>
        <p>Ce site relève de la loi n° 09-08 relative à la protection des personnes physiques à l&apos;égard du traitement des données à caractère personnel.</p>
        <h2 className={h}>Responsable du traitement</h2><p><T>nom, adresse, e-mail</T></p>
        <h2 className={h}>Formalités auprès de la CNDP</h2><p><T>numéro du récépissé ou de l&apos;autorisation, et du transfert à l&apos;étranger s&apos;il y a lieu</T></p>
        <h2 className={h}>Données et finalités</h2>
        <ul className="list-disc ps-6"><li>Hôtes : e-mail, téléphone facultatif, prénoms, lieux, textes, photo et musique, pour créer et gérer l&apos;invitation.</li>
          <li>Invités : nom, présence et nombre de personnes, pour informer les hôtes.</li><li>Commandes : référence, montant et statut. Aucune donnée bancaire n&apos;est conservée.</li><li>Empreinte chiffrée de l&apos;adresse IP, deux jours au plus, contre les abus.</li></ul>
        <h2 className={h}>Destinataires</h2><p>Les hôtes pour les réponses de leurs invités, l&apos;administrateur du site, l&apos;hébergeur et le service d&apos;e-mail : <T>noms et pays</T>. La page d&apos;une invitation est visible par toute personne qui a son lien.</p>
        <h2 className={h}>Durée de conservation</h2><p>L&apos;invitation, les réponses, les fichiers et les coordonnées sont supprimés automatiquement {s.retentionMonths} mois après le dernier événement. Un brouillon non payé est supprimé après {s.draftRetentionDays} jours sans modification, sauf paiement signalé en cours de vérification. Les sauvegardes disparaissent 14 jours plus tard. Les ventes sont conservées sans identité.</p>
        <h2 className={h}>Vos droits</h2><p>Vous disposez d&apos;un droit d&apos;accès, de rectification et d&apos;opposition. Les invités aussi. Écrivez à <T>e-mail</T>.</p>
        <h2 className={h}>Cookies et stockage</h2><p>Aucune publicité ni mesure d&apos;audience. Seuls des éléments nécessaires sont utilisés : la langue, la saisie en cours et le souvenir de votre réponse sur votre appareil.</p>
      </>}
    </article>
  );
}
