import path from "node:path";
import sharp from "sharp";
import { formatDate, type Lang } from "@/lib/dates";
import { ui } from "@/templates/labels";
import { starPath } from "@/templates/shared/ornaments";
import type { InvitationData, TemplateConfig } from "@/templates/types";

const W = 1200;
const H = 630;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Pango met en forme l'arabe correctement, ce que ne font pas tous les moteurs d'image. */
async function line(config: TemplateConfig, text: string, size: number, color: string, maxWidth: number) {
  const { data, info } = await sharp({
    text: {
      text: `<span foreground="${color}">${esc(text)}</span>`, rgba: true, dpi: 72, wrap: "none",
      font: `${config.og.fontName} ${size}`, fontfile: path.join(process.cwd(), "assets/fonts", config.og.fontFile),
    },
  }).png().toBuffer({ resolveWithObject: true });
  if (info.width <= maxWidth) return { data, width: info.width, height: info.height };
  const r = await sharp(data).resize({ width: maxWidth }).toBuffer({ resolveWithObject: true });
  return { data: r.data, width: r.info.width, height: r.info.height };
}

export async function ogImage(config: TemplateConfig, view: InvitationData): Promise<Buffer> {
  const lang = (view.locales[0] ?? "fr") as Lang;
  const other = lang === "fr" ? "ar" : "fr";
  const { background, ink, accent } = config.og;
  const names = [view.name1, view.name2].map((n) => n[lang] || n[other]).filter(Boolean).join(` ${ui[lang].and} `);
  const lines = await Promise.all([
    line(config, ui[lang].invited, 40, accent, 900),
    line(config, names, 118, ink, 980),
    line(config, view.events[0] ? formatDate(view.events[0].date, lang) : " ", 46, ink, 900),
  ]);
  const gap = 46;
  let top = Math.round((H - lines.reduce((n, l) => n + l.height, 0) - gap * 2) / 2);
  const layers = lines.map((l) => {
    const layer = { input: l.data, left: Math.round((W - l.width) / 2), top };
    top += l.height + gap;
    return layer;
  });
  const stars = [[0, 0], [W, 0], [0, H], [W, H]]
    .flatMap(([x, y]) => [150, 112, 72].map((r) => `<path d="${starPath(x!, y!, r)}"/>`)).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${background}"/><g fill="none" stroke="${accent}" stroke-width="3">${stars}<path d="M190 28H1010M190 602H1010M28 190V440M1172 190V440"/></g></svg>`;
  return sharp(Buffer.from(svg)).composite(layers).jpeg({ quality: 84 }).toBuffer();
}
