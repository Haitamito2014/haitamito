import { env } from "@/server/env";
import { getProvider } from "@/server/payments";

/** Retour du navigateur : informatif seulement, il n'active jamais rien. */
async function back(_req: Request, { params }: { params: Promise<{ provider: string }> }) {
  if (!getProvider((await params).provider)?.isEnabled()) return new Response("Indisponible", { status: 503 });
  return Response.redirect(`${env.appUrl}/fr/paiement-retour`, 303);
}
export { back as GET, back as POST };
