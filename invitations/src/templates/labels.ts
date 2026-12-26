import type { Lang } from "@/lib/dates";
import type { EventTypeId } from "@/lib/schema";
import type { Bilingual } from "./types";

export const eventLabels: Record<EventTypeId, Bilingual> = {
  KHOTBA: { fr: "Khotba", ar: "الخطوبة" },
  HENNA: { fr: "Henné", ar: "الحناء" },
  WEDDING: { fr: "Mariage", ar: "حفل الزفاف" },
  AQIQA: { fr: "Aqiqa", ar: "العقيقة" },
  BIRTHDAY: { fr: "Anniversaire", ar: "عيد الميلاد" },
  FTOUR: { fr: "Ftour de Ramadan", ar: "فطور رمضان" },
  OTHER: { fr: "Réception", ar: "حفل" },
};

export function eventTitle(e: { type: EventTypeId; title: Bilingual }, lang: Lang): string {
  if (e.title[lang]) return e.title[lang];
  if (e.type !== "OTHER") return eventLabels[e.type][lang];
  return e.title[lang === "fr" ? "ar" : "fr"] || eventLabels.OTHER[lang];
}

/** Texte utilisé si le client n'écrit pas le sien. */
export const defaultMessages: Record<EventTypeId, Bilingual> = {
  KHOTBA: { fr: "Nous avons la joie de vous inviter à notre khotba.", ar: "يسعدنا دعوتكم لحضور حفل خطوبتنا." },
  HENNA: { fr: "Nous avons la joie de vous inviter à la soirée du henné.", ar: "يسعدنا دعوتكم لحضور ليلة الحناء." },
  WEDDING: { fr: "Nous avons la joie de vous inviter à célébrer notre mariage.", ar: "يسعدنا دعوتكم لمشاركتنا فرحة زفافنا." },
  AQIQA: { fr: "Nous avons la joie de vous inviter à la aqiqa.", ar: "يسعدنا دعوتكم لحضور حفل العقيقة." },
  BIRTHDAY: { fr: "Venez fêter cet anniversaire avec nous.", ar: "يسعدنا دعوتكم للاحتفال بعيد الميلاد." },
  FTOUR: { fr: "Nous serions heureux de partager le ftour avec vous.", ar: "يسعدنا أن تشاركونا مائدة الإفطار." },
  OTHER: { fr: "Nous serions heureux de vous compter parmi nous.", ar: "يسعدنا حضوركم معنا." },
};

export const ui = {
  fr: {
    invited: "Vous êtes invité", open: "Ouvrir l'invitation", hint: "Touchez le sceau pour ouvrir",
    and: "&", musicOn: "Activer la musique", musicOff: "Couper la musique", other: "العربية",
    days: "jours", hours: "heures", minutes: "minutes", seconds: "secondes",
    countdown: "Avant le grand jour", today: "C'est aujourd'hui", past: "Merci d'avoir partagé ce moment",
    programme: "Programme", route: "Itinéraire", calendar: "Ajouter au calendrier",
    rsvp: "Votre réponse", name: "Votre nom", yes: "Je serai présent", no: "Je ne pourrai pas venir",
    which: "À quels moments viendrez-vous ?", adults: "Adultes, vous compris", children: "Enfants",
    max: (n: number) => `${n} personnes au maximum`, noChildren: "La réception est réservée aux adultes.",
    alone: "L'invitation est personnelle.",
    consent: "J'accepte que ma réponse soit transmise aux hôtes et effacée après l'événement.", privacy: "Confidentialité",
    send: "Envoyer ma réponse", sending: "Envoi en cours", less: "Moins", more: "Plus",
    thanksYes: "Merci, votre présence est confirmée.", thanksNo: "Merci d'avoir répondu. Vous allez nous manquer.",
    change: "Modifier ma réponse", preview: "Aperçu", demoNote: "Démonstration : aucune réponse n'est envoyée.",
    previewNote: "Les réponses seront ouvertes après l'activation.", choose: "Choisir ce modèle",
    errors: {
      required: "Écrivez votre nom.", consentRequired: "Cochez la case pour envoyer votre réponse.",
      chooseEvent: "Choisissez au moins un moment.", tooManyGuests: "Le nombre de personnes dépasse la limite.",
      attending: "Indiquez si vous serez présent.", rateLimited: "Trop d'envois. Réessayez dans quelques minutes.",
      rsvpClosed: "Les réponses sont closes.", unknown: "L'envoi a échoué. Vérifiez votre connexion et réessayez.",
    } as Record<string, string>,
  },
  ar: {
    invited: "أنتم مدعوون", open: "افتح الدعوة", hint: "المسوا الختم لفتح الدعوة",
    and: "و", musicOn: "تشغيل الموسيقى", musicOff: "إيقاف الموسيقى", other: "Français",
    days: "يوم", hours: "ساعة", minutes: "دقيقة", seconds: "ثانية",
    countdown: "العد التنازلي", today: "اليوم هو الموعد", past: "شكراً لمشاركتكم هذه اللحظة",
    programme: "البرنامج", route: "الطريق إلى المكان", calendar: "أضف إلى التقويم",
    rsvp: "تأكيد الحضور", name: "الاسم الكامل", yes: "سأحضر", no: "أعتذر عن الحضور",
    which: "ما المناسبات التي ستحضرونها؟", adults: "البالغون، بمن فيهم أنتم", children: "الأطفال",
    max: (n: number) => `الحد الأقصى للأشخاص: ${n}`, noChildren: "الحفل مخصص للبالغين.",
    alone: "الدعوة شخصية.",
    consent: "أوافق على إرسال ردي إلى أصحاب الدعوة وحذفه بعد المناسبة.", privacy: "الخصوصية",
    send: "إرسال الرد", sending: "جارٍ الإرسال", less: "أقل", more: "أكثر",
    thanksYes: "شكراً، تم تأكيد حضوركم.", thanksNo: "شكراً على ردكم. سنفتقدكم.",
    change: "تعديل الرد", preview: "معاينة", demoNote: "عرض تجريبي: لا يتم إرسال أي رد.",
    previewNote: "سيُفتح باب الردود بعد تفعيل الدعوة.", choose: "اختيار هذا النموذج",
    errors: {
      required: "اكتبوا الاسم.", consentRequired: "ضعوا علامة في الخانة لإرسال الرد.",
      chooseEvent: "اختاروا مناسبة واحدة على الأقل.", tooManyGuests: "عدد الأشخاص يتجاوز الحد المسموح.",
      attending: "حددوا ما إذا كنتم ستحضرون.", rateLimited: "محاولات كثيرة. أعيدوا المحاولة بعد دقائق.",
      rsvpClosed: "تم إغلاق باب الردود.", unknown: "تعذر الإرسال. تحققوا من الاتصال وأعيدوا المحاولة.",
    } as Record<string, string>,
  },
};
