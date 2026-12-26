import { formatDate } from "@/lib/dates";
import { ui } from "../labels";
import type { TemplateProps } from "../types";
import "@fontsource/amiri/arabic-400.css";
import "@fontsource/amiri/arabic-700.css";
import "@fontsource/amiri/latin-400.css";
import "@fontsource/amiri/latin-700.css";
import "@fontsource/parisienne/latin-400.css";
import "./style.css";

/** Suite pseudo-aléatoire fixe : même dessin au serveur et au client. */
function sequence(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const PETAL = "M0 0C-11 -6 -12 -21 0 -30C12 -21 11 -6 0 0Z";
const LEAF = "M0 0C-7 -7 -7 -19 0 -28C7 -19 7 -7 0 0Z";
const PINKS = ["#c02e76", "#d5488c", "#a81f63", "#e27aa9"];

/** Branche de bougainvillier : tige, feuilles, bractées par trois. */
function Branch({ seed, className }: { seed: number; className: string }) {
  const rnd = sequence(seed);
  const r = (a: number, b: number) => Number((a + rnd() * (b - a)).toFixed(1));
  const along = Array.from({ length: 15 }, (_, i) => {
    const p = i / 14;
    return { x: 6 + p * 255, y: 26 + p * p * 128 + Math.sin(p * 5) * 11, p };
  });
  return (
    <svg className={className} viewBox="0 0 290 210" aria-hidden="true">
      <path d="M0 22C60 34 110 40 160 78S250 130 272 176" fill="none" stroke="#6d5a4a" strokeWidth="2.4" strokeLinecap="round" />
      {along.map(({ x, y }, i) => (
        <path key={`l${i}`} d={LEAF} fill={i % 3 ? "#5f8060" : "#45684b"} transform={`translate(${r(x - 6, x + 6)} ${r(y - 6, y + 6)}) rotate(${r(0, 360)}) scale(${r(0.8, 1.25)})`} />
      ))}
      {along.flatMap(({ x, y, p }, i) => Array.from({ length: p < 0.62 ? 3 : 1 }, (_, k) => {
        const turn = r(0, 120);
        const color = PINKS[Math.floor(rnd() * PINKS.length)];
        return (
          <g key={`${i}-${k}`} transform={`translate(${r(x - 24, x + 24)} ${r(y - 24, y + 26)}) scale(${r(0.6, 1.05)})`}>
            {[0, 120, 240].map((a) => <path key={a} d={PETAL} fill={color} fillOpacity=".93" stroke="#8d1650" strokeOpacity=".35" strokeWidth=".7" transform={`rotate(${a + turn})`} />)}
            <circle r="2.6" fill="#fff6d8" />
          </g>
        );
      }))}
    </svg>
  );
}

export default function Floral({ data, lang, names, message, countdown, programme, rsvp }: TemplateProps) {
  const t = ui[lang];
  const first = data.events[0];
  return (
    <>
      <header className="fl-hero">
        <Branch seed={41} className="fl-branch fl-top" />
        <Branch seed={97} className="fl-branch fl-top-2" />
        <div className="fl-center iv-wrap">
          {data.photoUrl && <img src={data.photoUrl} alt="" />}
          <h1>{names[0]}{names[1] && <><i> {t.and} </i>{names[1]}</>}</h1>
          <p className="fl-message" dir="auto">{message}</p>
          {first && <p className="fl-date">{formatDate(first.date, lang)}</p>}
        </div>
        <Branch seed={63} className="fl-branch fl-bottom" />
      </header>
      <section className="iv-wrap fl-count">{countdown}</section>
      <section className="iv-section iv-wrap"><h2>{t.programme}</h2>{programme}</section>
      <section className="fl-rsvp"><Branch seed={128} className="fl-branch fl-top" /><div className="iv-section iv-wrap"><h2>{t.rsvp}</h2>{rsvp}</div></section>
    </>
  );
}
