import { findLive, toView } from "@/server/invitations";
import { ogImage } from "@/server/og";
import { templateConfigs } from "@/templates/configs";

// Petite mémoire : un lien partagé dans un groupe est lu plusieurs fois.
const memory = new Map<string, Buffer>();

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const inv = await findLive((await params).slug);
  const config = inv && templateConfigs[inv.templateId];
  if (!inv || !config) return new Response("Introuvable", { status: 404 });
  const key = `${inv.id}:${inv.updatedAt.getTime()}`;
  let image = memory.get(key);
  if (!image) {
    image = await ogImage(config, toView(inv));
    if (memory.size > 100) memory.delete(memory.keys().next().value!);
    memory.set(key, image);
  }
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600" } });
}
