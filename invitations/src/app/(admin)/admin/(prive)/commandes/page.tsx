import Link from "next/link";
import type { OrderStatus } from "@/generated/prisma/client";
import { formatMoney } from "@/lib/money";
import { requireAdmin } from "@/server/admin";
import { db } from "@/server/db";
import { cancelOrderAction, suspendAction, validatePaymentAction } from "../actions";

const labels: Record<OrderStatus, string> = {
  PAYMENT_DECLARED: "Paiement déclaré", AWAITING_PAYMENT: "En attente", PAID: "Payée", CANCELLED: "Annulée", EXPIRED: "Expirée",
};
const PAGE = 50;
const when = (d: Date) => new Intl.DateTimeFormat("fr-FR", { timeZone: "Africa/Casablanca", dateStyle: "short", timeStyle: "short" }).format(d);

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ statut?: string; q?: string; page?: string }> }) {
  await requireAdmin();
  const { statut, q = "", page } = await searchParams;
  const status = statut && statut in labels ? (statut as OrderStatus) : undefined;
  const n = Math.max(1, Number(page) || 1);
  const search = q.trim().slice(0, 100);
  // Sans filtre, les paiements à vérifier passent en tête, du plus ancien au plus récent.
  const plain = !status && !search;
  const where = {
    status: status ?? (plain ? { not: "PAYMENT_DECLARED" as const } : undefined),
    ...(search ? { OR: [
      { reference: { contains: search, mode: "insensitive" as const } },
      { invitation: { customer: { email: { contains: search, mode: "insensitive" as const } } } },
    ] } : {}),
  };
  const include = { invitation: { include: { customer: true } } };
  const [toCheck, list, total] = await Promise.all([
    plain && n === 1 ? db.order.findMany({ where: { status: "PAYMENT_DECLARED" }, include, orderBy: { declaredAt: "asc" } }) : [],
    db.order.findMany({
      where, include, orderBy: { createdAt: "desc" }, skip: (n - 1) * PAGE, take: PAGE,
    }),
    db.order.count({ where }),
  ]);
  const orders = [...toCheck, ...list];
  const href = (p: Record<string, string>) => `/admin/commandes?${new URLSearchParams({ ...(status ? { statut: status } : {}), ...(search ? { q: search } : {}), ...p })}`;
  return (
    <>
      <h1 className="text-3xl mb-6">Commandes</h1>
      <form className="flex flex-wrap gap-3 mb-8" role="search">
        <input className="field max-w-72" name="q" defaultValue={search} placeholder="Référence ou e-mail" aria-label="Référence ou e-mail" />
        <select className="field max-w-56" name="statut" defaultValue={status ?? ""} aria-label="Statut"><option value="">Tous les statuts</option>{Object.entries(labels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <button className="btn btn-quiet">Filtrer</button>
      </form>
      {orders.length === 0 && <p>Aucune commande ne correspond.</p>}
      <ul className="grid gap-4">
        {orders.map((o) => {
          const inv = o.invitation;
          const open = o.status !== "PAID" && o.status !== "CANCELLED" && inv;
          return (
            <li key={o.id} data-testid={`order-${o.reference}`} className={`rounded-xl border p-5 flex flex-wrap items-center gap-x-8 gap-y-4 ${o.status === "PAYMENT_DECLARED" ? "border-2 border-saffron" : "border-rule"}`}>
              <div className="min-w-40"><strong className="text-lg">{o.reference}</strong><p>{labels[o.status]}</p></div>
              <p className="font-display text-2xl">{formatMoney(o.amount, "fr")}</p>
              <div className="flex-1 min-w-56 text-[.9375rem]">
                {inv ? <><p><bdi>{[inv.name1Fr || inv.name1Ar, inv.name2Fr || inv.name2Ar].filter(Boolean).join(" & ")}</bdi></p><p className="text-slate break-all">{inv.customer.email} {inv.customer.phone}</p></> : <p className="text-slate">Données supprimées</p>}
                <p className="text-slate">{o.paidAt ? `Payée le ${when(o.paidAt)}` : o.declaredAt ? `Déclarée le ${when(o.declaredAt)}` : `Créée le ${when(o.createdAt)}`}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                {open && <form action={validatePaymentAction}><input type="hidden" name="id" value={o.id} /><button className="btn">Valider le paiement</button></form>}
                {open && <form action={cancelOrderAction}><input type="hidden" name="id" value={o.id} /><button className="btn btn-quiet">Annuler</button></form>}
                {o.status === "PAID" && inv && <>
                  {inv.status === "ACTIVE" && <a className="btn btn-quiet" href={`/i/${inv.slug}`} target="_blank">Ouvrir</a>}
                  <form action={suspendAction}><input type="hidden" name="id" value={inv.id} /><input type="hidden" name="suspend" value={String(inv.status === "ACTIVE")} /><button className="btn btn-quiet">{inv.status === "ACTIVE" ? "Suspendre" : "Rétablir"}</button></form>
                </>}
              </div>
            </li>
          );
        })}
      </ul>
      <nav className="mt-8 flex gap-6">
        {n > 1 && <Link className="link" href={href({ page: String(n - 1) })}>Page précédente</Link>}
        {n * PAGE < total && <Link className="link" href={href({ page: String(n + 1) })}>Page suivante</Link>}
      </nav>
    </>
  );
}
