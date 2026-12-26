import { ui } from "../labels";
import { ZelligePattern, starPath } from "../shared/ornaments";
import type { TemplateProps } from "../types";
import "@fontsource/el-messiri/arabic-600.css";
import "@fontsource/el-messiri/latin-600.css";
import "@fontsource/readex-pro/arabic-400.css";
import "@fontsource/readex-pro/latin-400.css";
import "./style.css";

function Tiles({ id, className }: { id: string; className?: string }) {
  return (
    <svg className={className} aria-hidden="true">
      <defs><ZelligePattern id={id} size={56} star="#0c6152" cross="#1c4c8c" heart="#e0a33c" grout="#f3f7f5" /></defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

export default function Zellige({ data, lang, names, message, countdown, programme, rsvp }: TemplateProps) {
  const t = ui[lang];
  return (
    <>
      <header className="zl-hero">
        <Tiles id="zl-a" className="zl-tiles" />
        <div className="zl-arch">
          {data.photoUrl
            ? <img src={data.photoUrl} alt="" />
            : <svg viewBox="0 0 200 200" aria-hidden="true">{[92, 70, 48, 26].map((r, i) => <path key={r} d={starPath(100, 100, r)} fill={["#1c4c8c", "#0c6152", "#e0a33c", "#f3f7f5"][i]} />)}</svg>}
        </div>
        <h1 className="zl-names"><span>{names[0]}</span>{names[1] && <><i>{t.and}</i><span>{names[1]}</span></>}</h1>
        <p className="zl-message iv-wrap" dir="auto">{message}</p>
      </header>
      <section className="zl-count"><div className="iv-wrap">{countdown}</div></section>
      <section className="iv-section iv-wrap"><h2>{t.programme}</h2>{programme}</section>
      <Tiles id="zl-b" className="zl-band" />
      <section className="iv-section iv-wrap"><h2>{t.rsvp}</h2>{rsvp}</section>
      <Tiles id="zl-c" className="zl-band" />
    </>
  );
}
