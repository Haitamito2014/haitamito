import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { AutoRefresh, CopyLink } from "@/components/ManageClient";
import { Link } from "@/i18n/routing";
import type { Lang } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { findByToken, toView } from "@/server/invitations";
import { currentOrder, type OrderItem } from "@/server/orders";
import { enabledProviders } from "@/server/payments";
import { listRsvps, totals } from "@/server/rsvps";
import { getSettings } from "@/server/settings";
import { eventTitle } from "@/templates/labels";
import { declareAction, deleteRsvpAction, orderAction, rotateLinkAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function ManagePage({ params, searchParams }: {
  params: Promise<{ token: string }>; searchParams: Promise<{ ok?: string }>;
}) {
  const { token } = await params;
  const inv = await findByToken(token);
  if (!inv) notFound();
  const [t, locale, { ok }, order, settings, options, rsvps] = await Promise.all([
    getTranslations("manage"), getLocale(), searchParams, currentOrder(inv.id), getSettings(),
    db.priceOption.findMany({ where: { active: true }, orderBy: { createdAt: "asc" } }), listRsvps(inv.id),
  ]);
  const lang = locale as Lang;
  const view = toView(inv);
  const other = lang === "fr" ? "ar" : "fr";
  const names = [view.name1, view.name2].map((n) => n[lang] || n[other]).filter(Boolean);
  const title = names.join(lang === "fr" ? " & " : " و ");
  const url = `${env.appUrl}/i/${inv.slug}`;
  const items = (order?.items ?? []) as unknown as OrderItem[];
  const label = (i: { labelFr: string; labelAr: string }) => (lang === "ar" ? i.labelAr : i.labelFr);
  // Un paiement en ligne passera par son propre parcours ; le manuel affiche ses instructions.
  const manual = enabledProviders().find((p) => p.id === "manual");
  const start = order && order.status !== "PAID" ? await manual?.start(order, lang) : undefined;
  const sum = totals(rsvps, inv.events.map((e) => e.id));

  return (
    <div className="page pt-10 grid gap-14">
      <header>
        <p className={`font-semibold ${inv.status === "ACTIVE" ? "text-leaf" : inv.status === "SUSPENDED" ? "text-danger" : "text-slate"}`}>{t(`status.${inv.status}`)}</p>
        <h1 className="text-4xl mt-1">{title || t("title")}</h1>
        <p className="mt-3 max-w-2xl text-slate">{t("keep")}</p>
        {ok && <p role="status" className="mt-4 font-semibold text-leaf">{t("saved")}</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={`/gerer/${token}/modifier`} className="btn btn-quiet">{t("edit")}</Link>
          {inv.status === "DRAFT" && <a href={`/apercu/${token}`} target="_blank" rel="noopener" className="btn btn-quiet">{t("seePreview")}</a>}
        </div>
      </header>

      {inv.status === "SUSPENDED" && <p className="font-semibold">{t("suspended")}</p>}

      {inv.status === "DRAFT" && (
        <section className="max-w-2xl">
          <h2 className="text-2xl mb-5">{t("pay")}</h2>
          {!order ? (
            <form action={orderAction.bind(null, token)} className="grid gap-5">
              {options.length > 0 && <fieldset><legend className="mb-2">{t("options")}</legend>
                {options.map((o) => <label key={o.id} className="flex items-center gap-3 min-h-11"><input type="checkbox" name="option" value={o.id} className="size-5 accent-majorelle" /><span className="flex-1">{label(o)}</span><span>+ {formatMoney(o.amount, lang)}</span></label>)}
              </fieldset>}
              <p className="font-display text-4xl">{formatMoney(settings.priceCentimes, lang)}</p>
              <button className="btn justify-self-start">{t("order")}</button>
            </form>
          ) : (
            <div className="grid gap-6">
              <dl className="border-y border-rule divide-y divide-rule">
                {items.length > 1 && items.map((i) => <div key={i.code} className="flex justify-between py-3"><dt>{label(i)}</dt><dd>{formatMoney(i.amount, lang)}</dd></div>)}
                <div className="flex justify-between items-baseline py-3"><dt>{t("total")}</dt><dd className="font-display text-3xl" data-testid="total">{formatMoney(order.amount, lang)}</dd></div>
                <div className="flex justify-between items-baseline py-3"><dt>{t("reference")}</dt><dd className="text-2xl font-semibold" dir="ltr" data-testid="reference">{order.reference}</dd></div>
              </dl>
              <p className="text-slate">{t("refHelp")}</p>
              {start?.kind === "instructions" && <div><h3 className="text-xl mb-2">{t("instructions")}</h3><p className="whitespace-pre-line bg-mist rounded-lg p-5" dir="auto">{start.text}</p></div>}
              {order.status === "AWAITING_PAYMENT"
                ? <form action={declareAction.bind(null, token)}><button className="btn">{t("declare")}</button></form>
                : <p role="status" className="font-semibold">{t("declared")}</p>}
              <AutoRefresh seconds={20} />
            </div>
          )}
        </section>
      )}

      {inv.status === "ACTIVE" && <>
        <section>
          <h2 className="text-2xl mb-5">{t("share")}</h2>
          <div className="flex flex-col sm:flex-row gap-8 items-start">
            <div className="w-44 shrink-0" role="img" aria-label={t("qrAlt")} dangerouslySetInnerHTML={{ __html: await QRCode.toString(url, { type: "svg", margin: 1 }) }} />
            <div className="grid gap-4 min-w-0">
              <a href={url} target="_blank" className="link break-all text-lg" dir="ltr" data-testid="public-link">{url}</a>
              <div className="flex flex-wrap gap-3">
                <a className="btn" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(t(names.length > 1 ? "waText" : "waTextOne", { names: title, url }))}`}>{t("whatsapp")}</a>
                <CopyLink url={url} />
                <a className="btn btn-quiet" href={`/api/manage/${token}/qr`}>{t("qr")}</a>
              </div>
            </div>
          </div>
        </section>
        <section>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <h2 className="text-2xl">{t("responses")}</h2>
            {rsvps.length > 0 && <a className="btn btn-quiet" href={`/api/manage/${token}/csv?l=${lang}`}>{t("csv")}</a>}
          </div>
          <div className="flex flex-wrap gap-x-10 gap-y-4 mb-8">
            <p><strong className="block font-display text-5xl text-majorelle" data-testid="people">{sum.people}</strong>{t("people")}</p>
            {([["adults", sum.adults], ["children", sum.children], ["accepted", sum.accepted], ["declined", sum.declined]] as const)
              .map(([k, n]) => <p key={k} className="self-end"><strong className="block text-2xl">{n}</strong>{t(k)}</p>)}
          </div>
          {view.events.length > 1 && <ul className="mb-8 max-w-md divide-y divide-rule border-y border-rule">
            {view.events.map((e) => <li key={e.id} className="flex justify-between py-2.5"><span>{eventTitle(e, lang)}</span><strong>{sum.perEvent[e.id]}</strong></li>)}
          </ul>}
          {rsvps.length === 0 ? <p className="text-slate">{t("none")}</p> : (
            <div className="overflow-x-auto"><table className="w-full text-start">
              <thead><tr className="border-b-2 border-ink">{(["name", "presence", "count"] as const).map((k) => <th key={k} className="text-start py-2 pe-4">{t(k)}</th>)}<th><span className="sr-only">{t("delete")}</span></th></tr></thead>
              <tbody>{rsvps.map((r) => (
                <tr key={r.id} className="border-b border-rule">
                  <td className="py-2 pe-4"><bdi>{r.name}</bdi></td>
                  <td className="py-2 pe-4">{r.attending ? t("yes") : t("no")}
                    {r.attending && view.events.length > 1 && <span className="block text-sm text-slate">{view.events.filter((e) => r.events.some((x) => x.eventId === e.id)).map((e) => eventTitle(e, lang)).join(lang === "ar" ? "، " : ", ")}</span>}</td>
                  <td className="py-2 pe-4">{r.adults + r.children}</td>
                  <td className="text-end"><form action={deleteRsvpAction.bind(null, token, r.id)}><button className="link text-danger min-h-11" aria-label={t("deleteLabel", { name: r.name })}>{t("delete")}</button></form></td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </section>
      </>}

      <details className="max-w-2xl"><summary className="link min-h-11">{t("newLink")}</summary>
        <p className="my-3 text-slate">{t("newLinkHelp")}</p>
        <form action={rotateLinkAction.bind(null, token)}><button className="btn btn-quiet">{t("newLink")}</button></form>
      </details>
    </div>
  );
}
