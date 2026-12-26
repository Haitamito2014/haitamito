import { config as floral } from "./floral/config";
import { config as ivoireOr } from "./ivoire-or/config";
import { config as noirBlanc } from "./noir-blanc/config";
import type { TemplateConfig } from "./types";
import { config as zellige } from "./zellige/config";

/** Ajouter un modèle : l'importer ici et dans registry.tsx. */
export const templateList: TemplateConfig[] = [zellige, ivoireOr, floral, noirBlanc];
export const templateConfigs: Record<string, TemplateConfig> = Object.fromEntries(templateList.map((t) => [t.id, t]));
