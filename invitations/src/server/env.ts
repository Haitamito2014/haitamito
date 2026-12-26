function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Variable d'environnement manquante : ${name}`);
  return value;
}

// Lecture paresseuse : « next build » n'a pas besoin des secrets.
export const env = {
  get databaseUrl() { return required("DATABASE_URL"); },
  get appUrl() { return required("APP_URL").replace(/\/+$/, ""); },
  get secret() {
    const s = required("APP_SECRET");
    if (s.length < 32) throw new Error("APP_SECRET doit contenir au moins 32 caractères");
    return s;
  },
  get storageDir() { return process.env.STORAGE_DIR || "./storage"; },
  get adminEmail() { return process.env.ADMIN_EMAIL || ""; },
  get smtp() {
    const host = process.env.SMTP_HOST;
    if (!host) return null;
    return {
      host, port: Number(process.env.SMTP_PORT || 587),
      user: process.env.SMTP_USER || "", password: process.env.SMTP_PASSWORD || "",
    };
  },
  get mailFrom() { return process.env.MAIL_FROM || "no-reply@localhost"; },
  get cmiEnabled() { return process.env.CMI_ENABLED === "true"; },
};
