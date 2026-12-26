import { requireAdmin } from "@/server/admin";
import { db } from "@/server/db";
import { templateConfigs } from "@/templates/configs";
import { toggleTemplateAction } from "../actions";

export default async function TemplatesPage() {
  await requireAdmin();
  const [rows, uses] = await Promise.all([
    db.template.findMany({ orderBy: { sortOrder: "asc" } }),
    db.order.groupBy({ by: ["templateId"], where: { status: "PAID" }, _count: true }),
  ]);
  return (
    <>
      <h1 className="text-3xl">Modèles</h1>
      <p className="mt-3 mb-8 text-slate">Un modèle retiré disparaît de la galerie. Les invitations qui l&apos;utilisent continuent de fonctionner.</p>
      <ul className="divide-y divide-rule border-y border-rule">
        {rows.map((r) => {
          const c = templateConfigs[r.id];
          return (
            <li key={r.id} className="flex items-center gap-5 py-4">
              {c && <img src={`/previews/${r.id}-fr.webp`} alt="" className="w-14 h-20 object-cover object-top rounded border border-rule" />}
              <div className="flex-1"><strong>{c?.name.fr ?? r.id}</strong><p className="text-slate">{r.active ? "Visible" : "Retiré"}, {uses.find((u) => u.templateId === r.id)?._count ?? 0} vente(s)</p></div>
              <form action={toggleTemplateAction}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="active" value={String(!r.active)} />
                <button className="btn btn-quiet" aria-label={`${r.active ? "Retirer" : "Activer"} ${c?.name.fr ?? r.id}`}>{r.active ? "Retirer" : "Activer"}</button></form>
            </li>
          );
        })}
      </ul>
    </>
  );
}
