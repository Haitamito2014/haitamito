import type { Metadata } from "next";
import { site } from "@/config/site";
import "../(site)/site.css";

export const metadata: Metadata = { title: `Admin · ${site.nameFr}`, robots: { index: false, follow: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <html lang="fr"><body className="min-h-dvh">{children}</body></html>;
}
