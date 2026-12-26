import Link from "next/link";
import { SalesChart } from "@/components/SalesChart";
import { formatMoney } from "@/lib/money";
import { requireAdmin } from "@/server/admin";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { salesStats } from "@/server/stats";

export default async function Dashboard() {
  await requireAdmin();
  const [s, failed, waiting] = await Promise.all([
    salesStats(30), db.emailOutbox.count({ where: { status: "FAILED" } }), db.emailOutbox.count({ where: { status: "PENDING" } }),
  ]);
  return (
    <>
      <h1 className="text-3xl">Tableau de bord</h1>
      {s.toCheck > 0 && <p className="mt-6 text-lg"><Link href="/admin/commandes" className="link font-semibold">{s.toCheck} paiement{s.toCheck > 1 ? "s" : ""} à vérifier</Link></p>}
      {!env.smtp && <p className="mt-4 text-danger font-semibold">SMTP non configuré : {waiting} e-mail(s) en attente. Les clients ne reçoivent rien.</p>}
      {failed > 0 && <p className="mt-4 text-danger font-semibold">{failed} e-mail(s) en échec définitif. Vérifiez la configuration SMTP.</p>}
      <div className="mt-8 flex flex-wrap gap-x-14 gap-y-5">
        <p><strong className="block font-display text-5xl" data-testid="revenue">{formatMoney(s.periodAmount, "fr")}</strong>sur 30 jours, {s.periodCount} vente{s.periodCount > 1 ? "s" : ""}</p>
        <p className="self-end"><strong className="block text-2xl">{formatMoney(s.totalAmount, "fr")}</strong>depuis le début, {s.totalCount} vente{s.totalCount > 1 ? "s" : ""}</p>
      </div>
      <h2 className="text-xl mt-12 mb-8">Chiffre d&apos;affaires par jour</h2>
      <SalesChart days={s.byDay} />
    </>
  );
}
