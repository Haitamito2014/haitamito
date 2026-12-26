import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { templateList } from "@/templates/configs";

/** Vignettes de la galerie. Le site doit tourner sur APP_URL. */
const base = process.env.APP_URL ?? "http://localhost:3000";
await mkdir("public/previews", { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
await Promise.all(templateList.flatMap(({ id }) => ["fr", "ar"].map(async (lang) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2 });
  await page.goto(`${base}/demo/${id}?lang=${lang}&ouvert=1`);
  await page.addStyleTag({ content: ".iv-tools,.iv-choose,nextjs-portal{display:none!important}" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await sharp(await page.screenshot()).resize({ width: 600 }).webp({ quality: 80 }).toFile(`public/previews/${id}-${lang}.webp`);
})));
await browser.close();
