/** Champ juridique à renseigner avant l'ouverture. Rechercher « <Todo » dans le code. */
export function Todo({ children, lang }: { children: React.ReactNode; lang: string }) {
  return <mark className="bg-saffron px-1.5 py-0.5 font-semibold">[{lang === "ar" ? "يُستكمل" : "À COMPLÉTER"} : {children}]</mark>;
}
