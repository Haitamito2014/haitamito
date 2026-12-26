import { addDays, moroccoDay, subtractMonths } from "@/lib/dates";
import { db } from "./db";
import { getSettings } from "./settings";
import { storage } from "./storage";

/** Efface l'invitation, les réponses, les fichiers et le client. La vente reste, anonyme. */
export async function purgeInvitation(id: string): Promise<void> {
  const inv = await db.invitation.findUnique({ where: { id } });
  if (!inv) return;
  // Fichiers d'abord : en cas d'échec, la ligne reste et la purge est retentée.
  for (const key of [inv.photoKey, inv.musicKey]) if (key) await storage.delete(key);
  await db.$transaction(async (tx) => {
    await tx.order.updateMany({
      where: { invitationId: id, status: { in: ["AWAITING_PAYMENT", "PAYMENT_DECLARED"] } }, data: { status: "EXPIRED" },
    });
    await tx.invitation.delete({ where: { id } });
    await tx.customer.deleteMany({ where: { id: inv.customerId, invitations: { none: {} } } });
  });
}

export async function runMaintenance(now = new Date()) {
  const s = await getSettings();
  const today = moroccoDay(now);
  const day = 86_400_000;

  const expired = await db.order.updateMany({
    // Un paiement déclaré n'expire pas : il attend une décision de l'admin.
    where: { status: "AWAITING_PAYMENT", createdAt: { lt: new Date(now.getTime() - s.orderExpiryDays * day) } },
    data: { status: "EXPIRED" },
  });
  const due = await db.invitation.findMany({
    where: {
      OR: [
        { status: { not: "DRAFT" }, lastEventDate: { lt: subtractMonths(today, s.retentionMonths) } },
        {
          status: "DRAFT", updatedAt: { lt: new Date(now.getTime() - s.draftRetentionDays * day) },
          orders: { none: { status: "PAYMENT_DECLARED" } },
        },
        // Garde-fou : même un paiement déclaré jamais traité finit par être purgé.
        { status: "DRAFT", lastEventDate: { lt: subtractMonths(today, s.retentionMonths) } },
      ],
    },
    select: { id: true },
  });
  let purged = 0;
  for (const { id } of due) {
    try {
      await purgeInvitation(id);
      purged++;
    } catch (e) {
      console.error("purge impossible", id, e);
    }
  }
  await db.rateLimit.deleteMany({ where: { windowStart: { lt: new Date(now.getTime() - 2 * day) } } });
  await db.adminSession.deleteMany({ where: { expiresAt: { lt: now } } });
  await db.auditLog.deleteMany({ where: { createdAt: { lt: new Date(`${addDays(today, -730)}T00:00:00Z`) } } });
  return { expired: expired.count, purged };
}
