import type { TemplateConfig } from "../types";

export const config: TemplateConfig = {
  id: "noir-blanc",
  name: { fr: "Noir & Blanc", ar: "أبيض وأسود" },
  description: { fr: "Grande typographie coufique, une étoile, rien de plus.", ar: "خط كوفي كبير ونجمة واحدة، لا أكثر." },
  theme: {
    paper: "#ffffff", ink: "#0d0d0d", muted: "#5b5b5b", accent: "#0d0d0d", onAccent: "#ffffff", line: "#0d0d0d",
    envelope: "#141414", envelopeDark: "#000000", seal: "#ffffff",
  },
  og: { fontFile: "ReemKufi_600SemiBold.ttf", fontName: "Reem Kufi", background: "#0d0d0d", ink: "#ffffff", accent: "#ffffff" },
};
