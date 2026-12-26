import { deliverEmails } from "@/server/email";
import { env } from "@/server/env";
import { runMaintenance } from "@/server/maintenance";

/** Tâches de fond : e-mails toutes les 30 secondes, nettoyage toutes les heures. */
let stopping = false;
let wake = () => {};
for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => { stopping = true; wake(); });

if (!env.smtp) console.warn("SMTP non configuré : les e-mails restent en attente.");
let lastMaintenance = 0;
while (!stopping) {
  try {
    const sent = await deliverEmails();
    if (sent) console.log(`${sent} e-mail(s) envoyé(s)`);
    if (Date.now() - lastMaintenance > 3_600_000) {
      const r = await runMaintenance();
      lastMaintenance = Date.now();
      if (r.expired || r.purged) console.log(`${r.expired} commande(s) expirée(s), ${r.purged} invitation(s) supprimée(s)`);
    }
  } catch (e) {
    console.error(e);
  }
  if (!stopping) await new Promise<void>((resolve) => { const id = setTimeout(resolve, 30_000); wake = () => { clearTimeout(id); resolve(); }; });
}
process.exit(0);
