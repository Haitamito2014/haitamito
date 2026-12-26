import { randomInt } from "node:crypto";

const AR: Record<string, string> = {
  ا: "a", أ: "a", إ: "i", آ: "a", ب: "b", ت: "t", ث: "th", ج: "j", ح: "h", خ: "kh", د: "d", ذ: "d", ر: "r",
  ز: "z", س: "s", ش: "ch", ص: "s", ض: "d", ط: "t", ظ: "d", ع: "a", غ: "gh", ف: "f", ق: "q", ك: "k", ل: "l",
  م: "m", ن: "n", ه: "h", ة: "a", و: "ou", ي: "i", ى: "a", ء: "", ئ: "i", ؤ: "ou",
};
// Sans 0/o, 1/l/i : le lien peut être recopié à la main.
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function slugify(input: string): string {
  return [...input].map((c) => AR[c] ?? c).join("")
    .normalize("NFD").replace(/[\u0300-\u036f\u064b-\u065f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
}

export function randomCode(length: number, alphabet = ALPHABET): string {
  return Array.from({ length }, () => alphabet[randomInt(alphabet.length)]).join("");
}

export function invitationSlug(names: string[]): string {
  const base = slugify(names.filter(Boolean).join(" ")) || "invitation";
  return `${base}-${randomCode(6)}`;
}
