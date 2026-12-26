import type { TemplateConfig } from "../types";

export const config: TemplateConfig = {
  id: "floral",
  name: { fr: "Bougainvillier", ar: "الجهنمية" },
  description: { fr: "Branches de bougainvillier, comme sur un mur de médina.", ar: "أغصان الجهنمية كما على جدران المدينة القديمة." },
  theme: {
    paper: "#fffafb", ink: "#43203a", muted: "#785a6e", accent: "#a81f63", onAccent: "#ffffff", line: "#ecc9d9",
    envelope: "#f3d3e0", envelopeDark: "#e9bed0", seal: "#a81f63",
  },
  og: { fontFile: "Amiri_700Bold.ttf", fontName: "Amiri", background: "#fdeff4", ink: "#43203a", accent: "#c02e76" },
};
