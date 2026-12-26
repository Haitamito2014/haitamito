import { db } from "./db";
import { fingerprint } from "./tokens";

/** Fenêtre fixe, atomique dans PostgreSQL. Renvoie false si la limite est dépassée. */
export async function allow(scope: string, subject: string, max: number, windowSeconds: number): Promise<boolean> {
  const key = `${scope}:${fingerprint(subject)}`;
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowSeconds * 1000);
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "windowStart") VALUES (${key}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."windowStart" < ${cutoff} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "windowStart" = CASE WHEN "RateLimit"."windowStart" < ${cutoff} THEN ${now} ELSE "RateLimit"."windowStart" END
    RETURNING "count"`;
  return Number(rows[0]?.count ?? 0) <= max;
}
