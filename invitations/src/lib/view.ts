import { musicTracks } from "@/config/music";
import type { InvitationData } from "@/templates/types";
import { moroccoToEpoch } from "./dates";
import type { InvitationInput } from "./schema";

export function mapsLink(e: { mapsUrl: string; venueFr: string; venueAr: string; address: string }): string {
  if (e.mapsUrl) return e.mapsUrl;
  const query = [e.venueFr || e.venueAr, e.address].filter(Boolean).join(", ");
  return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : "";
}

export function viewFromInput(input: InvitationInput): InvitationData {
  return {
    templateId: input.templateId,
    locales: input.locales.length ? input.locales : ["fr"],
    name1: { fr: input.name1Fr, ar: input.name1Ar },
    name2: { fr: input.name2Fr, ar: input.name2Ar },
    message: { fr: input.messageFr, ar: input.messageAr },
    photoUrl: null,
    musicUrl: musicTracks.find((t) => t.id === input.musicTrack)?.file ?? null,
    events: input.events.map((e, i) => ({
      id: e.id ?? `new-${i}`, type: e.type, title: { fr: e.titleFr, ar: e.titleAr },
      date: e.date, time: e.time, epoch: moroccoToEpoch(e.date, e.time),
      venue: { fr: e.venueFr, ar: e.venueAr }, address: e.address, mapsUrl: mapsLink(e),
    })),
    rsvp: {
      companions: input.allowCompanions, maxGuests: input.maxGuests,
      children: input.allowChildren, perEvent: input.rsvpPerEvent,
    },
  };
}
