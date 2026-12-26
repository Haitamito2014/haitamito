import { customerSchema, fieldErrors } from "@/lib/schema";
import { inputErrorResponse, parseInvitationForm } from "@/server/form";
import { createDraft } from "@/server/invitations";
import { allow } from "@/server/ratelimit";
import { clientIp, json } from "@/server/request";
import { manageToken } from "@/server/tokens";

export async function POST(req: Request) {
  if (!(await allow("draft", clientIp(req.headers), 15, 3600))) return json({ errors: { form: "rateLimited" } }, 429);
  const parsed = await parseInvitationForm(req);
  if (parsed instanceof Response) return parsed;
  let raw: unknown = null;
  try { raw = JSON.parse(String(parsed.form.get("customer"))); } catch { /* refusé par le schéma */ }
  const customer = customerSchema.safeParse(raw);
  if (!customer.success) return json({ errors: fieldErrors(customer.error) }, 422);
  if (parsed.form.get("website")) return json({ errors: { form: "unknown" } }, 400);
  // Évite d'inonder l'adresse d'un tiers.
  if (!(await allow("draft-mail", customer.data.email, 6, 86_400))) return json({ errors: { form: "rateLimited" } }, 429);
  try {
    const inv = await createDraft(parsed.input, customer.data, parsed.files);
    return json({ token: manageToken(inv) }, 201);
  } catch (e) {
    return inputErrorResponse(e);
  }
}
