/** Bibliothèque musicale. Licences : voir LICENSES-ASSETS.md. */
export const musicTracks = [
  { id: "riad", file: "/music/riad.mp3", titleFr: "Riad, doux et lumineux", titleAr: "رياض، هادئ ومشرق" },
  { id: "hijaz", file: "/music/hijaz.mp3", titleFr: "Hijaz, solennel", titleAr: "حجاز، وقور" },
  { id: "fete", file: "/music/fete.mp3", titleFr: "Fête, rythmé", titleAr: "فرح، إيقاعي" },
] as const;

export type MusicTrackId = (typeof musicTracks)[number]["id"];
export const musicTrackIds = musicTracks.map((t) => t.id) as [MusicTrackId, ...MusicTrackId[]];
