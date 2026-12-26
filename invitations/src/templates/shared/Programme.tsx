"use client";
import { dateParts, formatTime, type Lang } from "@/lib/dates";
import { eventTitle, ui } from "../labels";
import type { EventData } from "../types";

export function Programme({ events, lang, icsBase }: { events: EventData[]; lang: Lang; icsBase: string | null }) {
  const t = ui[lang];
  const other = lang === "fr" ? "ar" : "fr";
  return (
    <ol className="iv-events">
      {events.map((e) => {
        const d = dateParts(e.date, lang);
        const venue = e.venue[lang] || e.venue[other];
        return (
          <li key={e.id} className="iv-event">
            <div className="iv-event-date"><span>{d.weekday}</span><strong>{d.day}</strong><span>{d.month} {d.year}</span></div>
            <div className="iv-event-info">
              <h3>{eventTitle(e, lang)}</h3>
              {e.time && <p className="iv-event-time"><bdi>{formatTime(e.time, lang)}</bdi></p>}
              {venue && <p className="iv-event-venue"><bdi>{venue}</bdi></p>}
              {e.address && <p className="iv-event-address"><bdi>{e.address}</bdi></p>}
              <div className="iv-event-actions">
                {e.mapsUrl && <a className="iv-button" href={e.mapsUrl} target="_blank" rel="noopener noreferrer">{t.route}</a>}
                {icsBase
                  ? <a className="iv-button iv-button-quiet" href={`${icsBase}?e=${e.id}&l=${lang}`}>{t.calendar}</a>
                  : <span className="iv-button iv-button-quiet" aria-disabled="true">{t.calendar}</span>}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
