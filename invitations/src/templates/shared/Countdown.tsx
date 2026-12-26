"use client";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/dates";
import { ui } from "../labels";
import type { EventData } from "../types";

const DAY = 86_400_000;

export function Countdown({ events, lang }: { events: EventData[]; lang: Lang }) {
  // null jusqu'au montage : le serveur et le téléphone n'ont pas la même heure.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const t = ui[lang];
  const times = events.map((e) => e.epoch).filter(Number.isFinite).sort((a, b) => a - b);
  if (times.length === 0) return null;
  const next = now === null ? times[0]! : times.find((e) => e > now);
  if (now !== null && next === undefined) {
    return <p className="iv-count-done">{now - times.at(-1)! < DAY / 2 ? t.today : t.past}</p>;
  }
  const left = now === null ? null : Math.max(0, next! - now);
  const cells: [string, number | null][] = [
    [t.days, left && Math.floor(left / DAY)], [t.hours, left && Math.floor(left / 3_600_000) % 24],
    [t.minutes, left && Math.floor(left / 60_000) % 60], [t.seconds, left && Math.floor(left / 1000) % 60],
  ];
  return (
    <div className="iv-count" role="timer" aria-label={t.countdown}>
      {cells.map(([label, value]) => (
        <div key={label}><strong>{value === null ? "–" : String(value).padStart(2, "0")}</strong><span>{label}</span></div>
      ))}
    </div>
  );
}
