import { isStorageKey, storage } from "@/server/storage";

export async function GET(req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  const data = isStorageKey(key) ? await storage.get(key) : null;
  if (!data) return new Response("Introuvable", { status: 404 });
  const headers: Record<string, string> = {
    "Content-Type": key.endsWith(".webp") ? "image/webp" : "audio/mpeg",
    "Accept-Ranges": "bytes",
    // Courte durée : après la purge, les copies intermédiaires disparaissent vite.
    "Cache-Control": "private, max-age=86400",
    "X-Robots-Tag": "noindex",
  };
  // Safari exige les requêtes partielles pour lire un son.
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (m && (m[1] || m[2])) {
    const start = m[1] ? Number(m[1]) : Math.max(0, data.length - Number(m[2]));
    const end = m[1] && m[2] ? Math.min(Number(m[2]), data.length - 1) : data.length - 1;
    if (start > end || start >= data.length) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${data.length}` } });
    }
    return new Response(new Uint8Array(data.subarray(start, end + 1)), {
      status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${data.length}`, "Content-Length": String(end - start + 1) },
    });
  }
  return new Response(new Uint8Array(data), { headers: { ...headers, "Content-Length": String(data.length) } });
}
