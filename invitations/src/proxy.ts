import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

// Seul le site public est traduit par préfixe d'URL.
export const config = { matcher: ["/((?!api/|i/|demo/|apercu/|cadre|admin|media/|_next/|.*\\..*).*)"] };
