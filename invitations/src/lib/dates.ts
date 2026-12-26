import { TIME_ZONE } from "@/config/site";

// Tables écrites à la main : Node et les téléphones n'ont pas toujours les mêmes
// données ICU, ce qui ferait diverger le rendu serveur et le rendu client.
const MONTHS = {
  fr: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
  ar: ["يناير", "فبراير", "مارس", "أبريل", "ماي", "يونيو", "يوليوز", "غشت", "شتنبر", "أكتوبر", "نونبر", "دجنبر"],
};
const DAYS = {
  fr: ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"],
  ar: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
};
export type Lang = "fr" | "ar";

export function dateParts(date: string, lang: Lang) {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const valid = Boolean(y && m && d);
  return {
    day: valid ? String(d) : "",
    month: valid ? (MONTHS[lang][m - 1] ?? "") : "",
    year: valid ? String(y) : "",
    weekday: valid ? (DAYS[lang][new Date(Date.UTC(y, m - 1, d)).getUTCDay()] ?? "") : "",
  };
}

export function formatDate(date: string, lang: Lang): string {
  const p = dateParts(date, lang);
  if (!p.day) return "";
  return `${p.weekday} ${p.day === "1" && lang === "fr" ? "1er" : p.day} ${p.month} ${p.year}`;
}

export function formatTime(time: string, lang: Lang): string {
  const [h, m] = time.split(":");
  if (!h) return "";
  return lang === "fr" ? `${h}h${m}` : `${h}:${m}`;
}

const partsFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});

function wallClock(at: Date): number {
  const p = Object.fromEntries(partsFormatter.formatToParts(at).map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!, p.second!);
}

/**
 * Heure murale marocaine → instant UTC (ms).
 * À appeler côté serveur : le Maroc est à GMT toute l'année depuis le
 * 20/09/2026 et les téléphones non mis à jour appliquent encore GMT+1.
 */
export function moroccoToEpoch(date: string, time: string): number {
  const naive = Date.parse(`${date}T${time}:00Z`);
  if (Number.isNaN(naive)) return Number.NaN;
  let guess = naive - (wallClock(new Date(naive)) - naive);
  guess = naive - (wallClock(new Date(guess)) - guess);
  return guess;
}

/** Jour marocain (AAAA-MM-JJ) d'un instant. */
export function moroccoDay(at: Date = new Date()): string {
  return new Date(wallClock(at)).toISOString().slice(0, 10);
}

export function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}

/** Retire n mois, en bornant au dernier jour du mois (31 août − 6 → 28/29 février). */
export function subtractMonths(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  const last = new Date(Date.UTC(y, m - n, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 - n, Math.min(d, last))).toISOString().slice(0, 10);
}
