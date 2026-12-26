import type { Lang } from "./dates";

export function formatMoney(centimes: number, lang: Lang): string {
  const n = centimes % 100 === 0 ? String(centimes / 100) : (centimes / 100).toFixed(2).replace(".", ",");
  return lang === "ar" ? `${n} درهم` : `${n}\u00a0DH`;
}

/** « 50 », « 49,90 » ou « 49.90 » → centimes ; null si invalide. */
export function parseMoney(input: string): number | null {
  const m = /^(\d{1,6})(?:[.,](\d{1,2}))?$/.exec(input.trim());
  return m ? Number(m[1]) * 100 + Number((m[2] ?? "0").padEnd(2, "0")) : null;
}
