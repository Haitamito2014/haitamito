"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Lang } from "@/lib/dates";
import { templateConfigs } from "../configs";
import { defaultMessages, ui } from "../labels";
import { templateComponents } from "../registry";
import type { Bilingual, InvitationData, ViewMode } from "../types";
import { Countdown } from "./Countdown";
import { Envelope } from "./Envelope";
import { Programme } from "./Programme";
import { RsvpForm } from "./RsvpForm";
import "./invitation.css";

const pick = (b: Bilingual, lang: Lang) => b[lang] || b[lang === "fr" ? "ar" : "fr"];

export function InvitationView({ data, mode, slug, initialLang, startOpen = false, chooseHref }: {
  data: InvitationData; mode: ViewMode; slug?: string; initialLang?: Lang; startOpen?: boolean; chooseHref?: string;
}) {
  const [chosen, setLang] = useState<Lang>(initialLang ?? data.locales[0] ?? "fr");
  const [opened, setOpened] = useState(startOpen);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const main = useRef<HTMLElement>(null);

  const lang = data.locales.includes(chosen) ? chosen : (data.locales[0] ?? "fr");
  const t = ui[lang];
  const config = templateConfigs[data.templateId];
  const Template = templateComponents[data.templateId];

  useEffect(() => {
    // Coupe la musique quand l'invité change d'onglet ou verrouille son téléphone.
    const onHide = () => { if (document.hidden) audio.current?.pause(); };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  if (!config || !Template) return null;

  const names: [string, string] = [pick(data.name1, lang), pick(data.name2, lang)];
  // Henné et mariage dans la même invitation : la formule parle du mariage.
  const mainType = data.events.find((e) => e.type === "WEDDING")?.type ?? data.events[0]?.type ?? "OTHER";
  const message = pick(data.message, lang) || defaultMessages[mainType][lang];
  const { theme } = config;
  const style = {
    "--paper": theme.paper, "--ink": theme.ink, "--muted": theme.muted, "--accent": theme.accent,
    "--on-accent": theme.onAccent, "--line": theme.line, "--envelope": theme.envelope,
    "--envelope-dark": theme.envelopeDark, "--seal": theme.seal,
  } as CSSProperties;

  const open = () => {
    setOpened(true);
    // L'appel doit rester dans le geste : iOS refuse la lecture autrement.
    audio.current?.play().catch(() => setPlaying(false));
    main.current?.focus({ preventScroll: true });
  };
  const toggleMusic = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => setPlaying(false));
    else a.pause();
  };

  return (
    <div className={`iv iv-${config.id}`} lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} style={style} data-opened={opened}>
      <Envelope opened={opened} onOpen={open} names={names} lang={lang} />
      <main ref={main} tabIndex={-1} className="iv-main" inert={!opened}>
        <Template
          data={data} lang={lang} names={names} message={message}
          countdown={<Countdown events={data.events} lang={lang} />}
          programme={<Programme events={data.events} lang={lang} icsBase={mode === "live" && slug ? `/i/${slug}/ics` : null} />}
          rsvp={<RsvpForm data={data} lang={lang} mode={mode} slug={slug} />}
        />
      </main>
      <div className="iv-tools">
        {data.locales.length > 1 && (
          <button type="button" className="iv-tool iv-tool-lang" lang={lang === "fr" ? "ar" : "fr"} onClick={() => setLang(lang === "fr" ? "ar" : "fr")}>
            {t.other}
          </button>
        )}
        {data.musicUrl && opened && (
          <button type="button" className="iv-tool iv-tool-music" aria-pressed={playing} aria-label={playing ? t.musicOff : t.musicOn} onClick={toggleMusic}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 18V6l10-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="16" r="2.5" />
              {!playing && <path d="M3 3l18 18" />}
            </svg>
          </button>
        )}
      </div>
      {data.musicUrl && (
        <audio ref={audio} src={data.musicUrl} preload="none" loop onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      )}
      {mode === "preview" && <div className="iv-watermark" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <span key={i}>{t.preview}</span>)}</div>}
      {mode === "demo" && chooseHref && <a className="iv-choose" href={chooseHref}>{t.choose}</a>}
    </div>
  );
}
