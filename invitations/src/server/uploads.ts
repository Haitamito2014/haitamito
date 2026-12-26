import sharp from "sharp";
import { limits } from "@/config/site";
import { randomCode } from "@/lib/slug";
import { storage } from "./storage";
import { InputError } from "./errors";

const key = (invitationId: string, ext: string) => `${invitationId}/${randomCode(24)}.${ext}`;

/** Réencode l'image : contrôle le type réel et supprime les métadonnées (GPS compris). */
export async function savePhoto(invitationId: string, file: File): Promise<string> {
  if (file.size > limits.photoBytes) throw new InputError("photo", "photoTooBig");
  const input = Buffer.from(await file.arrayBuffer());
  let output: Buffer;
  try {
    const image = sharp(input, { limitInputPixels: 60_000_000, failOn: "error" });
    const { format } = await image.metadata();
    if (!format || !["jpeg", "png", "webp"].includes(format)) throw new Error("format");
    // Descend en qualité puis en taille : l'invitation doit rester sous 1,5 Mo.
    output = Buffer.alloc(0);
    for (const [size, quality] of [[1440, 76], [1440, 55], [1100, 50], [800, 45]] as const) {
      output = await image.clone().rotate()
        .resize({ width: Math.round(size * 0.75), height: size, fit: "inside", withoutEnlargement: true }).webp({ quality }).toBuffer();
      if (output.length <= 350_000) break;
    }
  } catch {
    throw new InputError("photo", "photoInvalid");
  }
  const k = key(invitationId, "webp");
  await storage.put(k, output);
  return k;
}

export function looksLikeMp3(data: Buffer): boolean {
  if (data.length < 1000) return false;
  if (data.subarray(0, 3).toString("latin1") === "ID3") return true;
  // Synchronisation MPEG, couche III.
  return data[0] === 0xff && (data[1]! & 0xe0) === 0xe0 && (data[1]! & 0x06) === 0x02;
}

export async function saveMusic(invitationId: string, file: File): Promise<string> {
  if (file.size > limits.musicBytes) throw new InputError("music", "musicTooBig");
  const data = Buffer.from(await file.arrayBuffer());
  if (!looksLikeMp3(data)) throw new InputError("music", "musicInvalid");
  const k = key(invitationId, "mp3");
  await storage.put(k, data);
  return k;
}
