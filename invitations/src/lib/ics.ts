import { eventTitle } from "@/templates/labels";
import type { EventData } from "@/templates/types";
import type { Lang } from "./dates";

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** RFC 5545 : lignes de 75 octets au plus, sans couper un caractère. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  const out: string[] = [];
  let current = "";
  let size = 0;
  for (const c of line) {
    const n = encoder.encode(c).length;
    if (size + n > (out.length ? 74 : 75)) { out.push(current); current = ""; size = 0; }
    current += c;
    size += n;
  }
  out.push(current);
  return out.join("\r\n ");
}

export function buildIcs({ event, names, lang, url, stamp }: {
  event: EventData; names: string; lang: Lang; url: string; stamp: Date;
}): string {
  const other = lang === "fr" ? "ar" : "fr";
  const location = [event.venue[lang] || event.venue[other], event.address].filter(Boolean).join(", ");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Invitations//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.id}@invitations`,
    `DTSTAMP:${stamp.toISOString().replace(/[-:]|\.\d{3}/g, "")}`,
    // Heure « flottante » (sans fuseau) : l'agenda affiche l'heure écrite sur
    // l'invitation, même si le téléphone ignore le retour du Maroc à GMT.
    `DTSTART:${event.date.replaceAll("-", "")}T${event.time.replace(":", "")}00`,
    `SUMMARY:${esc(`${eventTitle(event, lang)} – ${names}`)}`,
    ...(location ? [`LOCATION:${esc(location)}`] : []),
    `URL:${url}`,
    "END:VEVENT", "END:VCALENDAR",
  ].map(fold).join("\r\n") + "\r\n";
}
