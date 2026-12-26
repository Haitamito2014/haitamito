import Link from "next/link";
import { requireAdmin } from "@/server/admin";
import { logoutAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function PrivateLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <>
      <header className="bg-majorelle text-white"><nav className="page flex flex-wrap items-center gap-x-7 gap-y-1 py-3">
        <Link href="/admin" className="link py-2">Tableau de bord</Link>
        <Link href="/admin/commandes" className="link py-2">Commandes</Link>
        <Link href="/admin/modeles" className="link py-2">Modèles</Link>
        <Link href="/admin/reglages" className="link py-2">Réglages</Link>
        <form action={logoutAction} className="ms-auto"><button className="link py-2">Se déconnecter</button></form>
      </nav></header>
      <main className="page py-10">{children}</main>
    </>
  );
}
