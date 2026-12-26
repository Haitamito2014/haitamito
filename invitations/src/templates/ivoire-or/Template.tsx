import { formatDate } from "@/lib/dates";
import { ui } from "../labels";
import { archPath, starPath } from "../shared/ornaments";
import type { TemplateProps } from "../types";
import "@fontsource/amiri/arabic-400.css";
import "@fontsource/aref-ruqaa/arabic-400.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "./style.css";

function Rule() {
  return (
    <svg className="io-rule" viewBox="0 0 240 24" aria-hidden="true">
      <path d="M0 12H96M144 12H240" /><path d={starPath(120, 12, 11)} /><path d={starPath(120, 12, 5)} />
    </svg>
  );
}

export default function IvoireOr({ data, lang, names, message, countdown, programme, rsvp }: TemplateProps) {
  const t = ui[lang];
  const first = data.events[0];
  return (
    <>
      <header className="io-hero">
        <div className="io-frame">
          <svg className="io-arch" viewBox="0 0 360 620" preserveAspectRatio="none" aria-hidden="true">
            <path d={archPath(360, 620, 9, 24)} className="io-arch-out" /><path d={archPath(360, 620, 9, 35)} />
          </svg>
          <div className="io-inside">
            <svg className="io-star" viewBox="0 0 60 60" aria-hidden="true"><path d={starPath(30, 30, 28)} /><path d={starPath(30, 30, 18)} /><path d={starPath(30, 30, 8)} /></svg>
            <p className="io-message" dir="auto">{message}</p>
            <h1><span>{names[0]}</span>{names[1] && <><i>{t.and}</i><span>{names[1]}</span></>}</h1>
            {first && <p className="io-date">{formatDate(first.date, lang)}</p>}
          </div>
        </div>
      </header>
      {data.photoUrl && <img className="io-photo" src={data.photoUrl} alt="" />}
      <section className="iv-section iv-wrap">{countdown}</section>
      <Rule />
      <section className="iv-section iv-wrap io-center"><h2>{t.programme}</h2>{programme}</section>
      <Rule />
      <section className="iv-section iv-wrap"><h2 className="io-title">{t.rsvp}</h2>{rsvp}</section>
    </>
  );
}
