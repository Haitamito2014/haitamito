import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { measureWeight } from "./poids";

const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

test("création, paiement validé, activation, réponse d'un invité, suivi", async ({ page, browser }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  // 1. Création, sans compte
  await page.goto("/fr");
  await page.getByRole("link", { name: "Choisir ce modèle" }).first().click();
  await expect(page.getByRole("heading", { name: "Modèle" })).toBeVisible();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page.getByText("Ce champ est obligatoire.").first()).toBeVisible();
  await page.getByLabel("Premier prénom, en français").fill("Nora");
  await page.getByLabel("Deuxième prénom, en français").fill("Ilyas");
  await page.getByLabel("Premier prénom, en arabe").fill("نورة");
  await page.getByLabel("Deuxième prénom, en arabe").fill("إلياس");
  await page.getByRole("button", { name: "Voir l'aperçu" }).click();
  const frame = page.frameLocator("iframe");
  await expect(frame.getByRole("heading", { level: 1 })).toContainText("Nora");
  await expect(frame.locator(".iv-watermark")).toBeVisible();
  await page.getByRole("button", { name: "Fermer l'aperçu" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();

  await page.getByLabel("Date").fill(day(41));
  await page.getByLabel("Heure (au Maroc)").fill("20:00");
  await page.getByLabel("Lieu, en français").fill("Palais Test");
  await page.getByLabel("Adresse").fill("Fès");
  await page.getByRole("button", { name: "Ajouter un événement" }).click();
  await page.getByLabel("Date").nth(1).fill(day(40));
  await page.getByLabel("Heure (au Maroc)").nth(1).fill("17:00");
  await page.getByLabel("Lieu, en français").nth(1).fill("Maison");
  await page.getByRole("button", { name: "Continuer" }).click();

  const photo = await sharp({ create: { width: 2400, height: 3000, channels: 3, background: "#b98" } }).jpeg().toBuffer();
  await page.getByLabel("Photo", { exact: true }).setInputFiles({ name: "p.jpg", mimeType: "image/jpeg", buffer: photo });
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByLabel("E-mail").fill("nora@example.test");
  await page.getByRole("button", { name: "Enregistrer et passer au paiement" }).click();
  await expect(page.getByText("Cochez cette case pour continuer.")).toBeVisible();
  await page.getByLabel(/J'accepte que ces informations/).check();
  await page.getByRole("button", { name: "Enregistrer et passer au paiement" }).click();

  // 2. Paiement manuel
  await expect(page).toHaveURL(/\/fr\/gerer\//);
  const manage = page.url();
  await page.getByRole("button", { name: "Commander" }).click();
  await expect(page.getByTestId("total")).toHaveText(/50\sDH/);
  const reference = (await page.getByTestId("reference").textContent())!;
  await page.goto(`/apercu/${manage.split("/").pop()}`);
  await expect(page.locator(".iv-watermark")).toBeVisible();
  await page.goto(manage);
  await page.getByRole("button", { name: "J'ai payé" }).click();
  await expect(page.getByText(/Paiement signalé/)).toBeVisible();

  // 3. Validation par l'admin
  const admin = await (await browser.newContext()).newPage();
  await admin.goto("/admin/commandes");
  await expect(admin).toHaveURL(/connexion/);
  await admin.getByLabel("E-mail").fill("admin@example.test");
  await admin.getByLabel("Mot de passe").fill("motdepasse-test-123");
  await admin.getByRole("button", { name: "Se connecter" }).click();
  await admin.getByRole("link", { name: /à vérifier/ }).click();
  const row = admin.getByTestId(`order-${reference}`);
  await row.getByRole("button", { name: "Valider le paiement" }).click();
  await expect(row.getByText("Payée", { exact: true })).toBeVisible();

  // 4. L'invitation est en ligne
  await page.goto(manage);
  await expect(page.getByText("En ligne")).toBeVisible();
  const link = (await page.getByTestId("public-link").textContent())!;
  expect(link).toMatch(/\/i\/nora-ilyas-[a-z2-9]{6}$/);
  expect(await page.getByRole("link", { name: "Partager sur WhatsApp" }).getAttribute("href")).toContain(encodeURIComponent(link));

  // 5. Un invité répond
  const guest = await (await browser.newContext({ ...info.project.use })).newPage();
  guest.on("pageerror", (e) => errors.push(e.message));
  const weight = await measureWeight(guest);
  await guest.goto(link);
  await expect(guest.locator(".iv-watermark")).toHaveCount(0);
  await guest.getByRole("button", { name: "Ouvrir l'invitation" }).click();
  await expect(guest.locator(".iv-envelope")).toHaveCount(0);
  await expect(guest.getByText("Palais Test")).toBeVisible();
  await expect(guest.getByRole("timer")).toContainText(/\d\djours/);
  await guest.waitForLoadState("networkidle");
  const bytes = weight();
  console.log(`Poids de l'invitation avec photo, hors musique : ${Math.round(bytes / 1024)} Ko`);
  expect(bytes).toBeGreaterThan(50_000);
  expect(bytes).toBeLessThan(1_500_000);

  await guest.getByRole("button", { name: "العربية" }).click();
  await expect(guest.getByRole("heading", { level: 1 })).toContainText("نورة");
  await expect(guest.locator(".iv")).toHaveAttribute("dir", "rtl");
  await guest.getByRole("button", { name: "Français" }).click();

  await guest.getByLabel("Votre nom").fill("Hajar");
  await guest.getByText("Je serai présent").click();
  await guest.getByRole("group", { name: "Adultes" }).getByRole("button", { name: "Plus" }).click();
  await guest.getByLabel("Henné").uncheck();
  await guest.getByRole("button", { name: "Envoyer ma réponse" }).click();
  await expect(guest.getByText("Cochez la case")).toBeVisible();
  await guest.getByLabel(/J'accepte que ma réponse/).check();
  await guest.getByRole("button", { name: "Envoyer ma réponse" }).click();
  await expect(guest.getByText("votre présence est confirmée")).toBeVisible();
  await guest.reload();
  await guest.getByRole("button", { name: "Ouvrir l'invitation" }).click();
  await expect(guest.getByText("votre présence est confirmée")).toBeVisible();

  // 6. Suivi, export et modification immédiate
  await page.reload();
  await expect(page.getByTestId("people")).toHaveText("2");
  const csv = await (await page.request.get(`/api/manage/${manage.split("/").pop()}/csv`)).text();
  expect(csv).toContain('"Hajar";"oui";"2";"0";"2"');
  await page.getByRole("link", { name: "Modifier", exact: true }).click();
  await page.getByRole("tab", { name: "Événements" }).click();
  await page.getByLabel("Lieu, en français").first().fill("Palais Modifié");
  await page.getByRole("button", { name: "Enregistrer les modifications" }).click();
  await expect(page.getByText("Les modifications sont enregistrées.")).toBeVisible();
  await guest.reload();
  await expect(guest.getByText("Palais Modifié")).toBeAttached();
  await expect(guest.locator("header img")).toBeAttached();
  expect(errors).toEqual([]);
});
