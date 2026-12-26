import { templateConfigs } from "@/templates/configs";
import { db } from "./db";

export async function activeTemplates() {
  const rows = await db.template.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
  return rows.flatMap((r) => templateConfigs[r.id] ?? []);
}
