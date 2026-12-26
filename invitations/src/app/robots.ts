import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";
// /i/ n'est pas interdit ici : WhatsApp doit pouvoir lire l'aperçu. Ces pages portent « noindex ».
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: ["/admin", "/apercu/", "/api/", "/cadre"] } };
}
