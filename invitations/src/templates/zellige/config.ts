import type { TemplateConfig } from "../types";

export const config: TemplateConfig = {
  id: "zellige",
  name: { fr: "Zellige", ar: "زليج" },
  description: { fr: "Étoiles et croix de zellige, vert de Fès et bleu cobalt.", ar: "نجوم وصلبان الزليج، أخضر فاس وأزرق كوبالت." },
  theme: {
    paper: "#f3f7f5", ink: "#10322f", muted: "#4d6965", accent: "#0c6152", onAccent: "#ffffff", line: "#b9cfc8",
    envelope: "#0c6152", envelopeDark: "#094a3f", seal: "#d6962a",
  },
  og: { fontFile: "ElMessiri_700Bold.ttf", fontName: "El Messiri", background: "#0c6152", ink: "#ffffff", accent: "#e3ab4a" },
};
