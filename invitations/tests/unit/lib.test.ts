import { describe, expect, it } from "vitest";
import { formatDate, moroccoDay, moroccoToEpoch, subtractMonths } from "@/lib/dates";
import { buildIcs } from "@/lib/ics";
import { formatMoney, parseMoney } from "@/lib/money";
import { customerSchema, invitationSchema, isMapsUrl, rsvpSchema } from "@/lib/schema";
import { invitationSlug, slugify } from "@/lib/slug";
import { cmiProvider } from "@/server/payments/cmi";
import { renderMail } from "@/server/email";
import { hashPassword, verifyPassword } from "@/server/password";
import { csvCell } from "@/server/rsvps";
import { manageToken, parseManageToken, signatureMatches } from "@/server/tokens";
import { looksLikeMp3 } from "@/server/uploads";
import { templateConfigs } from "@/templates/configs";
import { demoInput, demoView } from "@/templates/demo";
import fr from "@/messages/fr.json";
import ar from "@/messages/ar.json";

describe("heure marocaine", () => {
  it("applique GMT toute l'année depuis le 20/09/2026, Ramadan et été compris", () => {
    for (const day of ["2026-12-01", "2027-02-20", "2027-04-01", "2027-07-15"]) {
      // Un échec ici signifie que Node a des données de fuseau trop anciennes ou que la loi a changé.
      expect(new Date(moroccoToEpoch(day, "18:30")).toISOString()).toBe(`${day}T18:30:00.000Z`);
    }
  });
  it("applique GMT+1 avant cette date", () => {
    expect(new Date(moroccoToEpoch("2026-07-15", "18:30")).toISOString()).toBe("2026-07-15T17:30:00.000Z");
  });
  it("donne le jour marocain et retire des mois sans déborder", () => {
    expect(moroccoDay(new Date("2027-01-01T23:59:00Z"))).toBe("2027-01-01");
    expect(subtractMonths("2027-08-31", 6)).toBe("2027-02-28");
    expect(subtractMonths("2027-03-15", 6)).toBe("2026-09-15");
  });
  it("écrit les dates avec les mois marocains", () => {
    expect(formatDate("2027-07-01", "ar")).toBe("الخميس 1 يوليوز 2027");
    expect(formatDate("2027-07-01", "fr")).toBe("jeudi 1er juillet 2027");
  });
});

describe("saisies", () => {
  const valid = { ...demoInput("zellige") };
  it("accepte une invitation complète", () => expect(invitationSchema.safeParse(valid).success).toBe(true));
  it("exige un prénom dans chaque langue choisie", () => {
    expect(invitationSchema.safeParse({ ...valid, name1Ar: " " }).success).toBe(false);
    expect(invitationSchema.safeParse({ ...valid, name1Ar: "", locales: ["fr"] }).success).toBe(true);
  });
  it("refuse une date impossible et une heure fausse", () => {
    const e = valid.events[0]!;
    expect(invitationSchema.safeParse({ ...valid, events: [{ ...e, date: "2027-02-30" }] }).success).toBe(false);
    expect(invitationSchema.safeParse({ ...valid, events: [{ ...e, time: "25:00" }] }).success).toBe(false);
  });
  it("n'accepte que les liens Google Maps en HTTPS", () => {
    for (const ok of ["https://maps.app.goo.gl/abc", "https://www.google.com/maps/place/x", "https://maps.google.co.ma/?q=x"]) expect(isMapsUrl(ok)).toBe(true);
    for (const ko of ["javascript:alert(1)", "http://maps.app.goo.gl/a", "https://evil.test/maps", "https://google.com.evil.test/maps", "https://www.google.com/url?q=evil", "https://google.com@evil.test/maps"]) expect(isMapsUrl(ko)).toBe(false);
  });
  it("exige le consentement, pour l'hôte et pour l'invité", () => {
    expect(customerSchema.safeParse({ email: "a@b.ma", phone: "", locale: "fr", consent: false }).success).toBe(false);
    expect(rsvpSchema.safeParse({ name: "Ali", attending: true, adults: 1, children: 0, eventIds: [], consent: false }).success).toBe(false);
  });
  it("lit les prix sans erreur d'arrondi", () => {
    expect([parseMoney("50"), parseMoney("49,90"), parseMoney("0.29"), parseMoney("-5"), parseMoney("1e3")]).toEqual([5000, 4990, 29, null, null]);
    expect(formatMoney(4990, "fr")).toBe("49,90\u00a0DH");
  });
});

describe("liens et secrets", () => {
  it("crée un lien lisible, même depuis l'arabe", () => {
    expect(slugify("Inès & Zaïd")).toBe("ines-zaid");
    expect(invitationSlug(["سلمى", "يوسف"])).toMatch(/^slma-iousf-[a-z2-9]{6}$/);
    expect(invitationSlug(["★"])).toMatch(/^invitation-[a-z2-9]{6}$/);
  });
  it("vérifie la signature du lien de gestion et sa révocation", () => {
    const inv = { id: "3f0c1f6e-8a0b-4c55-9d3e-2b1f0a9c7d11", linkVersion: 1 };
    const parsed = parseManageToken(manageToken(inv))!;
    expect(parsed.id).toBe(inv.id);
    expect(signatureMatches(inv, parsed.signature)).toBe(true);
    expect(signatureMatches({ ...inv, linkVersion: 2 }, parsed.signature)).toBe(false);
    expect(parseManageToken("x")).toBeNull();
  });
  it("hache le mot de passe", async () => {
    const h = await hashPassword("correct horse");
    expect(await verifyPassword("correct horse", h)).toBe(true);
    expect(await verifyPassword("autre", h)).toBe(false);
  });
});

describe("sorties", () => {
  it("neutralise les formules dans le CSV", () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell(-3)).toBe('"-3"');
  });
  it("écrit un calendrier en heure flottante, lignes de 75 octets au plus", () => {
    const event = { ...demoView("zellige").events[0]!, date: "2027-02-20", time: "18:30", address: "Rue des Orangers; n° 5, ".repeat(5) };
    const ics = buildIcs({ event, names: "ياسمين و آدم", lang: "ar", url: "https://x.test/i/a", stamp: new Date(0) });
    expect(ics).toContain("DTSTART:20270220T183000\r\n");
    expect(ics).toContain("\\;");
    for (const l of ics.split("\r\n")) expect(Buffer.byteLength(l)).toBeLessThanOrEqual(75);
  });
  it("échappe le HTML des e-mails", () => {
    expect(renderMail({ to: "", lang: "fr", subject: "s", paragraphs: ["<script>"] }).html).not.toContain("<script>");
  });
  it("reconnaît un mp3 et refuse le reste", () => {
    expect(looksLikeMp3(Buffer.concat([Buffer.from("ID3"), Buffer.alloc(2000)]))).toBe(true);
    expect(looksLikeMp3(Buffer.concat([Buffer.from("<html>"), Buffer.alloc(2000)]))).toBe(false);
  });
});

describe("configuration", () => {
  it("fournit une démo pour chaque modèle", () => {
    for (const id of Object.keys(templateConfigs)) expect(demoView(id).templateId).toBe(id);
  });
  it("a les mêmes textes en français et en arabe", () => {
    const keys = (o: object, p = ""): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? keys(v, `${p}${k}.`) : [`${p}${k}`]));
    expect(keys(ar).sort()).toEqual(keys(fr).sort());
  });
  it("garde le CMI fermé tant qu'il n'est pas configuré", async () => {
    process.env.CMI_ENABLED = "true";
    expect(cmiProvider.isEnabled()).toBe(false);
    await expect(cmiProvider.verifyNotification!({ approved: "1" })).rejects.toThrow();
    delete process.env.CMI_ENABLED;
  });
});
