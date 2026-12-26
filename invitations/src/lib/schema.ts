import { z } from "zod";
import { limits } from "@/config/site";
import { musicTrackIds } from "@/config/music";

export const eventTypes = ["KHOTBA", "HENNA", "WEDDING", "AQIQA", "BIRTHDAY", "FTOUR", "OTHER"] as const;
export type EventTypeId = (typeof eventTypes)[number];

const text = (max: number) => z.string().trim().max(max, "tooLong");

export function isMapsUrl(value: string): boolean {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password) return false;
    if (u.hostname === "maps.app.goo.gl") return true;
    if (u.hostname === "goo.gl") return u.pathname.startsWith("/maps");
    if (/^maps\.google\.(com|co\.ma|fr)$/.test(u.hostname)) return true;
    return /^(www\.)?google\.(com|co\.ma|fr)$/.test(u.hostname) && u.pathname.startsWith("/maps");
  } catch {
    return false;
  }
}

function realDate(v: string) {
  const d = new Date(`${v}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
}

export const eventSchema = z.object({
  id: z.uuid().optional(),
  type: z.enum(eventTypes),
  titleFr: text(80), titleAr: text(80),
  date: z.string().min(1, "required").refine((v) => !v || realDate(v), "dateInvalid"),
  time: z.string().min(1, "required").refine((v) => !v || /^([01]\d|2[0-3]):[0-5]\d$/.test(v), "timeInvalid"),
  venueFr: text(120), venueAr: text(120),
  address: text(200),
  mapsUrl: text(500).refine((v) => v === "" || isMapsUrl(v), "mapsInvalid"),
});

export const invitationSchema = z.object({
  templateId: z.string().regex(/^[a-z0-9-]{1,40}$/),
  locales: z.array(z.enum(["fr", "ar"])).min(1, "localeRequired").max(2)
    .refine((l) => new Set(l).size === l.length, "localeRequired"),
  name1Fr: text(60), name1Ar: text(60), name2Fr: text(60), name2Ar: text(60),
  messageFr: text(600), messageAr: text(600),
  musicTrack: z.enum(musicTrackIds).nullable(),
  allowCompanions: z.boolean(),
  maxGuests: z.number().int().min(1).max(limits.guestsPerRsvp),
  allowChildren: z.boolean(),
  rsvpPerEvent: z.boolean(),
  events: z.array(eventSchema).min(1, "eventRequired").max(limits.events),
}).superRefine((v, ctx) => {
  const need = (path: (string | number)[], ok: boolean) => {
    if (!ok) ctx.addIssue({ code: "custom", path, message: "required" });
  };
  if (v.locales.includes("fr")) need(["name1Fr"], v.name1Fr !== "");
  if (v.locales.includes("ar")) need(["name1Ar"], v.name1Ar !== "");
  v.events.forEach((e, i) => {
    const field = v.locales[0] === "ar" ? "venueAr" : "venueFr";
    need(["events", i, field], e.venueFr !== "" || e.venueAr !== "");
    if (e.type === "OTHER") {
      const title = v.locales[0] === "ar" ? "titleAr" : "titleFr";
      need(["events", i, title], e.titleFr !== "" || e.titleAr !== "");
    }
  });
});
export type InvitationInput = z.infer<typeof invitationSchema>;

export const customerSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, "required").pipe(z.email("emailInvalid").max(254)),
  phone: text(30).refine((v) => v === "" || /^\+?[\d\s().-]{8,30}$/.test(v), "phoneInvalid"),
  locale: z.enum(["fr", "ar"]),
  consent: z.literal(true, "consentRequired"),
});
export type CustomerInput = z.infer<typeof customerSchema>;

export const rsvpSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(2, "required").max(80, "tooLong"),
  attending: z.boolean(),
  adults: z.number().int().min(1).max(limits.guestsPerRsvp),
  children: z.number().int().min(0).max(limits.guestsPerRsvp),
  eventIds: z.array(z.uuid()).max(limits.events),
  consent: z.literal(true, "consentRequired"),
});
export type RsvpInput = z.infer<typeof rsvpSchema>;

/** Erreurs à plat : { "events.0.date": "required" }. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[issue.path.join(".")] ??= issue.message;
  return out;
}
