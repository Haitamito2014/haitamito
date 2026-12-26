import { randomUUID } from "node:crypto";
import { addDays, moroccoDay, type Lang } from "@/lib/dates";
import type { CustomerInput, InvitationInput } from "@/lib/schema";
import { invitationSlug } from "@/lib/slug";
import { viewFromInput } from "@/lib/view";
import type { InvitationData } from "@/templates/types";
import { templateConfigs } from "@/templates/configs";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { InputError } from "./errors";
import { storage } from "./storage";
import { parseManageToken, signatureMatches } from "./tokens";
import { saveMusic, savePhoto } from "./uploads";

export const withEvents = {
  events: { orderBy: [{ sortOrder: "asc" }] },
} satisfies Prisma.InvitationInclude;
export type InvitationWithEvents = Prisma.InvitationGetPayload<{ include: typeof withEvents }>;

export interface Files { photo?: File | null; music?: File | null }

const lastDate = (input: InvitationInput) => input.events.map((e) => e.date).sort().at(-1)!;

function checkDates(input: InvitationInput, oldest: string) {
  const max = addDays(moroccoDay(), 3 * 365);
  input.events.forEach((e, i) => {
    if (e.date < oldest) throw new InputError(`events.${i}.date`, "datePast");
    if (e.date > max) throw new InputError(`events.${i}.date`, "dateTooFar");
  });
}

async function checkTemplate(id: string, current?: string) {
  if (id === current) return;
  const active = await db.template.findFirst({ where: { id, active: true } });
  if (!active || !templateConfigs[id]) throw new InputError("templateId", "templateUnavailable");
}

const scalar = (input: InvitationInput) => {
  const { events: _events, ...rest } = input;
  return { ...rest, lastEventDate: lastDate(input) };
};

async function saveFiles(id: string, files: Files) {
  const saved: string[] = [];
  try {
    const photoKey = files.photo?.size ? await savePhoto(id, files.photo) : undefined;
    if (photoKey) saved.push(photoKey);
    const musicKey = files.music?.size ? await saveMusic(id, files.music) : undefined;
    if (musicKey) saved.push(musicKey);
    return { photoKey, musicKey, saved };
  } catch (e) {
    await Promise.all(saved.map((k) => storage.delete(k)));
    throw e;
  }
}

export async function createDraft(input: InvitationInput, customer: CustomerInput, files: Files) {
  checkDates(input, moroccoDay());
  await checkTemplate(input.templateId);
  const id = randomUUID();
  const { photoKey, musicKey, saved } = await saveFiles(id, files);
  try {
    return await db.invitation.create({
      data: {
        ...scalar(input), id, photoKey, musicKey,
        musicTrack: musicKey ? null : input.musicTrack,
        slug: invitationSlug([input.name1Fr || input.name1Ar, input.name2Fr || input.name2Ar]),
        events: { create: input.events.map(({ id: _id, ...e }, sortOrder) => ({ ...e, sortOrder })) },
        customer: { create: { email: customer.email, phone: customer.phone || null, locale: customer.locale, consentAt: new Date() } },
        emails: { create: { kind: "DRAFT_CREATED" } },
      },
      include: withEvents,
    });
  } catch (e) {
    await Promise.all(saved.map((k) => storage.delete(k)));
    throw e;
  }
}

export async function updateInvitation(
  inv: InvitationWithEvents, input: InvitationInput, files: Files,
  remove: { photo?: boolean; music?: boolean } = {},
) {
  // Une date déjà enregistrée peut rester, même passée.
  checkDates(input, [moroccoDay(), ...inv.events.map((e) => e.date)].sort()[0]!);
  await checkTemplate(input.templateId, inv.templateId);
  const known = new Set(inv.events.map((e) => e.id));
  const kept = input.events.flatMap((e) => (e.id && known.has(e.id) ? [e.id] : []));
  if (new Set(kept).size !== kept.length) throw new InputError("events", "eventRequired");
  const { photoKey, musicKey, saved } = await saveFiles(inv.id, files);
  const obsolete: string[] = [];
  const dropMusic = Boolean(musicKey || remove.music || input.musicTrack);
  if (inv.photoKey && (photoKey || remove.photo)) obsolete.push(inv.photoKey);
  if (inv.musicKey && dropMusic) obsolete.push(inv.musicKey);
  try {
    await db.$transaction(async (tx) => {
      await tx.event.deleteMany({ where: { invitationId: inv.id, id: { notIn: kept } } });
      for (const [sortOrder, { id, ...e }] of input.events.entries()) {
        if (id && known.has(id)) await tx.event.update({ where: { id }, data: { ...e, sortOrder } });
        else await tx.event.create({ data: { ...e, sortOrder, invitationId: inv.id } });
      }
      await tx.invitation.update({
        where: { id: inv.id },
        data: {
          ...scalar(input),
          photoKey: photoKey ?? (remove.photo ? null : undefined),
          musicKey: musicKey ?? (dropMusic ? null : undefined),
          musicTrack: musicKey ? null : input.musicTrack,
        },
      });
    });
  } catch (e) {
    await Promise.all(saved.map((k) => storage.delete(k)));
    throw e;
  }
  await Promise.all(obsolete.map((k) => storage.delete(k)));
}

export async function findByToken(token: string): Promise<InvitationWithEvents | null> {
  const parsed = parseManageToken(token);
  if (!parsed) return null;
  const inv = await db.invitation.findUnique({ where: { id: parsed.id }, include: withEvents });
  return inv && signatureMatches(inv, parsed.signature) ? inv : null;
}

export async function findLive(slug: string): Promise<InvitationWithEvents | null> {
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) return null;
  return db.invitation.findFirst({ where: { slug, status: "ACTIVE" }, include: withEvents });
}

export function toInput(inv: InvitationWithEvents): InvitationInput {
  return {
    templateId: inv.templateId, locales: inv.locales as Lang[],
    name1Fr: inv.name1Fr, name1Ar: inv.name1Ar, name2Fr: inv.name2Fr, name2Ar: inv.name2Ar,
    messageFr: inv.messageFr, messageAr: inv.messageAr,
    musicTrack: inv.musicTrack as InvitationInput["musicTrack"],
    allowCompanions: inv.allowCompanions, maxGuests: inv.maxGuests, allowChildren: inv.allowChildren,
    rsvpPerEvent: inv.rsvpPerEvent,
    events: inv.events.map(({ id, type, titleFr, titleAr, date, time, venueFr, venueAr, address, mapsUrl }) =>
      ({ id, type, titleFr, titleAr, date, time, venueFr, venueAr, address, mapsUrl })),
  };
}

export function toView(inv: InvitationWithEvents): InvitationData {
  return {
    ...viewFromInput(toInput(inv)),
    photoUrl: inv.photoKey ? `/media/${inv.photoKey}` : null,
    ...(inv.musicKey ? { musicUrl: `/media/${inv.musicKey}` } : {}),
  };
}
