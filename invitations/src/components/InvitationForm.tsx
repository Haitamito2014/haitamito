"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { limits } from "@/config/site";
import { musicTracks } from "@/config/music";
import { useRouter } from "@/i18n/routing";
import type { Lang } from "@/lib/dates";
import { customerSchema, eventTypes, fieldErrors, invitationSchema, type EventTypeId, type InvitationInput } from "@/lib/schema";
import { viewFromInput } from "@/lib/view";
import type { Bilingual } from "@/templates/types";

type EventInput = InvitationInput["events"][number];
const emptyEvent = (type: EventTypeId): EventInput =>
  ({ type, titleFr: "", titleAr: "", date: "", time: "", venueFr: "", venueAr: "", address: "", mapsUrl: "" });

const emptyInput = (templateId: string, lang: Lang): InvitationInput => ({
  templateId, locales: lang === "ar" ? ["ar", "fr"] : ["fr", "ar"],
  name1Fr: "", name1Ar: "", name2Fr: "", name2Ar: "", messageFr: "", messageAr: "",
  musicTrack: "riad", allowCompanions: true, maxGuests: 5, allowChildren: true, rsvpPerEvent: true, events: [emptyEvent("WEDDING")],
});

const STEP_FIELDS: Record<string, RegExp> = {
  model: /^(templateId|locales)/, hosts: /^(name|message[FA])/, events: /^events/,
  media: /^(photo|music)/, rsvp: /^(allow|maxGuests|rsvpPerEvent)/, contact: /^(email|phone|consent|form)/,
};
const SAVED = "invitation-draft";

export function InvitationForm({ templates, templateId, initial, token, photoUrl = null, musicUrl = null }: {
  templates: { id: string; name: Bilingual; description: Bilingual }[]; templateId?: string;
  initial?: InvitationInput; token?: string; photoUrl?: string | null; musicUrl?: string | null;
}) {
  const t = useTranslations("form");
  const te = useTranslations("errors");
  const lang = useLocale() as Lang;
  const router = useRouter();
  const editing = Boolean(token);
  const steps = ["model", "hosts", "events", "media", "rsvp", ...(editing ? [] : ["contact"])] as const;

  const [input, setInput] = useState<InvitationInput>(initial ?? emptyInput(templateId ?? templates[0]?.id ?? "", lang));
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [ownMusic, setOwnMusic] = useState(Boolean(musicUrl));
  const [music, setMusic] = useState<File | null>(null);
  const [musicRights, setMusicRights] = useState(false);
  const [contact, setContact] = useState({ email: "", phone: "", consent: false });
  const trap = useRef<HTMLInputElement>(null);
  const top = useRef<HTMLHeadingElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const restored = useRef(false);

  // Une page rechargée par erreur ne fait pas perdre la saisie.
  useEffect(() => {
    if (editing) return;
    try {
      const raw = sessionStorage.getItem(SAVED);
      if (raw) {
        const value = JSON.parse(raw) as InvitationInput;
        if (Array.isArray(value.events) && templates.some((m) => m.id === value.templateId)) {
          setInput({ ...value, templateId: templateId ?? value.templateId });
        }
      }
    } catch { /* stockage indisponible */ }
    restored.current = true;
  }, [editing, templateId, templates]);
  useEffect(() => {
    if (editing || !restored.current) return;
    try { sessionStorage.setItem(SAVED, JSON.stringify(input)); } catch { /* idem */ }
  }, [editing, input]);

  const photoPreview = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview); }, [photoPreview]);

  const view = useMemo(
    () => ({ ...viewFromInput(input), photoUrl: photoPreview ?? (removePhoto ? null : photoUrl), musicUrl: null }),
    [input, photoPreview, removePhoto, photoUrl],
  );
  useEffect(() => {
    const send = () => frame.current?.contentWindow?.postMessage({ type: "invitation-preview", data: view }, window.location.origin);
    const onReady = (e: MessageEvent) => { if (e.origin === window.location.origin && e.data?.type === "invitation-frame-ready") send(); };
    window.addEventListener("message", onReady);
    const id = setTimeout(send, 150);
    return () => { clearTimeout(id); window.removeEventListener("message", onReady); };
  }, [view]);

  const set = <K extends keyof InvitationInput>(key: K, value: InvitationInput[K]) => setInput((v) => ({ ...v, [key]: value }));
  const setEvent = (i: number, patch: Partial<EventInput>) =>
    setInput((v) => ({ ...v, events: v.events.map((e, j) => (j === i ? { ...e, ...patch } : e)) }));
  const err = (path: string) => (errors[path] ? te.has(errors[path]) ? te(errors[path]) : te("unknown") : undefined);

  function validate(): Record<string, string> {
    const parsed = invitationSchema.safeParse({ ...input, musicTrack: ownMusic ? null : input.musicTrack });
    const out = parsed.success ? {} : fieldErrors(parsed.error);
    if (photo && photo.size > limits.photoBytes) out.photo = "photoTooBig";
    if (ownMusic) {
      if (!music && !musicUrl) out.music = "required";
      else if (music && music.size > limits.musicBytes) out.music = "musicTooBig";
      else if (music && !musicRights) out.musicRights = "consentRequired";
    }
    if (!editing) {
      const c = customerSchema.safeParse({ ...contact, locale: lang });
      if (!c.success) Object.assign(out, fieldErrors(c.error));
    }
    return out;
  }
  const errorsOf = (all: Record<string, string>, name: string) =>
    Object.fromEntries(Object.entries(all).filter(([k]) => STEP_FIELDS[name]!.test(k)));

  const goTo = (n: number) => { setStep(n); requestAnimationFrame(() => { top.current?.focus(); top.current?.scrollIntoView({ block: "start" }); }); };
  const showErrors = (all: Record<string, string>) => {
    setErrors(all);
    const first = steps.findIndex((s) => Object.keys(errorsOf(all, s)).length > 0);
    if (first >= 0 && first !== step) setStep(first);
    requestAnimationFrame(() => document.querySelector<HTMLElement>('form [aria-invalid="true"]')?.focus());
  };

  function next() {
    const mine = errorsOf(validate(), steps[step]!);
    if (Object.keys(mine).length) return showErrors(mine);
    setErrors({});
    goTo(step + 1);
  }

  async function submit() {
    const all = validate();
    if (Object.keys(all).length) return showErrors(all);
    setSending(true);
    setErrors({});
    const body = new FormData();
    body.set("data", JSON.stringify({ ...input, musicTrack: ownMusic ? null : input.musicTrack }));
    body.set("customer", JSON.stringify({ ...contact, locale: lang }));
    body.set("website", trap.current?.value ?? "");
    if (photo) body.set("photo", photo);
    if (ownMusic && music) { body.set("music", music); body.set("musicRights", String(musicRights)); }
    body.set("removePhoto", String(removePhoto));
    body.set("removeMusic", String(Boolean(musicUrl) && !ownMusic));
    try {
      const res = await fetch(editing ? `/api/manage/${token}` : "/api/invitations", { method: "POST", body });
      const data = (await res.json()) as { token?: string; errors?: Record<string, string> };
      if (!res.ok) { showErrors(data.errors ?? { form: "unknown" }); setSending(false); return; }
      if (!editing) try { sessionStorage.removeItem(SAVED); } catch { /* idem */ }
      router.push(editing ? `/gerer/${token}?ok=1` : `/gerer/${data.token}`);
      router.refresh();
    } catch {
      setErrors({ form: "unknown" });
      setSending(false);
    }
  }

  const text = (path: string, label: string, value: string, onChange: (v: string) => void, o: {
    type?: string; dir?: "rtl" | "ltr" | "auto"; help?: string; max?: number; area?: boolean; autoComplete?: string; min?: string;
  } = {}) => {
    const message = err(path);
    const id = `f-${path}`;
    const props = {
      id, value, dir: o.dir, maxLength: o.max, className: "field", "aria-invalid": Boolean(message),
      "aria-describedby": message || o.help ? `${id}-d` : undefined,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
    };
    return (
      <div>
        <label htmlFor={id} className="block mb-1.5">{label}</label>
        {o.area ? <textarea {...props} rows={4} /> : <input {...props} type={o.type ?? "text"} autoComplete={o.autoComplete} min={o.min} />}
        {(message || o.help) && <p id={`${id}-d`} className={`mt-1.5 text-sm ${message ? "text-danger font-semibold" : "text-slate"}`}>{message ?? o.help}</p>}
      </div>
    );
  };
  const check = (path: string, label: string, value: boolean, onChange: (v: boolean) => void, help?: React.ReactNode) => (
    <div>
      <label className="flex gap-3 items-start py-1.5">
        <input type="checkbox" className="mt-1 size-5 shrink-0 accent-majorelle" checked={value} aria-invalid={Boolean(err(path))} onChange={(e) => onChange(e.target.checked)} />
        <span>{label}{help && <span className="block text-sm text-slate">{help}</span>}</span>
      </label>
      {err(path) && <p className="text-sm text-danger font-semibold" role="alert">{err(path)}</p>}
    </div>
  );
  const has = (l: Lang) => input.locales.includes(l);
  const toggleLang = (l: Lang, on: boolean) => set("locales", on ? [...input.locales, l] : input.locales.filter((x) => x !== l));
  const name = steps[step]!;

  return (
    <div className="lg:grid lg:grid-cols-[1fr_24rem] lg:gap-14 items-start">
      <form noValidate onSubmit={(e) => { e.preventDefault(); if (editing || step === steps.length - 1) submit(); else next(); }}>
        {editing ? (
          <div className="flex flex-wrap gap-2 mb-8" role="tablist">
            {steps.map((s, i) => (
              <button key={s} type="button" role="tab" aria-selected={i === step} onClick={() => setStep(i)}
                className={`min-h-11 px-4 rounded-lg border ${i === step ? "bg-majorelle border-majorelle text-white" : "border-rule"}`}>{t(`steps.${s}`)}</button>
            ))}
          </div>
        ) : (
          <div className="mb-8">
            <p className="text-slate">{t("step", { n: step + 1, total: steps.length })}</p>
            <div className="mt-2 h-1.5 rounded-full bg-mist overflow-hidden"><div className="h-full bg-majorelle transition-[width]" style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
          </div>
        )}
        <h2 ref={top} tabIndex={-1} className="text-2xl mb-6 scroll-mt-6 outline-none">{t(`steps.${name}`)}</h2>

        <div className="grid gap-6">
          {name === "model" && <>
            <fieldset><legend className="sr-only">{t("template")}</legend>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {templates.map((m) => (
                  <label key={m.id} className={`rounded-xl overflow-hidden border-2 has-focus-visible:outline-3 has-focus-visible:outline-saffron ${input.templateId === m.id ? "border-majorelle" : "border-rule"}`}>
                    <input type="radio" name="template" className="sr-only" checked={input.templateId === m.id} onChange={() => set("templateId", m.id)} />
                    <img src={`/previews/${m.id}-${lang}.webp`} alt="" className="w-full aspect-[3/4] object-cover object-top" />
                    <span className={`block p-2 text-center text-sm ${input.templateId === m.id ? "bg-majorelle text-white" : ""}`}>{m.name[lang]}</span>
                  </label>
                ))}
              </div>
              {err("templateId") && <p className="text-danger font-semibold mt-2">{err("templateId")}</p>}
            </fieldset>
            <fieldset><legend className="mb-1.5">{t("languages")}</legend>
              {check("locales", t("fr"), has("fr"), (v) => toggleLang("fr", v))}
              {check("-", t("ar"), has("ar"), (v) => toggleLang("ar", v))}
            </fieldset>
            {input.locales.length === 2 && (
              <div><label htmlFor="first" className="block mb-1.5">{t("firstLang")}</label>
                <select id="first" className="field" value={input.locales[0]} onChange={(e) => set("locales", e.target.value === "ar" ? ["ar", "fr"] : ["fr", "ar"])}>
                  <option value="fr">{t("fr")}</option><option value="ar">{t("ar")}</option>
                </select></div>
            )}
          </>}

          {name === "hosts" && <>
            <p className="text-slate">{t("namesHelp")}</p>
            {has("fr") && <div className="grid sm:grid-cols-2 gap-6">
              {text("name1Fr", t("name1Fr"), input.name1Fr, (v) => set("name1Fr", v), { dir: "ltr", max: 60 })}
              {text("name2Fr", t("name2Fr"), input.name2Fr, (v) => set("name2Fr", v), { dir: "ltr", max: 60 })}
            </div>}
            {has("ar") && <div className="grid sm:grid-cols-2 gap-6">
              {text("name1Ar", t("name1Ar"), input.name1Ar, (v) => set("name1Ar", v), { dir: "rtl", max: 60 })}
              {text("name2Ar", t("name2Ar"), input.name2Ar, (v) => set("name2Ar", v), { dir: "rtl", max: 60 })}
            </div>}
            {has("fr") && text("messageFr", t("messageFr"), input.messageFr, (v) => set("messageFr", v), { dir: "ltr", area: true, max: 600, help: t("messageHelp") })}
            {has("ar") && text("messageAr", t("messageAr"), input.messageAr, (v) => set("messageAr", v), { dir: "rtl", area: true, max: 600, help: t("messageHelp") })}
          </>}

          {name === "events" && <>
            {input.events.map((e, i) => (
              <fieldset key={e.id ?? i} className="grid gap-5 border-t-2 border-majorelle pt-4">
                <legend className="float-start font-display text-xl font-semibold">{t("event", { n: i + 1 })}</legend>
                <div className="clear-both"><label htmlFor={`type-${i}`} className="block mb-1.5">{t("type")}</label>
                  <select id={`type-${i}`} className="field" value={e.type} onChange={(x) => setEvent(i, { type: x.target.value as EventTypeId })}>
                    {eventTypes.map((x) => <option key={x} value={x}>{t(`types.${x}`)}</option>)}
                  </select></div>
                <div className="grid grid-cols-2 gap-4">
                  {text(`events.${i}.date`, t("date"), e.date, (v) => setEvent(i, { date: v }), { type: "date" })}
                  {text(`events.${i}.time`, t("time"), e.time, (v) => setEvent(i, { time: v }), { type: "time" })}
                </div>
                {has("fr") && text(`events.${i}.venueFr`, t("venueFr"), e.venueFr, (v) => setEvent(i, { venueFr: v }), { dir: "ltr", max: 120 })}
                {has("ar") && text(`events.${i}.venueAr`, t("venueAr"), e.venueAr, (v) => setEvent(i, { venueAr: v }), { dir: "rtl", max: 120 })}
                {text(`events.${i}.address`, t("address"), e.address, (v) => setEvent(i, { address: v }), { dir: "auto", max: 200 })}
                {text(`events.${i}.mapsUrl`, t("mapsUrl"), e.mapsUrl, (v) => setEvent(i, { mapsUrl: v }), { type: "url", dir: "ltr", max: 500, help: t("mapsHelp") })}
                {has("fr") && text(`events.${i}.titleFr`, t("titleFr"), e.titleFr, (v) => setEvent(i, { titleFr: v }), { dir: "ltr", max: 80, help: e.type === "OTHER" ? undefined : t("titleHelp") })}
                {has("ar") && text(`events.${i}.titleAr`, t("titleAr"), e.titleAr, (v) => setEvent(i, { titleAr: v }), { dir: "rtl", max: 80, help: e.type === "OTHER" ? undefined : t("titleHelp") })}
                {input.events.length > 1 && <button type="button" className="link text-danger justify-self-start min-h-11" onClick={() => { setErrors({}); set("events", input.events.filter((_, j) => j !== i)); }}>{t("removeEvent")}</button>}
              </fieldset>
            ))}
            {input.events.length < limits.events && <button type="button" className="btn btn-quiet justify-self-start" onClick={() => set("events", [...input.events, emptyEvent("HENNA")])}>{t("addEvent")}</button>}
          </>}

          {name === "media" && <>
            <div><label htmlFor="photo" className="block mb-1.5">{t("photo")}</label>
              {photoUrl && !photo && !removePhoto
                ? <p>{t("current")} <button type="button" className="link text-danger ms-3 min-h-11" onClick={() => setRemovePhoto(true)}>{t("removeFile")}</button></p>
                : <input id="photo" type="file" accept="image/jpeg,image/png,image/webp" className="field" aria-invalid={Boolean(err("photo"))} onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />}
              <p className={`mt-1.5 text-sm ${err("photo") ? "text-danger font-semibold" : "text-slate"}`}>{err("photo") ?? t("photoHelp")}</p>
            </div>
            <fieldset><legend className="mb-1.5">{t("music")}</legend>
              {[null, ...musicTracks].map((m) => (
                <div key={m?.id ?? "none"} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                  <label className="flex gap-3 items-center min-h-11">
                    <input type="radio" name="music" className="size-5 accent-majorelle" checked={!ownMusic && input.musicTrack === (m?.id ?? null)}
                      onChange={() => { setOwnMusic(false); set("musicTrack", m?.id ?? null); }} />
                    {m ? (lang === "ar" ? m.titleAr : m.titleFr) : t("musicNone")}
                  </label>
                  {m && <audio controls preload="none" src={m.file} className="h-10 w-56" />}
                </div>
              ))}
              <label className="flex gap-3 items-center min-h-11"><input type="radio" name="music" className="size-5 accent-majorelle" checked={ownMusic} onChange={() => setOwnMusic(true)} />{t("musicOwn")}</label>
              {ownMusic && <div className="mt-2 grid gap-3">
                {musicUrl && !music && <p>{t("current")}</p>}
                <input type="file" accept="audio/mpeg,.mp3" aria-label={t("musicFile")} aria-invalid={Boolean(err("music"))} className="field" onChange={(e) => setMusic(e.target.files?.[0] ?? null)} />
                <p className={`text-sm ${err("music") ? "text-danger font-semibold" : "text-slate"}`}>{err("music") ?? t("musicHelp")}</p>
                {check("musicRights", t("musicRights"), musicRights, setMusicRights)}
              </div>}
            </fieldset>
          </>}

          {name === "rsvp" && <>
            {check("allowCompanions", t("allowCompanions"), input.allowCompanions, (v) => set("allowCompanions", v))}
            {input.allowCompanions && <div><label htmlFor="max" className="block mb-1.5">{t("maxGuests")}</label>
              <select id="max" className="field max-w-32" value={input.maxGuests} onChange={(e) => set("maxGuests", Number(e.target.value))}>
                {Array.from({ length: limits.guestsPerRsvp - 1 }, (_, i) => <option key={i} value={i + 2}>{i + 2}</option>)}
              </select></div>}
            {check("allowChildren", t("allowChildren"), input.allowChildren, (v) => set("allowChildren", v))}
            {check("rsvpPerEvent", t("rsvpPerEvent"), input.rsvpPerEvent, (v) => set("rsvpPerEvent", v), t("rsvpPerEventHelp"))}
          </>}

          {name === "contact" && <>
            {text("email", t("email"), contact.email, (v) => setContact({ ...contact, email: v }), { type: "email", dir: "ltr", autoComplete: "email", help: t("emailHelp"), max: 254 })}
            {text("phone", t("phone"), contact.phone, (v) => setContact({ ...contact, phone: v }), { type: "tel", dir: "ltr", autoComplete: "tel", max: 30 })}
            {check("consent", t("consent"), contact.consent, (v) => setContact({ ...contact, consent: v }), <a className="link" href={`/${lang}/confidentialite`} target="_blank" rel="noopener">{t("readPrivacy")}</a>)}
            <div className="sr-only" aria-hidden="true"><label>Website<input ref={trap} tabIndex={-1} autoComplete="off" /></label></div>
          </>}
        </div>

        {Object.keys(errors).length > 0 && <p role="alert" className="mt-6 text-danger font-semibold">{err("form") ?? te("summary")}</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          {!editing && step > 0 && <button type="button" className="btn btn-quiet" onClick={() => { setErrors({}); goTo(step - 1); }}>{t("back")}</button>}
          <button className="btn" disabled={sending}>{sending ? t("saving") : editing ? t("save") : step === steps.length - 1 ? t("submit") : t("next")}</button>
          <button type="button" className="btn btn-quiet lg:hidden" onClick={() => setShowPreview(true)}>{t("showPreview")}</button>
        </div>
      </form>

      <aside className={showPreview ? "fixed inset-0 z-50 bg-white flex flex-col lg:static lg:block" : "hidden lg:block lg:sticky lg:top-6"} aria-label={t("preview")}>
        <iframe ref={frame} src="/cadre" title={t("preview")} className="w-full flex-1 lg:h-[44rem] lg:rounded-[2rem] lg:border-8 border-ink bg-white" />
        <button type="button" className="btn m-3 lg:hidden" onClick={() => setShowPreview(false)}>{t("hidePreview")}</button>
      </aside>
    </div>
  );
}
