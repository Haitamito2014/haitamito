/** Nom provisoire du site : le changer ici suffit. */
export const site = {
  nameFr: "Daawa",
  nameAr: "دعوة",
} as const;

export const TIME_ZONE = "Africa/Casablanca";

export const limits = {
  photoBytes: 8 * 1024 * 1024,
  musicBytes: 5 * 1024 * 1024,
  events: 6,
  guestsPerRsvp: 10,
  rsvpsPerInvitation: 3000,
} as const;
