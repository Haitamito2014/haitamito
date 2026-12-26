import { db } from "@/server/db";
import { confirmPayment } from "@/server/orders";
import { getProvider } from "@/server/payments";
import { bodyTooLarge } from "@/server/request";

/** Notification serveur à serveur : seule voie d'activation d'un paiement en ligne. */
export async function POST(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const provider = getProvider((await params).provider);
  if (!provider?.verifyNotification || !provider.acknowledge) return new Response("Indisponible", { status: provider ? 503 : 404 });
  if (!provider.isEnabled()) return new Response("Indisponible", { status: 503 });
  if (bodyTooLarge(req, 50_000)) return new Response("Trop volumineux", { status: 413 });

  const fields: Record<string, string> = {};
  try {
    for (const [k, v] of await req.formData()) if (typeof v === "string") fields[k] = v;
  } catch {
    return new Response("Format invalide", { status: 400 });
  }
  let n;
  try {
    n = await provider.verifyNotification(fields);
  } catch {
    // Ne pas journaliser les champs reçus : ils peuvent être sensibles.
    console.warn(`Notification ${provider.id} refusée : signature invalide`);
    return new Response("Signature invalide", { status: 400 });
  }
  if (!n.approved) return new Response(provider.acknowledge(false));
  const order = await db.order.findUnique({ where: { reference: n.orderReference } });
  const result = order
    ? await confirmPayment(order.id, { provider: provider.id, externalRef: n.externalRef, amount: n.amount, currency: n.currency })
    : "refused";
  return new Response(provider.acknowledge(result !== "refused"));
}
