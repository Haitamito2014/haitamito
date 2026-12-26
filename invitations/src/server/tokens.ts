import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function sign(id: string, version: number): string {
  return createHmac("sha256", env.secret).update(`manage:${id}:${version}`).digest("base64url").slice(0, 32);
}

/** Lien de gestion : identifiant + 192 bits de signature. Rien n'est stocké. */
export function manageToken(inv: { id: string; linkVersion: number }): string {
  return `${inv.id.replaceAll("-", "")}.${sign(inv.id, inv.linkVersion)}`;
}

export function parseManageToken(token: string): { id: string; signature: string } | null {
  const m = /^([0-9a-f]{32})\.([\w-]{32})$/.exec(token);
  if (!m) return null;
  const id = m[1]!.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
  return UUID.test(id) ? { id, signature: m[2]! } : null;
}

export function signatureMatches(inv: { id: string; linkVersion: number }, signature: string): boolean {
  const a = Buffer.from(sign(inv.id, inv.linkVersion));
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Empreinte à clé : permet de compter sans conserver l'adresse IP ni l'e-mail. */
export function fingerprint(value: string): string {
  return createHmac("sha256", env.secret).update(`fp:${value}`).digest("base64url").slice(0, 22);
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
