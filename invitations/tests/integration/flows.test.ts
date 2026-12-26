import sharp from "sharp";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { addDays, moroccoDay } from "@/lib/dates";
import { db } from "@/server/db";
import { queueLinkRecovery } from "@/server/email";
import { createDraft, findByToken, findLive, toInput, updateInvitation } from "@/server/invitations";
import { runMaintenance } from "@/server/maintenance";
import { cancelOrder, confirmPayment, declarePayment, openOrder, setSuspended } from "@/server/orders";
import { allow } from "@/server/ratelimit";
import { listRsvps, saveRsvp, toCsv, totals } from "@/server/rsvps";
import { saveSettings } from "@/server/settings";
import { salesStats } from "@/server/stats";
import { storage } from "@/server/storage";
import { manageToken } from "@/server/tokens";
import { demoInput } from "@/templates/demo";

const customer = { email: "hote@example.test", phone: "", locale: "fr" as const, consent: true as const };
const draft = (over = {}, files = {}) => createDraft({ ...demoInput("zellige"), ...over }, customer, files);
const paid = async (over = {}) => {
  const inv = await draft(over);
  const order = await openOrder(inv.id, []);
  await confirmPayment(order.id, { provider: "manual" });
  return { inv: (await findByToken(manageToken(inv)))!, order };
};
const answer = { name: "Karima", attending: true, adults: 2, children: 1, eventIds: [] as string[], consent: true as const };

beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE "Customer","Invitation","Order","Setting","PriceOption","AuditLog","RateLimit","Template" CASCADE');
  await db.template.createMany({ data: [{ id: "zellige" }, { id: "floral" }, { id: "ivoire-or", active: false }] });
});
afterAll(() => db.$disconnect());

describe("création", () => {
  it("garde le brouillon invisible pour les invités", async () => {
    const inv = await draft();
    expect(inv.status).toBe("DRAFT");
    expect(await findLive(inv.slug)).toBeNull();
    expect((await findByToken(manageToken(inv)))?.id).toBe(inv.id);
    expect(await findByToken(`${inv.id.replaceAll("-", "")}.${"a".repeat(32)}`)).toBeNull();
  });
  it("refuse une date passée et un modèle retiré", async () => {
    const past = demoInput("zellige").events.map((e) => ({ ...e, date: "2020-01-01" }));
    await expect(draft({ events: past })).rejects.toMatchObject({ code: "datePast" });
    await expect(draft({ templateId: "ivoire-or" })).rejects.toMatchObject({ code: "templateUnavailable" });
  });
  it("réencode la photo, retire ses métadonnées et refuse un faux fichier", async () => {
    const jpeg = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "red" } })
      .withExif({ IFD0: { Copyright: "secret" } }).jpeg().toBuffer();
    const inv = await draft({}, { photo: new File([new Uint8Array(jpeg)], "p.jpg") });
    const meta = await sharp((await storage.get(inv.photoKey!))!).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
    expect(meta.width).toBeLessThanOrEqual(1080);
    await expect(draft({}, { photo: new File(["<svg/>"], "p.jpg") })).rejects.toMatchObject({ code: "photoInvalid" });
    await expect(draft({}, { music: new File(["x".repeat(5000)], "m.mp3") })).rejects.toMatchObject({ code: "musicInvalid" });
  });
});

describe("paiement", () => {
  it("fige le prix de l'admin et active une seule fois, même en double clic", async () => {
    await saveSettings({ priceCentimes: 7500 });
    const inv = await draft();
    const [a, b] = await Promise.all([openOrder(inv.id, []), openOrder(inv.id, [])]);
    expect(a.id).toBe(b.id);
    await saveSettings({ priceCentimes: 9900 });
    expect((await openOrder(inv.id, [])).amount).toBe(7500);
    await declarePayment(inv.id);
    expect(await findLive(inv.slug)).toBeNull();

    const results = await Promise.all([1, 2, 3].map(() => confirmPayment(a.id, { provider: "manual" })));
    expect(results.filter((r) => r === "activated")).toHaveLength(1);
    expect(await db.payment.count()).toBe(1);
    expect(await findLive(inv.slug)).not.toBeNull();
    expect(await db.emailOutbox.count({ where: { kind: "INVITATION_ACTIVATED" } })).toBe(1);
  });
  it("refuse un montant ou une devise différents, et une commande annulée", async () => {
    const inv = await draft();
    const order = await openOrder(inv.id, []);
    expect(await confirmPayment(order.id, { provider: "cmi", amount: 1 })).toBe("refused");
    expect(await confirmPayment(order.id, { provider: "cmi", amount: 5000, currency: "EUR" })).toBe("refused");
    await cancelOrder(order.id);
    expect(await confirmPayment(order.id, { provider: "manual" })).toBe("refused");
    expect(await findLive(inv.slug)).toBeNull();
  });
  it("ajoute les options actives et ignore les autres", async () => {
    const on = await db.priceOption.create({ data: { labelFr: "A", labelAr: "أ", amount: 2000, active: true } });
    const off = await db.priceOption.create({ data: { labelFr: "B", labelAr: "ب", amount: 100, active: false } });
    expect((await openOrder((await draft()).id, [on.id, off.id])).amount).toBe(7000);
  });
  it("suspend et rétablit une invitation, et compte les ventes", async () => {
    const { inv } = await paid();
    await setSuspended(inv.id, true);
    expect(await findLive(inv.slug)).toBeNull();
    await setSuspended(inv.id, false);
    expect(await findLive(inv.slug)).not.toBeNull();
    const s = await salesStats();
    expect(s.byDay.at(-1)).toMatchObject({ day: moroccoDay(), count: 1, amount: 5000 });
  });
});

describe("réponses", () => {
  it("compte par événement et remplace une réponse au lieu de la doubler", async () => {
    const { inv } = await paid();
    const [henna, wedding] = inv.events;
    const id = await saveRsvp(inv, { ...answer, eventIds: [wedding!.id] });
    await saveRsvp(inv, { ...answer, name: "Omar", children: 0, eventIds: [henna!.id, wedding!.id] });
    await saveRsvp(inv, { ...answer, name: "Absent", attending: false });
    let t = totals(await listRsvps(inv.id), inv.events.map((e) => e.id));
    expect(t).toMatchObject({ people: 5, adults: 4, children: 1, accepted: 2, declined: 1, perEvent: { [henna!.id]: 2, [wedding!.id]: 5 } });
    expect(await saveRsvp(inv, { ...answer, id, adults: 1, children: 0, eventIds: [wedding!.id] })).toBe(id);
    t = totals(await listRsvps(inv.id), []);
    expect(t).toMatchObject({ people: 3, accepted: 2 });
    expect(toCsv(inv, await listRsvps(inv.id), "fr").split("\r\n")).toHaveLength(5);
  });
  it("respecte les choix de l'hôte", async () => {
    const { inv } = await paid({ allowCompanions: false, rsvpPerEvent: false });
    await saveRsvp(inv, { ...answer, adults: 1, children: 0 });
    const [r] = await listRsvps(inv.id);
    expect(r).toMatchObject({ adults: 1, children: 0 });
    expect(r!.events).toHaveLength(2);
    const { inv: other } = await paid({ maxGuests: 2 });
    await expect(saveRsvp(other, { ...answer, eventIds: [other.events[0]!.id] })).rejects.toMatchObject({ code: "tooManyGuests" });
    // Un événement d'une autre invitation n'est pas accepté.
    await expect(saveRsvp(other, { ...answer, children: 0, eventIds: [inv.events[0]!.id] })).rejects.toMatchObject({ code: "chooseEvent" });
  });
  it("ne modifie pas une réponse d'une autre invitation", async () => {
    const { inv: a } = await paid();
    const { inv: b } = await paid();
    const id = await saveRsvp(a, { ...answer, eventIds: [a.events[0]!.id] });
    expect(await saveRsvp(b, { ...answer, id, name: "Pirate", eventIds: [b.events[0]!.id] })).not.toBe(id);
    expect((await listRsvps(a.id))[0]!.name).toBe("Karima");
  });
  it("limite le débit", async () => {
    const r = [];
    for (let i = 0; i < 4; i++) r.push(await allow("t", "ip", 3, 60));
    expect(r).toEqual([true, true, true, false]);
    expect(await allow("t", "autre", 3, 60)).toBe(true);
  });
});

describe("modification", () => {
  it("se voit tout de suite et garde les réponses des événements conservés", async () => {
    const { inv } = await paid();
    await saveRsvp(inv, { ...answer, eventIds: inv.events.map((e) => e.id) });
    const input = toInput(inv);
    await updateInvitation(inv, { ...input, events: [{ ...input.events[1]!, venueFr: "Nouveau palais" }] }, {});
    const live = (await findLive(inv.slug))!;
    expect(live.events).toHaveLength(1);
    expect(live.events[0]).toMatchObject({ id: inv.events[1]!.id, venueFr: "Nouveau palais" });
    expect((await listRsvps(inv.id))[0]!.events).toHaveLength(1);
  });
});

describe("conservation des données", () => {
  it("efface tout après le délai et garde la vente anonyme", async () => {
    const jpeg = await sharp({ create: { width: 50, height: 50, channels: 3, background: "red" } }).jpeg().toBuffer();
    const inv = await draft({}, { photo: new File([new Uint8Array(jpeg)], "p.jpg") });
    const order = await openOrder(inv.id, []);
    await confirmPayment(order.id, { provider: "manual" });
    await saveRsvp(inv, { ...answer, eventIds: [inv.events[0]!.id] });

    const at = (days: number) => new Date(`${addDays(inv.lastEventDate, days)}T12:00:00Z`);
    expect((await runMaintenance(at(150))).purged).toBe(0);
    expect((await runMaintenance(at(190))).purged).toBe(1);
    expect([await db.invitation.count(), await db.rsvp.count(), await db.customer.count(), await db.event.count(), await db.emailOutbox.count()]).toEqual([0, 0, 0, 0, 0]);
    expect(await storage.get(inv.photoKey!)).toBeNull();
    expect(await db.order.findUnique({ where: { id: order.id } })).toMatchObject({ status: "PAID", amount: 5000, invitationId: null });
  });
  it("supprime les brouillons abandonnés, pas ceux dont le paiement est déclaré", async () => {
    const abandoned = await draft();
    const declared = await draft();
    await openOrder(declared.id, []);
    await declarePayment(declared.id);
    await runMaintenance(new Date(Date.now() + 31 * 86_400_000));
    expect(await db.invitation.findUnique({ where: { id: abandoned.id } })).toBeNull();
    expect(await db.invitation.findUnique({ where: { id: declared.id } })).not.toBeNull();
  });
  it("retrouve le lien sans dire si l'adresse existe", async () => {
    await draft();
    await queueLinkRecovery("inconnu@example.test");
    expect(await db.emailOutbox.count({ where: { kind: "LINK_RECOVERY" } })).toBe(0);
    await queueLinkRecovery(customer.email);
    expect(await db.emailOutbox.count({ where: { kind: "LINK_RECOVERY" } })).toBe(1);
  });
});
