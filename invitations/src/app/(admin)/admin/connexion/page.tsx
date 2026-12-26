import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { login } from "@/server/admin";
import { allow } from "@/server/ratelimit";
import { clientIp } from "@/server/request";

export const dynamic = "force-dynamic";

async function signIn(form: FormData) {
  "use server";
  const email = String(form.get("email") ?? "").slice(0, 254);
  const password = String(form.get("password") ?? "").slice(0, 200);
  // Par adresse IP seulement : bloquer le compte permettrait à un tiers de t'empêcher d'entrer.
  if (!(await allow("admin-login", clientIp(await headers()), 10, 900))) redirect("/admin/connexion?erreur=limite");
  if (!(await login(email, password))) redirect("/admin/connexion?erreur=identifiants");
  redirect("/admin");
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  return (
    <main className="page max-w-sm pt-24">
      <h1 className="text-3xl mb-8">Administration</h1>
      <form action={signIn} className="grid gap-5">
        <label className="grid gap-1.5">E-mail<input className="field" type="email" name="email" autoComplete="username" required /></label>
        <label className="grid gap-1.5">Mot de passe<input className="field" type="password" name="password" autoComplete="current-password" required /></label>
        {erreur && <p role="alert" className="text-danger font-semibold">{erreur === "limite" ? "Trop d'essais. Réessayez dans 15 minutes." : "E-mail ou mot de passe incorrect."}</p>}
        <button className="btn">Se connecter</button>
      </form>
    </main>
  );
}
