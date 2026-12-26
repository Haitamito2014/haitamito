"use client";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function CopyLink({ url }: { url: string }) {
  const t = useTranslations("manage");
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="btn btn-quiet" aria-live="polite" onClick={async () => {
      try { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 2500); } catch { /* le lien reste affiché, à copier à la main */ }
    }}>{done ? t("copied") : t("copy")}</button>
  );
}

/** Recharge la page tant que l'admin n'a pas validé. */
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => { if (!document.hidden) router.refresh(); }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);
  return null;
}
