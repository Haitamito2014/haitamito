import { env } from "../env";
import type { PaymentProvider } from "./types";

/**
 * Carte bancaire via le CMI : STRUCTURE SEULEMENT, non fonctionnelle.
 *
 * Rien n'est deviné ici. Chaque TODO doit être complété avec la documentation
 * officielle remise par la banque ou le CMI après signature du contrat.
 *
 * TODO(CMI) 1. Variables d'environnement : identifiants marchand, clé secrète, URL de test et de production.
 * TODO(CMI) 2. start() : noms et format exacts des champs, devise, langue, montant (dirhams ou centimes ?).
 * TODO(CMI) 3. start() : algorithme de signature, ordre des champs, échappement, encodage.
 * TODO(CMI) 4. verifyNotification() : champ de signature, calcul, code d'acceptation, référence de transaction.
 * TODO(CMI) 5. acknowledge() : corps de réponse exact attendu.
 * TODO(CMI) 6. next.config.ts : ajouter l'hôte de paiement à « form-action » (CSP).
 * TODO(CMI) 7. Tests avec les cartes et l'environnement de recette fournis, dont une signature falsifiée.
 *
 * Adresses à déclarer au CMI :
 *   retour navigateur : {APP_URL}/api/payments/cmi/return
 *   notification      : {APP_URL}/api/payments/cmi/callback
 */
export class CmiNotConfiguredError extends Error {
  constructor() {
    super("Le paiement CMI n'est pas configuré : voir src/server/payments/cmi.ts");
  }
}

/** Passer à true une fois TOUS les TODO ci-dessus complétés et testés. */
const IMPLEMENTED = false as boolean;

export const cmiProvider: PaymentProvider = {
  id: "cmi",
  isEnabled: () => IMPLEMENTED && env.cmiEnabled,
  async start() {
    throw new CmiNotConfiguredError();
  },
  async verifyNotification() {
    // Refus par défaut : aucune notification n'est acceptée sans vérification réelle.
    throw new CmiNotConfiguredError();
  },
};
