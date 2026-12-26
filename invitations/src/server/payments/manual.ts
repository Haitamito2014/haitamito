import { getSettings } from "../settings";
import type { PaymentProvider } from "./types";

/** Virement ou transfert d'argent, validé dans l'admin. */
export const manualProvider: PaymentProvider = {
  id: "manual",
  isEnabled: () => true,
  async start(_order, lang) {
    const s = await getSettings();
    return { kind: "instructions", text: lang === "ar" ? s.paymentInstructionsAr : s.paymentInstructionsFr };
  },
};
