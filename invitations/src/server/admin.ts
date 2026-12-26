import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { env } from "./env";
import { hashPassword, verifyPassword } from "./password";
import { sha256 } from "./tokens";

const COOKIE = "admin_session";
const TTL = 7 * 86_400_000;
let dummy: Promise<string> | undefined;

export async function login(email: string, password: string): Promise<boolean> {
  const user = await db.adminUser.findUnique({ where: { email: email.trim().toLowerCase() } });
  // Même durée de calcul si le compte n'existe pas.
  dummy ??= hashPassword("inexistant");
  const ok = await verifyPassword(password, user?.passwordHash ?? (await dummy));
  if (!user || !ok) return false;
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + TTL);
  await db.adminSession.create({ data: { tokenHash: sha256(token), userId: user.id, expiresAt: expires } });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, secure: env.appUrl.startsWith("https://"), sameSite: "lax", path: "/admin", expires,
  });
  return true;
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.adminSession.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete({ name: COOKIE, path: "/admin" });
}

/** À appeler dans CHAQUE page et action admin. */
export async function requireAdmin() {
  const token = (await cookies()).get(COOKIE)?.value;
  const session = token
    ? await db.adminSession.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } }) : null;
  if (!session || session.expiresAt < new Date()) redirect("/admin/connexion");
  return session.user;
}
