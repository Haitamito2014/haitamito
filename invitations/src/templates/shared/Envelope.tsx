"use client";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/dates";
import { ui } from "../labels";
import { starPath } from "./ornaments";

const initial = (name: string) => [...name.trim().replace(/^ال(?=.{2})/, "")][0]?.toUpperCase() ?? "";

export function Envelope({ opened, onOpen, names, lang }: {
  opened: boolean; onOpen: () => void; names: [string, string]; lang: Lang;
}) {
  const [gone, setGone] = useState(opened);
  const t = ui[lang];

  useEffect(() => {
    if (!opened) { setGone(false); return; }
    const id = setTimeout(() => setGone(true), 1900);
    return () => clearTimeout(id);
  }, [opened]);

  if (gone) return null;
  const letters = names.filter(Boolean).map(initial);
  return (
    <div className="iv-envelope" data-opened={opened}>
      <div className="iv-env-body" />
      <div className="iv-env-flap"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0H100L50 100Z" className="iv-env-paper" /><path d="M0 0L50 100L100 0" className="iv-env-edge" vectorEffect="non-scaling-stroke" />
      </svg></div>
      <div className="iv-env-text"><p className="iv-env-invited">{t.invited}</p><p className="iv-env-hint">{t.hint}</p></div>
      <button type="button" className="iv-seal" onClick={onOpen} aria-label={t.open} disabled={opened}>
        <svg viewBox="0 0 120 120" aria-hidden="true"><path d={starPath(60, 60, 58)} /><path d={starPath(60, 60, 47)} className="iv-seal-in" /></svg>
        <span>{letters.join(lang === "ar" ? " " : "·")}</span>
      </button>
    </div>
  );
}
