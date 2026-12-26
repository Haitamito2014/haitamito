import { limits } from "@/config/site";
import { fieldErrors, invitationSchema, type InvitationInput } from "@/lib/schema";
import { InputError } from "./errors";
import type { Files } from "./invitations";
import { bodyTooLarge, json } from "./request";

const MAX_BODY = limits.photoBytes + limits.musicBytes + 200_000;

export interface ParsedForm { input: InvitationInput; form: FormData; files: Files }

/** Lit le formulaire d'invitation, à la création comme à la modification. */
export async function parseInvitationForm(req: Request): Promise<ParsedForm | Response> {
  if (bodyTooLarge(req, MAX_BODY)) return json({ errors: { form: "tooBig" } }, 413);
  let form: FormData;
  let raw: unknown;
  try {
    form = await req.formData();
    raw = JSON.parse(String(form.get("data")));
  } catch {
    return json({ errors: { form: "unknown" } }, 400);
  }
  const parsed = invitationSchema.safeParse(raw);
  if (!parsed.success) return json({ errors: fieldErrors(parsed.error) }, 422);
  const file = (name: string) => { const f = form.get(name); return f instanceof File && f.size > 0 ? f : null; };
  const files = { photo: file("photo"), music: file("music") };
  if (files.music && form.get("musicRights") !== "true") return json({ errors: { musicRights: "consentRequired" } }, 422);
  return { input: parsed.data, form, files };
}

export function inputErrorResponse(e: unknown): Response {
  if (e instanceof InputError) return json({ errors: { [e.field]: e.code } }, 422);
  console.error(e);
  return json({ errors: { form: "unknown" } }, 500);
}
