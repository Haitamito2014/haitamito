"use client";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { Lang } from "@/lib/dates";
import { eventTitle, ui } from "../labels";
import type { InvitationData, ViewMode } from "../types";

function Stepper({ label, value, min, max, onChange, t }: {
  label: string; value: number; min: number; max: number; onChange: (n: number) => void; t: { less: string; more: string };
}) {
  return (
    <div className="iv-stepper" role="group" aria-label={label}>
      <span>{label}</span>
      <button type="button" aria-label={t.less} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
      <output aria-live="polite">{value}</output>
      <button type="button" aria-label={t.more} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}

export function RsvpForm({ data, lang, mode, slug }: { data: InvitationData; lang: Lang; mode: ViewMode; slug?: string }) {
  const t = ui[lang];
  const uid = useId();
  const { companions, children: childrenAllowed, maxGuests, perEvent } = data.rsvp;
  const askEvents = perEvent && data.events.length > 1;
  const [name, setName] = useState("");
  const [attending, setAttending] = useState<boolean | null>(null);
  const [adults, setAdults] = useState(1);
  const [kids, setKids] = useState(0);
  const [eventIds, setEventIds] = useState<string[] | null>(null);
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const saved = useRef<string | undefined>(undefined);
  const trap = useRef<HTMLInputElement>(null);
  const key = `rsvp:${slug}`;

  useEffect(() => {
    if (mode !== "live") return;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const v = JSON.parse(raw) as { id: string; name: string; attending: boolean };
      saved.current = v.id;
      setName(v.name);
      setAttending(v.attending);
      setState("done");
    } catch { /* stockage indisponible : l'invité répond normalement */ }
  }, [key, mode]);

  const selected = eventIds ?? data.events.map((e) => e.id);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setError("required");
    if (attending === null) return setError("attending");
    if (attending && askEvents && selected.length === 0) return setError("chooseEvent");
    if (!consent) return setError("consentRequired");
    setError(null);
    if (mode !== "live") return setState("done");
    setState("sending");
    try {
      const res = await fetch(`/api/i/${slug}/rsvp`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: saved.current, name, attending, adults, children: kids, consent,
          eventIds: askEvents ? selected : [], website: trap.current?.value ?? "",
        }),
      });
      const body = (await res.json()) as { id?: string; error?: string };
      if (!res.ok) { setError(body.error ?? "unknown"); setState("idle"); return; }
      saved.current = body.id;
      try { localStorage.setItem(key, JSON.stringify({ id: body.id, name, attending })); } catch { /* idem */ }
      setState("done");
    } catch {
      setError("unknown");
      setState("idle");
    }
  }

  if (mode === "preview") return <p className="iv-note">{t.previewNote}</p>;
  if (state === "done") {
    return (
      <div className="iv-thanks" role="status">
        <p>{attending ? t.thanksYes : t.thanksNo}</p>
        {mode === "demo" && <p className="iv-note">{t.demoNote}</p>}
        <button type="button" className="iv-button iv-button-quiet" onClick={() => setState("idle")}>{t.change}</button>
      </div>
    );
  }
  return (
    <form className="iv-form" onSubmit={submit} noValidate>
      <label className="iv-field"><span>{t.name}</span>
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} dir="auto" required />
      </label>
      <div className="iv-choice" role="radiogroup" aria-label={t.rsvp}>
        {([true, false] as const).map((v) => (
          <label key={String(v)} data-checked={attending === v}>
            <input type="radio" name={`${uid}-a`} checked={attending === v} onChange={() => setAttending(v)} />{v ? t.yes : t.no}
          </label>
        ))}
      </div>
      {attending && askEvents && (
        <fieldset className="iv-which"><legend>{t.which}</legend>
          {data.events.map((e) => (
            <label key={e.id}>
              <input type="checkbox" checked={selected.includes(e.id)}
                onChange={(x) => setEventIds(x.target.checked ? [...selected, e.id] : selected.filter((i) => i !== e.id))} />
              {eventTitle(e, lang)}
            </label>
          ))}
        </fieldset>
      )}
      {attending && companions && (
        <div>
          <Stepper label={t.adults} value={adults} min={1} max={maxGuests - kids} onChange={setAdults} t={t} />
          {childrenAllowed && <Stepper label={t.children} value={kids} min={0} max={maxGuests - adults} onChange={setKids} t={t} />}
          <p className="iv-note">{t.max(maxGuests)}</p>
        </div>
      )}
      {attending && !companions && <p className="iv-note">{t.alone}</p>}
      {attending && !childrenAllowed && <p className="iv-note">{t.noChildren}</p>}
      <div className="iv-trap" aria-hidden="true"><label>Website<input ref={trap} name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <label className="iv-consent">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>{t.consent} <a href={`/${lang}/confidentialite`} target="_blank" rel="noopener">{t.privacy}</a></span>
      </label>
      {error && <p className="iv-error" role="alert">{t.errors[error] ?? t.errors.unknown}</p>}
      <button className="iv-button iv-submit" disabled={state === "sending"}>{state === "sending" ? t.sending : t.send}</button>
    </form>
  );
}
