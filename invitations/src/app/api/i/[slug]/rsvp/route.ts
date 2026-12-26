import { randomUUID } from "node:crypto";
import { fieldErrors, rsvpSchema } from "@/lib/schema";
import { InputError } from "@/server/errors";
import { findLive } from "@/server/invitations";
import { allow } from "@/server/ratelimit";
import { bodyTooLarge, clientIp, json } from "@/server/request";
import { saveRsvp } from "@/server/rsvps";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (bodyTooLarge(req, 10_000)) return json({ error: "unknown" }, 413);
  const inv = await findLive((await params).slug);
  if (!inv) return json({ error: "unknown" }, 404);
  // Large : au Maroc, beaucoup de téléphones partagent la même adresse IP mobile.
  if (!(await allow("rsvp", `${inv.id}:${clientIp(req.headers)}`, 30, 600))) return json({ error: "rateLimited" }, 429);
  let raw: unknown;
  try { raw = await req.json(); } catch { return json({ error: "unknown" }, 400); }
  // Champ piège : le robot croit avoir réussi.
  if (raw && typeof raw === "object" && "website" in raw && raw.website) return json({ id: randomUUID() }, 201);
  const parsed = rsvpSchema.safeParse(raw);
  if (!parsed.success) {
    const errors = fieldErrors(parsed.error);
    return json({ error: errors.name ? "required" : errors.consent ? "consentRequired" : "unknown" }, 422);
  }
  try {
    return json({ id: await saveRsvp(inv, parsed.data) }, 201);
  } catch (e) {
    if (e instanceof InputError) return json({ error: e.code }, 422);
    console.error(e);
    return json({ error: "unknown" }, 500);
  }
}
