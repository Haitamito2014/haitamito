import { addDays, moroccoDay } from "@/lib/dates";
import type { InvitationInput } from "@/lib/schema";
import { viewFromInput } from "@/lib/view";
import type { InvitationData } from "./types";

type Demo = Pick<InvitationInput, "name1Fr" | "name1Ar" | "name2Fr" | "name2Ar" | "musicTrack">;
const couples: Record<string, Demo> = {
  zellige: { name1Fr: "Yasmine", name1Ar: "ياسمين", name2Fr: "Adam", name2Ar: "آدم", musicTrack: "riad" },
  "ivoire-or": { name1Fr: "Salma", name1Ar: "سلمى", name2Fr: "Youssef", name2Ar: "يوسف", musicTrack: "hijaz" },
  floral: { name1Fr: "Inès", name1Ar: "إيناس", name2Fr: "Mehdi", name2Ar: "مهدي", musicTrack: "riad" },
  "noir-blanc": { name1Fr: "Lina", name1Ar: "لينا", name2Fr: "Karim", name2Ar: "كريم", musicTrack: "fete" },
};

/** Personnes et lieux fictifs. Les dates restent toujours à venir. */
export function demoInput(templateId: string): InvitationInput {
  const day = addDays(moroccoDay(), 58);
  return {
    templateId, locales: ["fr", "ar"], ...(couples[templateId] ?? couples.zellige!),
    messageFr: "", messageAr: "",
    allowCompanions: true, maxGuests: 6, allowChildren: true, rsvpPerEvent: true,
    events: [
      { type: "WEDDING", titleFr: "", titleAr: "", date: addDays(day, 1), time: "20:00", venueFr: "Riad des Orangers", venueAr: "رياض أشجار البرتقال", address: "Médina, Marrakech", mapsUrl: "https://www.google.com/maps/search/?api=1&query=Marrakech" },
      { type: "HENNA", titleFr: "", titleAr: "", date: day, time: "17:30", venueFr: "Maison familiale", venueAr: "بيت العائلة", address: "Guéliz, Marrakech", mapsUrl: "https://www.google.com/maps/search/?api=1&query=Gueliz+Marrakech" },
    ].sort((a, b) => a.date.localeCompare(b.date)) as InvitationInput["events"],
  };
}

export function demoView(templateId: string): InvitationData {
  const view = viewFromInput(demoInput(templateId));
  const message = { fr: "Nous avons la joie de vous inviter à célébrer notre mariage.", ar: "يسعدنا دعوتكم لمشاركتنا فرحة زفافنا." };
  return { ...view, message };
}
