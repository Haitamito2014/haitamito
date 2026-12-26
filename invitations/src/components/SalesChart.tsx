"use client";
import { useState } from "react";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

interface Day { day: string; count: number; amount: number }

/** Une seule série : chiffre d'affaires par jour. Le nombre de ventes est dans l'infobulle et le tableau. */
export function SalesChart({ days }: { days: Day[] }) {
  const [active, setActive] = useState<number | null>(null);
  const top = Math.max(...days.map((d) => d.amount), 1);
  // Graduation ronde au-dessus du maximum.
  const step = [1, 2, 5].flatMap((k) => [1, 10, 100, 1000, 10_000].map((p) => k * p * 1000)).sort((a, b) => a - b).find((s) => s * 2 >= top) ?? top;
  const max = step * 2;
  const shown = active === null ? null : days[active]!;
  const short = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
  return (
    <figure>
      <div className="relative h-56 ms-16" onPointerLeave={() => setActive(null)}>
        {[2, 1, 0].map((k) => (
          <div key={k} className="absolute inset-x-0 border-t border-rule/70" style={{ bottom: `${k * 50}%` }}>
            <span className="absolute -start-16 w-14 text-end text-sm text-slate -translate-y-1/2">{formatMoney(k * step, "fr")}</span>
          </div>
        ))}
        <div className="absolute inset-0 flex">
          {days.map((d, i) => (
            <button key={d.day} type="button" className="group relative flex-1 h-full cursor-default focus-visible:outline-offset-0"
              aria-label={`${formatDate(d.day, "fr")} : ${formatMoney(d.amount, "fr")}, ${d.count} vente${d.count > 1 ? "s" : ""}`}
              onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}>
              <span className={`absolute bottom-0 inset-x-px max-w-6 mx-auto rounded-t-[4px] ${active === i ? "bg-majorelle-deep" : "bg-majorelle"}`} style={{ height: `${(d.amount / max) * 100}%` }} />
            </button>
          ))}
        </div>
        {shown && active !== null && (
          <div className="absolute z-10 -top-3 pointer-events-none bg-white border border-rule rounded-lg shadow-md px-3 py-2 text-sm whitespace-nowrap"
            style={active < days.length / 2 ? { left: `${((active + 1) / days.length) * 100}%` } : { right: `${(1 - active / days.length) * 100}%` }}>
            <strong className="block text-base">{formatMoney(shown.amount, "fr")}</strong>
            {shown.count} vente{shown.count > 1 ? "s" : ""}, {short(shown.day)}
          </div>
        )}
      </div>
      <div className="ms-16 mt-2 flex justify-between text-sm text-slate"><span>{short(days[0]!.day)}</span><span>{short(days[Math.floor(days.length / 2)]!.day)}</span><span>{short(days.at(-1)!.day)}</span></div>
      <details className="mt-5"><summary className="link">Voir le tableau</summary>
        <table className="mt-3 w-full max-w-md"><thead><tr className="border-b border-ink"><th className="text-start py-1.5">Jour</th><th className="text-end">Ventes</th><th className="text-end">Montant</th></tr></thead>
          <tbody>{[...days].reverse().map((d) => <tr key={d.day} className="border-b border-rule"><td className="py-1.5">{formatDate(d.day, "fr")}</td><td className="text-end tabular-nums">{d.count}</td><td className="text-end tabular-nums">{formatMoney(d.amount, "fr")}</td></tr>)}</tbody></table>
      </details>
    </figure>
  );
}
