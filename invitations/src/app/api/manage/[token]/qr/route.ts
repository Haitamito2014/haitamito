import QRCode from "qrcode";
import { env } from "@/server/env";
import { findByToken } from "@/server/invitations";

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const inv = await findByToken((await params).token);
  if (!inv || inv.status !== "ACTIVE") return new Response("Introuvable", { status: 404 });
  const png = await QRCode.toBuffer(`${env.appUrl}/i/${inv.slug}`, { width: 1024, margin: 3, errorCorrectionLevel: "M" });
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png", "Content-Disposition": `attachment; filename="qr-${inv.slug}.png"`, "Cache-Control": "no-store" },
  });
}
