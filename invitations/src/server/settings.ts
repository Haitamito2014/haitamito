import { db, type Tx } from "./db";

export const settingDefaults = {
  priceCentimes: 5000,
  paymentInstructionsFr: "À COMPLÉTER dans l'admin : banque, titulaire, RIB, ou service de transfert d'argent.",
  paymentInstructionsAr: "يُستكمل من لوحة الإدارة: البنك، صاحب الحساب، رقم الحساب (RIB) أو خدمة تحويل الأموال.",
  retentionMonths: 6,
  draftRetentionDays: 30,
  orderExpiryDays: 14,
};
export type Settings = typeof settingDefaults;

export async function getSettings(client: Tx | typeof db = db): Promise<Settings> {
  const rows = await client.setting.findMany();
  const out: Record<string, string | number> = { ...settingDefaults };
  for (const { key, value } of rows) {
    if (!(key in settingDefaults)) continue;
    out[key] = typeof settingDefaults[key as keyof Settings] === "number" ? Number(value) : value;
  }
  return out as Settings;
}

export async function saveSettings(values: Partial<Settings>): Promise<void> {
  await db.$transaction(Object.entries(values).map(([key, value]) =>
    db.setting.upsert({ where: { key }, create: { key, value: String(value) }, update: { value: String(value) } })));
}
