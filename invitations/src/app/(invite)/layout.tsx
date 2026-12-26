import type { Metadata, Viewport } from "next";

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function InviteLayout({ children }: { children: React.ReactNode }) {
  return (
    // La langue réelle est portée par l'invitation elle-même.
    <html lang="fr">
      <body style={{ margin: 0 }}>
        {children}
        <noscript><style>{".iv-envelope{display:none}.iv:not([data-opened=true]){height:auto!important;overflow:visible!important}"}</style></noscript>
      </body>
    </html>
  );
}
