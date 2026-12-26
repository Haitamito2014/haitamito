import { randomCode } from "@/lib/slug";
import { db, type Tx } from "./db";
import { getSettings } from "./settings";

export interface OrderItem { code: string; labelFr: string; labelAr: string; amount: number }

const OPEN = ["AWAITING_PAYMENT", "PAYMENT_DECLARED"] as const;

const audit = (tx: Tx, action: string, detail: string) => tx.auditLog.create({ data: { action, detail } });

export async function currentOrder(invitationId: string) {
  return db.order.findFirst({
    where: { invitationId, status: { in: [...OPEN, "PAID"] } }, orderBy: { createdAt: "desc" },
  });
}

/** Crée la commande au prix du moment, ou renvoie celle déjà ouverte. */
export async function openOrder(invitationId: string, optionIds: string[]) {
  return db.$transaction(async (tx) => {
    // Verrou : un double clic ne crée pas deux commandes.
    await tx.$queryRaw`SELECT "id" FROM "Invitation" WHERE "id" = ${invitationId} FOR UPDATE`;
    const inv = await tx.invitation.findUniqueOrThrow({ where: { id: invitationId } });
    const existing = await tx.order.findFirst({ where: { invitationId, status: { in: [...OPEN, "PAID"] } } });
    if (existing) return existing;
    const { priceCentimes } = await getSettings(tx);
    const options = await tx.priceOption.findMany({ where: { id: { in: optionIds }, active: true } });
    const items: OrderItem[] = [
      { code: "invitation", labelFr: "Invitation digitale", labelAr: "دعوة رقمية", amount: priceCentimes },
      ...options.map((o) => ({ code: o.id, labelFr: o.labelFr, labelAr: o.labelAr, amount: o.amount })),
    ];
    const order = await tx.order.create({
      data: {
        reference: `INV-${randomCode(6).toUpperCase()}`,
        amount: items.reduce((n, i) => n + i.amount, 0),
        items: items as object[], templateId: inv.templateId, invitationId,
      },
    });
    await tx.emailOutbox.create({ data: { kind: "PAYMENT_INSTRUCTIONS", invitationId } });
    return order;
  });
}

/** Le client signale son virement. Ne donne aucun droit : l'admin décide. */
export async function declarePayment(invitationId: string): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { invitationId, status: "AWAITING_PAYMENT" }, data: { status: "PAYMENT_DECLARED", declaredAt: new Date() },
    });
    if (count > 0) await tx.emailOutbox.create({ data: { kind: "ADMIN_PAYMENT_DECLARED", invitationId } });
    return count > 0;
  });
}

export type ConfirmResult = "activated" | "already-paid" | "refused";

/**
 * Seul point d'activation, commun à tous les moyens de paiement.
 * Rejouable : une deuxième confirmation ne fait rien.
 */
export async function confirmPayment(
  orderId: string, payment: { provider: string; externalRef?: string; amount?: number; currency?: string },
): Promise<ConfirmResult> {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) return "refused";
    if (order.status === "PAID") return "already-paid";
    if (!order.invitationId || order.status === "CANCELLED") return "refused";
    if (payment.amount !== undefined && payment.amount !== order.amount) return "refused";
    if (payment.currency !== undefined && payment.currency !== order.currency) return "refused";

    const now = new Date();
    const { count } = await tx.order.updateMany({
      where: { id: orderId, status: { in: [...OPEN, "EXPIRED"] } }, data: { status: "PAID", paidAt: now },
    });
    if (count === 0) return "already-paid";
    await tx.payment.create({
      data: {
        orderId, provider: payment.provider, externalRef: payment.externalRef,
        amount: order.amount, status: "CONFIRMED", confirmedAt: now,
      },
    });
    // Une invitation suspendue par l'admin le reste.
    await tx.invitation.updateMany({
      where: { id: order.invitationId, status: "DRAFT" }, data: { status: "ACTIVE", activatedAt: now },
    });
    await tx.emailOutbox.create({ data: { kind: "INVITATION_ACTIVATED", invitationId: order.invitationId } });
    await audit(tx, "payment.confirmed", `${order.reference} (${payment.provider})`);
    return "activated";
  });
}

export async function cancelOrder(orderId: string): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({ where: { id: orderId, status: { in: [...OPEN, "EXPIRED"] } }, data: { status: "CANCELLED" } });
    if (count) await audit(tx, "order.cancelled", orderId);
    return count > 0;
  });
}

export async function setSuspended(invitationId: string, suspended: boolean): Promise<void> {
  await db.$transaction(async (tx) => {
    const { count } = await tx.invitation.updateMany({
      where: { id: invitationId, status: suspended ? "ACTIVE" : "SUSPENDED" },
      data: { status: suspended ? "SUSPENDED" : "ACTIVE" },
    });
    if (count) await audit(tx, suspended ? "invitation.suspended" : "invitation.restored", invitationId);
  });
}
