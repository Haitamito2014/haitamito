# Invitations digitales

Site d'invitations en arabe et en français : création sans compte, paiement manuel validé en un clic, activation automatique, réponses des invités.

« Daawa » est un **nom provisoire**, à changer dans `src/config/site.ts`. Sa disponibilité comme marque n'a pas été vérifiée.

## Avant d'ouvrir au public

- [ ] Admin → Réglages : écrire les vraies instructions de paiement, en français et en arabe.
- [ ] Remplir les champs « À COMPLÉTER » : `src/app/(site)/[locale]/mentions-legales/page.tsx` et `confidentialite/page.tsx` (rechercher `<T>`), puis les faire relire par un juriste.
- [ ] CNDP : [déclarer le traitement](https://www.cndp.ma/formalites/) avant l'ouverture, et demander le transfert à l'étranger si le serveur, les sauvegardes ou le service d'e-mail sont hors du Maroc. Demander aussi si une aqiqa ou un ftour relève des données sensibles.
- [ ] Configurer le SMTP et vérifier qu'un e-mail arrive (hors des indésirables).
- [ ] Faire relire les textes arabes par une personne arabophone, et écouter les trois musiques.
- [ ] Essayer un vrai lien dans WhatsApp, sur iPhone et sur Android.

## Installation locale

Node 22.12 ou plus, PostgreSQL 16.

```bash
createdb invitations
cp .env.example .env      # remplir DATABASE_URL, APP_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm install
npx prisma generate
npm run db:migrate
npm run db:seed           # 4 modèles, compte admin, invitation de démo
npm run dev               # http://localhost:3000
npm run worker            # dans un autre terminal : e-mails et nettoyage
```

Démo : `/i/yasmine-adam-demo`. Admin : `/admin`.

## Variables d'environnement

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Connexion PostgreSQL. Avec Docker, elle est calculée à partir de `POSTGRES_PASSWORD`. |
| `POSTGRES_PASSWORD` | Docker seulement. Lettres et chiffres uniquement (`openssl rand -hex 24`). |
| `APP_URL` | Adresse publique, avec `https://`, sans `/` final. Sert aux liens, au QR code et à WhatsApp. |
| `APP_DOMAIN` | Domaine servi par Caddy. |
| `APP_PORT` | Port local de l'application (3000 par défaut). |
| `APP_SECRET` | Signe les liens de gestion (`openssl rand -hex 32`). **Le changer casse tous les liens déjà envoyés** : à conserver avec les sauvegardes. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Compte admin (12 caractères minimum). L'adresse reçoit aussi les alertes de paiement. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | Envoi des e-mails. Sans `SMTP_HOST`, ils restent en attente. |
| `STORAGE_DIR` | Dossier des photos et mp3. |
| `CMI_ENABLED` | Laisser `false` (voir plus bas). |

Le prix, les instructions de paiement, les options et les durées de conservation se règlent dans l'admin.

## Mise en ligne sur un VPS

### 1. DNS

Chez le gestionnaire du domaine `navexistech.com`, ajouter :

| Type | Nom | Valeur |
|---|---|---|
| A | `invitations` | adresse IPv4 du VPS |
| AAAA | `invitations` | adresse IPv6 du VPS, seulement si elle fonctionne |

Vérifier avec `dig +short invitations.navexistech.com`. Ajouter aussi les enregistrements SPF et DKIM donnés par le service d'e-mail.

### 2. Lancement

Docker avec Compose, ports 80 et 443 ouverts. Prévoir 2 Go de mémoire pour la construction.

```bash
git clone <adresse-du-depot> && cd haitamito/invitations
cp .env.example .env && chmod 600 .env && nano .env
```

**Aucun autre site sur le VPS** : Caddy obtient et renouvelle le certificat HTTPS.

```bash
docker compose --profile caddy up -d --build
```

**nginx occupe déjà les ports 80 et 443** : lancer sans Caddy, puis adapter `docker/nginx.example.conf` et activer HTTPS avec certbot.

```bash
docker compose up -d --build
```

L'application n'écoute que sur `127.0.0.1`. Un seul proxy doit se trouver devant elle : la limite de débit se fie à la dernière adresse de `X-Forwarded-For`. Avec Cloudflare en mode proxy, cette adresse serait celle de Cloudflare.

**Oracle Cloud « Always Free »** : dans le Cloud Shell d'Oracle, réseau réglé sur « Public Network », lancer `docker/oracle.sh`. Le script crée le réseau et le serveur gratuit, installe le site, puis attend la ligne DNS. Il peut être relancé sans risque. Il a été testé contre une simulation d'Oracle, pas encore sur un vrai compte ni sur un processeur ARM.

### 3. Mise à jour

```bash
git pull && docker compose --profile caddy up -d --build   # sans --profile caddy derrière nginx
```

Les migrations passent avant le redémarrage. Le mot de passe admin est remis à la valeur de `.env` et les sessions admin sont fermées.

### 4. Sauvegardes

Le service `backup` écrit chaque jour la base et les fichiers dans `./backups`, gardés 14 jours. **Ils sont sur le même serveur** : en copier régulièrement ailleurs, avec `.env`.

Restaurer (remplace les données actuelles) :

```bash
docker compose stop app worker
docker compose exec -T db pg_restore -U invitations -d invitations --clean --if-exists --no-owner < backups/base-DATE.dump
docker compose run --rm -T --no-deps --user root --entrypoint sh app -c "tar -xzf - -C /data/uploads && chown -R node:node /data/uploads" < backups/fichiers-DATE.tar.gz
docker compose start app worker
```

### 5. Surveillance

`https://…/api/health` répond `{"ok":true}`. Journaux : `docker compose logs -f app worker backup`. Le tableau de bord signale les e-mails en échec.

## Paiement

`src/server/payments/types.ts` définit `PaymentProvider`. Tous les moyens de paiement passent par `confirmPayment()` (`src/server/orders.ts`), seul endroit qui active une invitation. Elle est rejouable sans effet.

- **Manuel** (actif) : le client voit les instructions et sa référence, clique « J'ai payé », tu valides dans l'admin.
- **CMI** (structure seulement) : les adresses de retour et de notification existent mais répondent 503. Les paramètres manquants sont listés en `TODO(CMI)` dans `src/server/payments/cmi.ts`, à compléter avec la documentation officielle remise par la banque. Il restera à brancher le bouton « carte » sur la page de gestion. Aucune donnée de carte ne doit passer par ce site.

## Données personnelles

Le worker supprime chaque heure ce qui a dépassé la durée réglée : invitation, réponses, fichiers, coordonnées. La vente reste, sans identité. Les brouillons non payés sont aussi supprimés.

## Heure

Le Maroc est à GMT toute l'année depuis le 20 septembre 2026 (décret n° 2.26.530). Le compte à rebours est calculé par le serveur et le fichier calendrier garde l'heure locale, car des téléphones non mis à jour appliquent encore l'ancienne règle. Si la loi change, mettre Node à jour : le test « heure marocaine » le signalera.

## Tests

```bash
createdb invitations_test && createdb invitations_e2e_test
npm run typecheck && npm test
npm run build && npm run test:e2e
```

Les tests **vident** leurs bases, dont le nom doit finir par `_test`. Autres adresses : `TEST_DATABASE_URL`, `E2E_DATABASE_URL`. Pour Playwright : `npx playwright install chromium`, ou `CHROMIUM_PATH`.

## Ajouter un modèle

Voir `src/templates/README.md`. Licences : `LICENSES-ASSETS.md`.
