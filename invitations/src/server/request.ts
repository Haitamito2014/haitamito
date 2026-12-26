/**
 * Dernière adresse de X-Forwarded-For : c'est celle ajoutée par notre proxy,
 * les précédentes peuvent être inventées par le visiteur.
 */
export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

/** Refuse avant lecture un corps trop gros ou de taille inconnue. */
export function bodyTooLarge(req: Request, max: number): boolean {
  const length = Number(req.headers.get("content-length") ?? Number.NaN);
  return !Number.isFinite(length) || length > max;
}
