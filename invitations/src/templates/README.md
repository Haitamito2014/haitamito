# Ajouter un modèle

1. Créer `src/templates/mon-modele/config.ts` (exporte `config: TemplateConfig`) et `Template.tsx`
   (export par défaut, reçoit `TemplateProps`). Le style va dans `style.css`, préfixé.
2. Déclarer la configuration dans `configs.ts` et le composant dans `registry.tsx`.
3. `npm run previews` (site lancé) crée la vignette de la galerie.
4. `npm run db:seed` ajoute la ligne en base ; le modèle apparaît alors dans l'admin.
5. Vérifier en arabe **et** en français, avec et sans photo, avec un et deux prénoms, puis lancer les tests.

Noter la licence de tout visuel ou police dans `LICENSES-ASSETS.md`.
