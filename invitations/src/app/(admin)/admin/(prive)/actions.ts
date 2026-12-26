"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseMoney } from "@/lib/money";
import { logout, requireAdmin } from "@/server/admin";
import { db } from "@/server/db";
import { cancelOrder, confirmPayment, setSuspended } from "@/server/orders";
import { saveSettings } from "@/server/settings";

const id = (form: FormData) => String(form.get("id") ?? "");

export async function logoutAction() {
  await logout();
  redirect("/admin/connexion");
}

export async function validatePaymentAction(form: FormData) {
  await requireAdmin();
  await confirmPayment(id(form), { provider: "manual" });
  revalidatePath("/admin", "layout");
}

export async function cancelOrderAction(form: FormData) {
  await requireAdmin();
  await cancelOrder(id(form));
  revalidatePath("/admin", "layout");
}

export async function suspendAction(form: FormData) {
  await requireAdmin();
  await setSuspended(id(form), form.get("suspend") === "true");
  revalidatePath("/admin", "layout");
}

export async function toggleTemplateAction(form: FormData) {
  await requireAdmin();
  await db.template.update({ where: { id: id(form) }, data: { active: form.get("active") === "true" } });
  revalidatePath("/admin/modeles");
}

export async function saveSettingsAction(form: FormData) {
  await requireAdmin();
  const price = parseMoney(String(form.get("price") ?? ""));
  const whole = (name: string, min: number, max: number) => {
    const n = Number(form.get(name));
    return Number.isInteger(n) && n >= min && n <= max ? n : null;
  };
  const retentionMonths = whole("retentionMonths", 1, 36);
  const draftRetentionDays = whole("draftRetentionDays", 7, 365);
  const orderExpiryDays = whole("orderExpiryDays", 1, 90);
  const fr = String(form.get("paymentInstructionsFr") ?? "").trim().slice(0, 2000);
  const ar = String(form.get("paymentInstructionsAr") ?? "").trim().slice(0, 2000);
  if (price === null || price === 0 || retentionMonths === null || draftRetentionDays === null || orderExpiryDays === null || !fr || !ar) {
    redirect("/admin/reglages?etat=erreur");
  }
  await saveSettings({ priceCentimes: price, retentionMonths, draftRetentionDays, orderExpiryDays, paymentInstructionsFr: fr, paymentInstructionsAr: ar });
  await db.auditLog.create({ data: { action: "settings.saved", detail: `prix ${price}, conservation ${retentionMonths} mois` } });
  redirect("/admin/reglages?etat=ok");
}

export async function addOptionAction(form: FormData) {
  await requireAdmin();
  const amount = parseMoney(String(form.get("amount") ?? ""));
  const labelFr = String(form.get("labelFr") ?? "").trim().slice(0, 80);
  const labelAr = String(form.get("labelAr") ?? "").trim().slice(0, 80);
  if (amount === null || !labelFr || !labelAr) redirect("/admin/reglages?etat=erreur");
  await db.priceOption.create({ data: { amount, labelFr, labelAr } });
  redirect("/admin/reglages?etat=ok");
}

export async function toggleOptionAction(form: FormData) {
  await requireAdmin();
  await db.priceOption.update({ where: { id: id(form) }, data: { active: form.get("active") === "true" } });
  revalidatePath("/admin/reglages");
}
