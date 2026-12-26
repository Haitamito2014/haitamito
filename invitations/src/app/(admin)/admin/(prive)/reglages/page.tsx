import { formatMoney } from "@/lib/money";
import { requireAdmin } from "@/server/admin";
import { db } from "@/server/db";
import { getSettings } from "@/server/settings";
import { addOptionAction, saveSettingsAction, toggleOptionAction } from "../actions";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ etat?: string }> }) {
  await requireAdmin();
  const [s, options, { etat }] = await Promise.all([getSettings(), db.priceOption.findMany({ orderBy: { createdAt: "asc" } }), searchParams]);
  const price = (s.priceCentimes / 100).toFixed(2).replace(".", ",").replace(",00", "");
  const number = (name: "retentionMonths" | "draftRetentionDays" | "orderExpiryDays", label: string, min: number, max: number) => (
    <label className="grid gap-1.5">{label}<input className="field max-w-32" type="number" name={name} defaultValue={s[name]} min={min} max={max} required /></label>
  );
  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl mb-6">Réglages</h1>
      {etat === "ok" && <p role="status" className="mb-6 text-leaf font-semibold">Réglages enregistrés.</p>}
      {etat === "erreur" && <p role="alert" className="mb-6 text-danger font-semibold">Rien n&apos;a été enregistré : un champ est vide ou incorrect.</p>}
      <form action={saveSettingsAction} className="grid gap-6">
        <label className="grid gap-1.5">Prix d&apos;une invitation, en dirhams<input className="field max-w-32" name="price" defaultValue={price} inputMode="decimal" pattern="\d{1,6}([.,]\d{1,2})?" required /><span className="text-sm text-slate">Les commandes déjà créées gardent leur prix.</span></label>
        <label className="grid gap-1.5">Instructions de paiement, en français<textarea className="field" name="paymentInstructionsFr" rows={6} defaultValue={s.paymentInstructionsFr} required /></label>
        <label className="grid gap-1.5">Instructions de paiement, en arabe<textarea className="field" name="paymentInstructionsAr" rows={6} dir="rtl" lang="ar" defaultValue={s.paymentInstructionsAr} required /></label>
        {number("retentionMonths", "Suppression des données, en mois après le dernier événement", 1, 36)}
        {number("draftRetentionDays", "Suppression des brouillons non payés, en jours sans modification", 7, 365)}
        {number("orderExpiryDays", "Expiration d'une commande non payée, en jours", 1, 90)}
        <button className="btn justify-self-start">Enregistrer</button>
      </form>

      <h2 className="text-2xl mt-16">Options payantes</h2>
      <p className="mt-2 mb-6 text-slate">Une option activée est proposée au moment de commander. Le site l&apos;ajoute au total ; sa réalisation reste à ta charge.</p>
      <ul className="divide-y divide-rule border-y border-rule mb-8 empty:hidden">
        {options.map((o) => (
          <li key={o.id} className="flex items-center gap-4 py-3"><span className="flex-1">{o.labelFr} · <bdi>{o.labelAr}</bdi></span><span>{formatMoney(o.amount, "fr")}</span>
            <form action={toggleOptionAction}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="active" value={String(!o.active)} /><button className="btn btn-quiet">{o.active ? "Désactiver" : "Activer"}</button></form></li>
        ))}
      </ul>
      <form action={addOptionAction} className="grid gap-4">
        <label className="grid gap-1.5">Nom en français<input className="field" name="labelFr" maxLength={80} required /></label>
        <label className="grid gap-1.5">Nom en arabe<input className="field" name="labelAr" dir="rtl" lang="ar" maxLength={80} required /></label>
        <label className="grid gap-1.5">Prix, en dirhams<input className="field max-w-32" name="amount" inputMode="decimal" pattern="\d{1,6}([.,]\d{1,2})?" required /></label>
        <button className="btn btn-quiet justify-self-start">Ajouter l&apos;option</button>
      </form>
    </div>
  );
}
