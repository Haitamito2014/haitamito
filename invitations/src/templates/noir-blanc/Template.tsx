import { dateParts, type Lang } from "@/lib/dates";
import { ui } from "../labels";
import { starPath } from "../shared/ornaments";
import type { TemplateProps } from "../types";
import "@fontsource/jost/latin-400.css";
import "@fontsource/jost/latin-600.css";
import "@fontsource/readex-pro/arabic-400.css";
import "@fontsource/reem-kufi/arabic-600.css";
import "./style.css";

function BigDate({ date, lang }: { date: string; lang: Lang }) {
  const d = dateParts(date, lang);
  return <p className="nb-date"><span>{d.weekday}</span><strong>{d.day}</strong><span>{d.month} {d.year}</span></p>;
}

export default function NoirBlanc({ data, lang, names, message, countdown, programme, rsvp }: TemplateProps) {
  const t = ui[lang];
  return (
    <>
      <header className="nb-hero">
        <svg className="nb-star" viewBox="0 0 400 400" aria-hidden="true"><path d={starPath(200, 200, 198)} /></svg>
        <h1><span>{names[0]}</span>{names[1] && <span>{lang === "ar" ? `و${names[1]}` : `& ${names[1]}`}</span>}</h1>
        <div className="nb-foot">{data.events[0] && <BigDate date={data.events[0].date} lang={lang} />}<p className="nb-message" dir="auto">{message}</p></div>
      </header>
      {data.photoUrl && <img className="nb-photo" src={data.photoUrl} alt="" />}
      <section className="nb-count"><div className="iv-wrap">{countdown}</div></section>
      <section className="iv-section iv-wrap"><h2>{t.programme}</h2>{programme}</section>
      <section className="nb-rsvp"><div className="iv-section iv-wrap"><h2>{t.rsvp}</h2>{rsvp}</div></section>
    </>
  );
}
