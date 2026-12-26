/** Erreur de saisie : « code » correspond à une clé de traduction. */
export class InputError extends Error {
  constructor(readonly field: string, readonly code: string) {
    super(`${field}: ${code}`);
  }
}
