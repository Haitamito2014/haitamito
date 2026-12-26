import { inputErrorResponse, parseInvitationForm } from "@/server/form";
import { findByToken, updateInvitation } from "@/server/invitations";
import { allow } from "@/server/ratelimit";
import { json } from "@/server/request";

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const inv = await findByToken((await params).token);
  if (!inv) return json({ errors: { form: "unknown" } }, 404);
  if (!(await allow("edit", inv.id, 60, 3600))) return json({ errors: { form: "rateLimited" } }, 429);
  const parsed = await parseInvitationForm(req);
  if (parsed instanceof Response) return parsed;
  try {
    await updateInvitation(inv, parsed.input, parsed.files, {
      photo: parsed.form.get("removePhoto") === "true", music: parsed.form.get("removeMusic") === "true",
    });
    return json({ ok: true });
  } catch (e) {
    return inputErrorResponse(e);
  }
}
