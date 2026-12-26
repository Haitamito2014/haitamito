import { execSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export default function setup() {
  const url = process.env.TEST_DATABASE_URL ?? "postgresql://invitations:dev@localhost:5432/invitations_test";
  // Les tests vident les tables : ne jamais viser une vraie base.
  if (!new URL(url).pathname.endsWith("_test")) throw new Error("La base de test doit finir par « _test »");
  const dir = mkdtempSync(path.join(tmpdir(), "invitations-"));
  Object.assign(process.env, {
    DATABASE_URL: url, STORAGE_DIR: dir, APP_URL: "http://localhost:3000", APP_SECRET: "test-secret-test-secret-test-secret-test",
  });
  execSync("npx prisma migrate deploy", { stdio: "pipe", env: process.env });
  return () => rmSync(dir, { recursive: true, force: true });
}
