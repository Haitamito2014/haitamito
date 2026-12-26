import { limits } from "@/config/site";
import { formatDate } from "@/lib/dates";
import type { RsvpInput } from "@/lib/schema";
import { eventTitle } from "@/templates/labels";
import { db } from "./db";
import { InputError } from "./errors";
import type { InvitationWithEvents } from "./invitations";

/** Enregistre la réponse, ou la remplace si l'invité renvoie son identifiant. */
export async function saveRsvp(inv: InvitationWithEvents, input: RsvpInput): Promise<string> {
  const all = inv.events.map((e) => e.id);
  const perEvent = inv.rsvpPerEvent && all.length > 1;
  let eventIds: string[] = [];
  if (input.attending) {
    eventIds = perEvent ? [...new Set(input.eventIds)].filter((id) => all.includes(id)) : all;
    if (eventIds.length === 0) throw new InputError("eventIds", "chooseEvent");
  }
  const adults = input.attending ? (inv.allowCompanions ? input.adults : 1) : 0;
  const children = input.attending && inv.allowChildren && inv.allowCompanions ? input.children : 0;
  if (adults + children > (inv.allowCompanions ? inv.maxGuests : 1)) throw new InputError("adults", "tooManyGuests");

  const data = { name: input.name, attending: input.attending, adults, children };
  const events = eventIds.map((eventId) => ({ eventId }));
  return db.$transaction(async (tx) => {
    if (input.id) {
      const existing = await tx.rsvp.findFirst({ where: { id: input.id, invitationId: inv.id } });
      if (existing) {
        await tx.rsvp.update({ where: { id: existing.id }, data: { ...data, events: { deleteMany: {}, create: events } } });
        return existing.id;
      }
    }
    if ((await tx.rsvp.count({ where: { invitationId: inv.id } })) >= limits.rsvpsPerInvitation) {
      throw new InputError("name", "rsvpClosed");
    }
    const created = await tx.rsvp.create({
      data: { ...data, invitationId: inv.id, consentAt: new Date(), events: { create: events } },
    });
    return created.id;
  });
}

export async function listRsvps(invitationId: string) {
  return db.rsvp.findMany({ where: { invitationId }, include: { events: true }, orderBy: { createdAt: "desc" } });
}
export type RsvpRow = Awaited<ReturnType<typeof listRsvps>>[number];

export function totals(rows: RsvpRow[], eventIds: string[]) {
  const yes = rows.filter((r) => r.attending);
  const people = (list: RsvpRow[]) => list.reduce((n, r) => n + r.adults + r.children, 0);
  return {
    people: people(yes),
    adults: yes.reduce((n, r) => n + r.adults, 0),
    children: yes.reduce((n, r) => n + r.children, 0),
    accepted: yes.length,
    declined: rows.length - yes.length,
    perEvent: Object.fromEntries(eventIds.map((id) => [id, people(yes.filter((r) => r.events.some((e) => e.eventId === id)))])),
  };
}

/** Protège des formules de tableur et échappe les guillemets. */
export function csvCell(value: string | number): string {
  let s = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replaceAll('"', '""')}"`;
}

export function toCsv(inv: InvitationWithEvents, rows: RsvpRow[], lang: "fr" | "ar"): string {
  const h = lang === "fr"
    ? ["Nom", "Présent", "Adultes", "Enfants", "Total", "Reçue le (UTC)"]
    : ["الاسم", "الحضور", "البالغون", "الأطفال", "المجموع", "تاريخ الرد (UTC)"];
  const yes = lang === "fr" ? "oui" : "نعم";
  const no = lang === "fr" ? "non" : "لا";
  const lines: (string | number)[][] = [[
    ...h.slice(0, 5),
    ...inv.events.map((e) => `${eventTitle({ type: e.type, title: { fr: e.titleFr, ar: e.titleAr } }, lang)} (${formatDate(e.date, lang)})`),
    h[5]!,
  ]];
  for (const r of rows) {
    lines.push([
      r.name, r.attending ? yes : no, r.adults, r.children, r.adults + r.children,
      ...inv.events.map((e) => (r.events.some((x) => x.eventId === e.id) ? yes : no)),
      r.createdAt.toISOString().slice(0, 16).replace("T", " "),
    ]);
  }
  // BOM + point-virgule : ouverture directe dans Excel en français.
  return `\ufeff${lines.map((l) => l.map(csvCell).join(";")).join("\r\n")}\r\n`;
}
