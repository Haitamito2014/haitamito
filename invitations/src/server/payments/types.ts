import type { Lang } from "@/lib/dates";

export interface PayableOrder { id: string; reference: string; amount: number; currency: string }

export type PaymentStart =
  /** Le client paie hors ligne en suivant des instructions. */
  | { kind: "instructions"; text: string }
  /** Le navigateur envoie un formulaire signé vers la page de paiement hébergée. */
  | { kind: "redirect"; action: string; fields: Record<string, string> };

/** Résultat d'une notification dont la signature A ÉTÉ vérifiée. */
export interface VerifiedNotification {
  orderReference: string;
  externalRef: string;
  amount: number;
  currency: string;
  approved: boolean;
}

export interface PaymentProvider {
  id: string;
  isEnabled(): boolean;
  start(order: PayableOrder, lang: Lang): Promise<PaymentStart>;
  /**
   * Notification serveur à serveur. Doit lever une erreur si la signature est
   * absente ou fausse. Seule cette voie active une invitation, jamais le retour navigateur.
   */
  verifyNotification?(fields: Record<string, string>): Promise<VerifiedNotification>;
  /** Corps exact attendu en réponse par le prestataire. */
  acknowledge?(accepted: boolean): string;
}
