import { expect, test } from "@playwright/test";
import { measureWeight } from "./poids";

const slug = "yasmine-adam-demo";

test("aperçu WhatsApp, calendrier et QR", async ({ page, request }) => {
  await page.goto(`/i/${slug}`);
  const og = (p: string) => page.locator(`meta[property="og:${p}"]`).getAttribute("content");
  expect(await og("title")).toBe("Yasmine & Adam");
  const image = await request.get((await og("image"))!);
  expect(image.headers()["content-type"]).toBe("image/jpeg");
  expect((await image.body()).length).toBeLessThan(300_000);
  await page.getByRole("button", { name: "Ouvrir l'invitation" }).click();
  const ics = await request.get((await page.getByRole("link", { name: "Ajouter au calendrier" }).first().getAttribute("href"))!);
  expect(ics.headers()["content-type"]).toContain("text/calendar");
  expect(await ics.text()).toMatch(/DTSTART:\d{8}T\d{6}\r\n/);
  await expect(page.getByRole("link", { name: "Itinéraire" }).first()).toHaveAttribute("href", /google\.com\/maps/);
});

test("champ piège, consentement et limite de débit", async ({ request }) => {
  // Adresses nouvelles à chaque passage : le compteur reste en base entre deux lancements.
  const net = `2001:db8:${Date.now().toString(16).slice(-4)}:${Math.floor(Math.random() * 65_535).toString(16)}`;
  const post = (data: object, ip = `${net}::1`) => request.post(`/api/i/${slug}/rsvp`, { data, headers: { "x-forwarded-for": ip } });
  const ok = { name: "Robot", attending: false, adults: 1, children: 0, eventIds: [], consent: true };
  expect((await post({ ...ok, consent: false })).status()).toBe(422);
  expect((await post({ ...ok, website: "http://spam" })).status()).toBe(201);
  const codes = [];
  for (let i = 0; i < 32; i++) codes.push((await post({ ...ok, website: "x" })).status());
  expect(codes.at(-1)).toBe(429);
  expect((await post({ ...ok, website: "x" }, `${net}::2`)).status()).toBe(201);
});

test("accès refusés par défaut", async ({ page, request }) => {
  for (const p of ["/admin", "/admin/commandes", "/admin/modeles", "/admin/reglages"]) {
    await page.goto(p);
    await expect(page).toHaveURL(/\/admin\/connexion/);
  }
  expect((await request.get(`/fr/gerer/${"0".repeat(32)}.${"a".repeat(32)}`)).status()).toBe(404);
  expect((await request.get("/i/inconnue-abcdef")).status()).toBe(404);
  expect((await request.get("/media/..%2f..%2f.env")).status()).toBe(404);
  expect((await request.post("/api/payments/cmi/callback", { form: { a: "1" } })).status()).toBe(503);
  expect((await request.post("/api/payments/manual/callback", { form: { a: "1" } })).status()).not.toBe(200);
  const h = (await request.get("/fr")).headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'self'");
});

for (const lang of ["fr", "ar"]) {
  for (const id of ["zellige", "ivoire-or", "floral", "noir-blanc"]) {
    test(`modèle ${id} en ${lang} : s'ouvre, tient dans l'écran, léger`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
      const weight = await measureWeight(page);
      await page.setViewportSize({ width: 360, height: 700 });
      await page.goto(`/demo/${id}?lang=${lang}`);
      await expect(page.locator(".iv")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
      await page.locator(".iv-seal").click();
      await expect(page.locator(".iv-envelope")).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await page.waitForLoadState("networkidle");
      const bytes = weight();
      expect(bytes).toBeGreaterThan(50_000);
      expect(bytes).toBeLessThan(1_000_000);
      console.log(id, lang, Math.round(bytes / 1024), "Ko");
      expect(errors).toEqual([]);
    });
  }
}

test("pages publiques en arabe et en français, sans débordement", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  for (const lang of ["fr", "ar"]) {
    for (const p of ["", "/creer", "/lien-perdu", "/mentions-legales", "/confidentialite"]) {
      await page.goto(`/${lang}${p}`);
      await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${lang}${p}`).toBeLessThanOrEqual(360);
    }
  }
  await expect(page.getByText("يُستكمل").first()).toBeVisible();
});
