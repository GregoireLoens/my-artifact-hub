# Home Artifact — Handoff de reprise

**À lire avant toute nouvelle session de développement.**

Dernière mise à jour : 16 décembre 2026.
Branche : `main`.
État Git : arbre propre, 3 commits poussés sur `origin/main` :
- `8fa1f7e` — bootstrap Home Artifact V1 ;
- `b7e9e53` — CI, E2E, durcissement sécurité, commentaires ancrés, ACL par artefact ;
- `e5d1717` — rate limiting distribué PostgreSQL, reset mot de passe, autosave collaboration, Slides live.

---

## 1. En une phrase

Home Artifact est une application self-hosted, MCP-only pour les agents, qui permet de créer, versionner, commenter, partager et éditer en direct des artefacts HTML, Markdown, Docs et Slides.

Le **slice V1 fonctionnel** est en place. Ce n’est pas encore une version production certifiée : plusieurs points de durcissement et de finition sont listés en section 9. La suite priorisée pour la prochaine session est en section 10.

---

## 2. À faire en arrivant

1. Lire [`README.md`](README.md) pour le guide de lancement.
2. Lire [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md) pour l’état réel.
3. Lire [`docs/BACKLOG_V1.md`](docs/BACKLOG_V1.md) pour les stories et critères d’acceptation.
4. Vérifier `git status` avant de modifier ; ne rien supprimer sans comprendre.
5. Lancer les vérifications avant de modifier :

```bash
pnpm typecheck
pnpm test
pnpm build
```

6. Lire [`AGENTS.md`](AGENTS.md) généré par Next.js : il contient les consignes de la version installée de Next.

---

## 3. Décisions produit verrouillées

Ces décisions ne doivent pas être remises en cause sans instruction explicite :

- Nom : **Home Artifact**.
- Licence : **Apache-2.0** (`LICENSE`, `NOTICE`).
- Agents : **MCP uniquement**, aucune console de chat intégrée.
- Pas d’**Explore public**, pas d’annuaire public, pas de profil public d’artefacts.
- Liens publics : non listés, lecture seule pour les données persistantes, `noindex`.
- **Design**, **Motion** et **Design Systems** : exclus du périmètre actuel.
- Sheets, Data et Whiteboards : planifiés en **V1.1**.
- Les utilisateurs ont des workspaces personnels et d’équipe.
- Les rôles de workspace sont `owner`, `admin`, `member`.
- Le HTML s’exécute dans une iframe sandboxée sans cookie ni accès au DOM parent.
- Les design systems ne sont pas dans la V1.
- Les agents ne doivent jamais recevoir les credentials des connecteurs ou de l’IA d’un spectateur.

---

## 4. État fonctionnel

### Comptes et équipes

- Inscription et connexion email/mot de passe.
- Hash **Argon2id** via `@node-rs/argon2`.
- Sessions en base, cookie `HttpOnly`, durée 30 jours.
- Premier compte = administrateur d’instance.
- Workspace personnel créé automatiquement.
- Workspaces d’équipe.
- Sélection du workspace actif.
- Invitations par lien, valables 7 jours.
- Rôles `owner`, `admin`, `member`.
- Page **Team** avec membres et invitations.
- Page **Admin** minimale.
- Contrôle : rôles par artefact `viewer`, `commenter`, `contributor`, `editor` + owner ; les owner/admin du workspace et le propriétaire de l’artefact peuvent gérer (partager, publier, supprimer).
- Bibliothèque filtrée : un membre ne voit que ses artefacts, ceux dont il est owner/admin du workspace, et ceux qui lui sont directement partagés.
- Changement de mot de passe connecté (Réglages) et liens de réinitialisation à usage unique (1 h) générés par un administrateur d’instance (Admin). Pas de SMTP : lien transmis hors bande.
- Pages Team et Admin (compteurs + reset de mot de passe).

### Artefacts

- Types : `html`, `markdown`, `doc`, `slides`.
- Création UI et MCP.
- Versions immuables avec hash SHA-256.
- Mise à jour avec `expectedVersion`.
- Conflit 409 `version_conflict`.
- Liste des versions.
- Restauration d’une version.
- Suppression logique uniquement (pas encore de corbeille/restauration UI complète).
- Contenu stocké en **JSONB dans PostgreSQL** ; pas encore de S3.

### Éditeurs

- Docs : Markdown, aperçu, sauvegarde versionnée.
- Live Docs : Yjs + WebSocket, présence, autosave par versions, persistance de l’état Yjs.
- Slides : édition live Yjs (ajout, suppression, réordonnancement), autosave par versions, viewer.
- HTML : code source + preview sandboxée.
- Commentaires ancrés (sélection de texte, slide, page) et résolution.
- Pas de mentions ni notifications.
- Limitation connue : la session Yjs attend le premier message `sync` avant d’autoriser la saisie (évite d’écraser le contenu au chargement).

### Partage

- Lien public non listé.
- Mode live ou snapshot.
- Token hashé en base.
- Révocation.
- Page publique sans compte.
- `noindex`, `robots.txt`.
- Aucun embed HTML (`/embed`) ni duplication publique.

### MCP

Endpoint : `POST /api/mcp`.

Outils :

- `artifact_create`
- `artifact_list`
- `artifact_get`
- `artifact_update`
- `artifact_versions_list`
- `artifact_publish`
- `artifact_comment_list`
- `artifact_comment_create`

Auth :

- PAT `ha_pat_…` ;
- OAuth 2.1 opaque tokens `ha_oat_…` + refresh `ha_ort_…`.

### OAuth 2.1

Endpoints actifs :

- `GET /.well-known/oauth-protected-resource`
- `GET /.well-known/oauth-protected-resource/mcp`
- `GET /.well-known/oauth-authorization-server`
- `GET /.well-known/openid-configuration`
- `POST /oauth/register` (DCR)
- `GET /oauth/authorize`
- `POST /oauth/token`
- `POST /oauth/revoke`
- `GET /api/oauth/connections`
- `DELETE /api/oauth/connections/:id`

Flux testé : DCR → consentement → code + PKCE S256 → token → MCP → refresh.

### Collaboration live

- Serveur : `scripts/collab.mjs`.
- Port par défaut : `1234`.
- Clients : `src/components/CollabMarkdownEditor.tsx` (Docs/Markdown) et `src/components/CollabSlidesEditor.tsx` (Slides).
- Salles Yjs en mémoire par artefact, état persisté dans `collab_documents`.
- Seed depuis la dernière version PostgreSQL si aucun état persisté compatible.
- Auth par cookie `ha_session` + ACL (owner, admin/owner du workspace ou partage `editor`) à chaque connexion.
- Autosave : après `COLLAB_AUTOSAVE_MS` (2,5 s par défaut) d’inactivité ou à la déconnexion du dernier éditeur, une nouvelle version est créée si le contenu diffère, puis diffusée aux clients (`autosave`).
- **Save version** reste disponible pour créer un checkpoint immédiat.
- Le serveur collab vérifie désormais les ACL (pas seulement l’appartenance au workspace).

---

## 5. Architecture et carte du code

```text
src/app/                 Pages Next.js App Router
  page.tsx               Bibliothèque
  artifacts/             Création, viewer, édition
  s/[token]/             Viewer public
  team/                  Membres et invitations
  admin/                 Vue admin + reset mot de passe
  settings/              PAT, OAuth, mot de passe, instructions MCP
  reset/[token]/         Formulaire de réinitialisation de mot de passe
  oauth/                 Consentement + routes OAuth
  api/                   Auth, artefacts, membres ACL, MCP, PAT, OAuth, workspaces, admin
src/components/          UI client
src/db/
  schema.ts              Schéma Drizzle
  index.ts               Pool PostgreSQL
src/domain/artifact.ts   Zod, types, versionnement
src/lib/
  repository.ts          Accès données, versions, partage, équipes
  auth.ts                Sessions, cookies, Argon2id
  oauth.ts               DCR, codes, tokens, refresh, révocation
  access.ts              ACL workspace/artefact (Viewer/Commenter/Contributor/Editor)
  client.ts              apiFetch + en-tête CSRF
  csrf.ts                CSRF double-submit
  rate-limit.ts          Rate limiting distribué PostgreSQL
  crypto.ts              Hash, tokens, PKCE
  content.ts             Parsing et sandbox HTML
  http.ts                Erreurs et serialisation
src/domain/
  artifact.ts            Validation et versionnement des artefacts
  comment.ts             Validation des ancres de commentaires
src/proxy.ts             Émission du cookie CSRF
scripts/
  collab.mjs             Serveur WebSocket Yjs + autosave + persistance
  migrate.mjs            Migrations Docker
  migrate.ts             Migrations locales
  smoke-mcp.mjs          Test MCP de bout en bout
tests/e2e/               Tests Playwright (artefacts, collab, OAuth, accès, sécurité, mot de passe)
drizzle/                 Migrations SQL générées (dernière : 0006)
docs/                    Spécification, backlog, statut, architecture
```

### Flux d’une requête MCP

1. `POST /api/mcp` avec Bearer PAT ou OAuth.
2. `authenticatePat` ou `authenticateOAuthToken`.
3. Vérification du scope.
4. Appel repository.
5. Retour JSON-RPC avec `content` + `structuredContent`.

### Flux OAuth

1. DCR sur `/oauth/register`.
2. Client redirige vers `/oauth/authorize`.
3. Session utilisateur + consentement.
4. Code court + PKCE.
5. `/oauth/token` échange le code.
6. Access + refresh tokens opaques hashés.
7. MCP accepte l’access token.

---

## 6. Lancer l’application

Guide complet : [`README.md`](README.md). Résumé :

```bash
cp .env.example .env
pnpm install
pnpm db:migrate
pnpm dev:all
```

`pnpm dev:all` démarre Next.js et le serveur de collaboration.

Ou en deux terminaux :

```bash
pnpm dev
pnpm collab
```

Premier compte : [http://localhost:3000/register](http://localhost:3000/register).

### Docker

```bash
docker compose up --build
```

Image de test construite : `homeartifact-alpha:0.4.0`.

PostgreSQL local de test : conteneur Docker `homeartifact-db`.

> Le plugin Docker Compose n’est pas installé sur cette machine ; le `docker run` du README est le fallback testé.

### Runtime local au moment du handoff

- Application : `http://localhost:3000` ;
- collaboration : `ws://localhost:1234` ;
- PostgreSQL : conteneur Docker `homeartifact-db`.

Ces processus ne font pas partie du dépôt et peuvent avoir été arrêtés. Vérifier avec :

```bash
curl http://localhost:3000/api/health
docker ps --filter name=homeartifact-db
```

### Variables minimales

```dotenv
DATABASE_URL=postgres://homeartifact:homeartifact@localhost:5432/homeartifact
PUBLIC_BASE_URL=http://localhost:3000
NODE_ENV=development
COLLAB_PORT=1234
```

`PUBLIC_BASE_URL` doit correspondre exactement à l’URL du navigateur. Elle détermine l’origine OAuth, les cookies et les liens publics.

---

## 7. Base de données

Tables principales :

- `users`, `sessions`, `pats`, `password_resets`, `rate_limits` ;
- `workspaces`, `memberships`, `workspace_invitations` ;
- `artifacts`, `artifact_versions`, `artifact_shares` ;
- `collab_documents` (état Yjs persisté + version de base) ;
- `share_links` ;
- `comments` (avec `anchor` JSONB) ;
- `oauth_clients`, `oauth_codes`, `oauth_tokens` ;
- `audit_events`.

Migrations :

```bash
pnpm db:generate
pnpm db:migrate
```

Docker exécute `scripts/migrate.mjs` avant de démarrer Next.

### Attention

- La base locale contient des comptes/artefacts de test (`demo@example.com`, `teammate@example.com`). Ne pas réutiliser en production.
- `.env` existe localement mais est ignoré par Git.
- Ne jamais committer `.env`, les tokens `ha_pat_…`, `ha_oat_…` ou les cookies.
- Le reset complet de la base supprime les comptes et artefacts de test :

```bash
docker rm -f homeartifact-db
# puis recréer le conteneur avec le docker run du README
```

---

## 8. Tests et vérifications

Derniers résultats :

```bash
pnpm typecheck   # OK
pnpm test        # 9 tests unitaires OK
pnpm build       # OK
pnpm test:e2e    # 9 tests Playwright OK (app + collab + PostgreSQL lancés)
```

Smoke MCP :

```bash
HOME_ARTIFACT_URL=http://localhost:3000 \
HOME_ARTIFACT_TOKEN=ha_pat_REPLACE_ME \
pnpm test:smoke
```

Le smoke teste : `initialize`, `tools/list`, création, lecture, update, conflit, commentaire, publication, ouverture du lien public.

Couverture E2E actuelle (`tests/e2e/`) :

- `artifacts.spec.ts` : inscription, création Doc, édition live, save, partage public, commentaire ;
- `collab.spec.ts` : Docs live + autosave, Slides live + autosave ;
- `oauth.spec.ts` : découverte OAuth, DCR, PKCE, consentement, token, `tools/list` et `artifact_create` MCP ;
- `access.spec.ts` : invitation, rôles Viewer/Commenter/Editor, commentaire ancré, retrait du partage ;
- `security.spec.ts` : CSRF + origine, rate limiting PostgreSQL (429) ;
- `password.spec.ts` : changement de mot de passe, lien de reset admin à usage unique.

Prérequis E2E : PostgreSQL migré, app sur `http://localhost:3000`, collab sur `ws://localhost:1234`. `playwright.config.ts` envoie un `x-forwarded-for` unique par run pour ne pas se heurter au rate limiting de la base locale.

Tests manquants :

- tests de charge et d’intrusion ;
- restauration de sauvegarde automatisée ;
- scénarios multi-utilisateurs étendus (groupes, dossiers, transfert de propriété à venir).

---

## 9. Limites connues / risques

### Collaboration

- Yjs : état persisté dans `collab_documents` (base64) et rechargé si la version de base correspond à la version courante de l’artefact.
- Autosave : après `COLLAB_AUTOSAVE_MS` d’inactivité ou à la déconnexion du dernier éditeur, une nouvelle version est créée (comparaison de contenu pour éviter les doublons) et le numéro de version est diffusé aux clients.
- Docs/Markdown et Slides sont éditables en direct ; Slides utilise un `Y.Array<Y.Map>` avec ajout/suppression/réordonnancement synchronisés.
- Pas de reconnexion automatique élaborée.
- Curseur/sélection non préservés finement.
- Le serveur collab vérifie la session + l’appartenance workspace/admin/owner ou le partage `editor` à chaque connexion.

### Commentaires

- Ancrage texte, slide et page disponible ; ancrage bloc/cellule à venir avec Sheets/Data.
- Pas de mentions, notifications, threads imbriqués.
- Résolution disponible, mais pas de réouverture.

### ACL

- Rôles de workspace owner/admin/member + rôles par artefact Viewer/Commenter/Contributor/Editor.
- Les artefacts privés ne sont visibles que par leur owner, les admin/owner du workspace et les membres directement partagés.
- Pas de groupes.
- Pas de partage interne par dossier.
- Pas de transfert de propriété.

### Sécurité

- DCR OAuth activé par défaut ; `OAUTH_DCR_ENABLED=false` ou `OAUTH_DCR_TOKEN` permettent de restreindre l’enregistrement dynamique.
- Rate limiting distribué en PostgreSQL (`rate_limits`), partagé entre instances.
- CSRF double-submit + vérification d’origine sur les mutations navigateur.
- En-têtes de sécurité ajoutés dans `next.config.ts` (HSTS si HTTPS).
- Changement de mot de passe connecté + liens de réinitialisation admin à usage unique (pas d’email/SMTP).
- Pas de vérification email.
- Pas de MFA.
- Pas de politique anti-abus complète.
- OAuth tokens opaques sans audience JWT, mais liés au serveur et à l’utilisateur.
- Les tokens PAT/OAuth ne sont pas affichés après création.

### Infrastructure

- Contenu en PostgreSQL JSONB, pas S3.
- Pas d’uploads de fichiers.
- Pas d’embed HTML.
- Pas de sauvegarde automatique.
- Pas de rétention/legal hold.
- Pas de Helm chart final.
- Pas de métriques Prometheus.
- Image Docker non optimisée (node_modules complets).
- `AGENTS.md` généré par Next dev ; ne pas le supprimer sans comprendre le comportement de `next dev`.

### Hors périmètre actuel (décision utilisateur)

- **Pas de vérification d’email.**
- **Pas de MFA.**
- Design, Motion, Design Systems ;
- console de chat ;
- Explore public, annuaire public, profil public ;
- tldraw et moteurs AGPL/SSPL/CC-BY-NC ;
- Sheets, Data, Whiteboards : V1.1 ;
- IA d’artefact et connecteurs MCP entrants ;
- applications natives.

---

## 10. Consigne pour la prochaine session

### Règles à respecter

- **Ne pas implémenter** vérification d’email ni MFA (demande explicite de l’utilisateur).
- Pas de console de chat, pas d’Explore/annuaire public, pas de Design/Motion/Design Systems, pas de tldraw.
- Toute modification de schéma : `pnpm db:generate` puis `pnpm db:migrate`, et mise à jour de la documentation.
- Toute nouveauté doit être couverte par au moins un test unitaire ou E2E, et la CI doit rester verte.
- Mettre à jour `README.md`, `HANDOFF.md` et `docs/IMPLEMENTATION_STATUS.md` en fin de session, puis commit + push.

### Ordre recommandé

#### 1. Collaboration : reconnexion et présence enrichie (priorité haute)

- **Reconnexion automatique** côté client WebSocket (backoff exponentiel borné) avec resynchronisation Yjs à la reconnexion.
- **Curseurs / sélections distants** : présence par utilisateur (nom, couleur, position) dans la salle, affichage dans les éditeurs Docs et Slides.
- **Compteur d’utilisateurs fiables** : identité par connexion, gestion des onglets multiples et des déconnexions brutales.
- Nettoyer les salles/états orphelins (`collab_documents` dont la version de base ne correspond plus et dont aucune salle active n’existe).
- Fichiers : `scripts/collab.mjs`, `src/components/CollabMarkdownEditor.tsx`, `src/components/CollabSlidesEditor.tsx`.
- Critères d’acceptation : couper le serveur collab, le relancer, la session se reconnecte et resynchronise sans perte ; deux clients voient la présence et les curseurs ; `pnpm test:e2e` passe.

#### 2. Commentaires : mentions, notifications, réouverture

- **Réouverture** d’un commentaire résolu (bouton UI + route API + audit).
- **Mentions** `@email` ou sélection de membres avec contrôle d’accès (on ne peut mentionner qu’un utilisateur ayant accès à l’artefact).
- **Notifications in-app** : table `notifications`, cloche dans `AppHeader`, marquage lu/non lu, page ou panneau dédié.
- Optionnel : fils de réponses (`parent_comment_id`).
- Fichiers : `src/db/schema.ts`, `src/lib/repository.ts`, `src/lib/access.ts`, `src/app/api/artifacts/[id]/comments/*`, `src/components/CommentPanel.tsx`, `src/components/AppHeader.tsx`.
- Critères d’acceptation : mentionner un membre crée une notification ; un membre sans accès ne peut pas être mentionné ; rouvrir un commentaire le remet dans la liste ouverte ; tests E2E.

#### 3. Droits : groupes, dossiers partagés, transfert de propriété

- **Groupes** de workspace (`groups`, `group_members`) et partage d’artefact avec un groupe (intersection avec les rôles workspace).
- **Dossiers** (`folders`, `artifact_folder_id` éventuel) avec partage hérité et affichage dans la bibliothèque.
- **Transfert de propriété** d’un artefact (owner → member avec rôle editor au minimum), avec audit.
- Réévaluer `getEffectiveArtifactRole` et `listArtifactsForUser`.
- Critères d’acceptation : un groupe partagé donne le rôle à ses membres ; retirer un membre du groupe retire l’accès ; le transfert est audité et l’ancien owner perd les droits de gestion ; tests E2E.

#### 4. Exploitation : stockage objet, uploads, sauvegardes, audit

- **S3/MinIO** : abstraction de stockage pour les gros contenus et uploads (limite de taille, types autorisés, antivirus à documenter).
- **Sauvegardes/restauration** : script `pg_dump`/restauration documenté + test de restauration.
- **Rétention** et export d’audit (CSV/JSON) depuis Admin.
- **Embed HTML** en lecture seule si la spécification le permet toujours (iframe sandbox + CSP).
- Critères d’acceptation : un upload est stocké hors JSONB et servi avec les bons contrôles ; un script de sauvegarde/restauration est testé ; l’admin peut exporter l’audit.

#### 5. Qualité et CI

- Ajouter un job CI `test:smoke` MCP contre l’app démarrée (PAT de test ou script bootstrap).
- Ajouter un test E2E de conflit de version (`409 version_conflict`) et un test de flow refresh OAuth.
- Ajouter des tests unitaires pour `access.ts` (matrice rôle/action) et `comment.ts` (déjà partiellement couvert).
- Optionnel : build de l’image Docker en CI.

#### 6. V1.1 (après stabilisation V1)

- **Sheets** avec Univer core (Apache-2.0).
- **Whiteboards** avec Excalidraw (MIT).
- **Data** avec connecteurs.
- Réévaluer les ancres de commentaires `sheet_cell`, `whiteboard_node`, `block`.
- Ne pas introduire de moteur AGPL/SSPL/CC-BY-NC ; tldraw reste exclu.

### Commandes utiles pour reprendre

```bash
# 1. Base locale (si le conteneur est arrêté)
docker start homeartifact-db

# 2. Vérifications
pnpm typecheck
pnpm test
pnpm build
pnpm db:migrate

# 3. Lancer l'app + la collaboration
# En développement :
pnpm dev:all
# Ou en production locale :
pnpm start &
node scripts/collab.mjs &

# 4. E2E (app + collab + PostgreSQL requis)
pnpm test:e2e

# 5. Smoke MCP (PAT requis)
HOME_ARTIFACT_URL=http://localhost:3000 \
HOME_ARTIFACT_TOKEN=ha_pat_REPLACE_ME \
pnpm test:smoke
```

### Fichiers à connaître pour chaque chantier

| Chantier | Fichiers principaux |
|---|---|
| Collaboration | `scripts/collab.mjs`, `src/components/CollabMarkdownEditor.tsx`, `src/components/CollabSlidesEditor.tsx`, `src/db/schema.ts` |
| Commentaires | `src/components/CommentPanel.tsx`, `src/components/AnchorableContent.tsx`, `src/domain/comment.ts`, `src/lib/repository.ts`, routes `src/app/api/artifacts/[id]/comments/*` |
| ACL | `src/lib/access.ts`, `src/lib/repository.ts`, `src/app/api/artifacts/[id]/members/*`, `src/components/SharePanel.tsx` |
| Admin/audit | `src/app/admin/page.tsx`, `src/app/api/admin/*`, `src/lib/repository.ts`, `audit_events` |
| Schéma/migrations | `src/db/schema.ts`, `drizzle/`, `pnpm db:generate`, `pnpm db:migrate` |

## 11. Points d’entrée utiles

| Sujet | Fichier |
|---|---|
| Lancement | [`README.md`](README.md) |
| État réel | [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md) |
| Backlog | [`docs/BACKLOG_V1.md`](docs/BACKLOG_V1.md) |
| Spécification | [`SPEC_PRODUIT.md`](SPEC_PRODUIT.md) |
| MCP/API | [`docs/SPEC_MCP_ET_API.md`](docs/SPEC_MCP_ET_API.md) |
| Architecture | [`docs/ARCHITECTURE_ET_SECURITE.md`](docs/ARCHITECTURE_ET_SECURITE.md) |
| Parité | [`docs/PARITE_CLAUDE_ARTIFACTS.md`](docs/PARITE_CLAUDE_ARTIFACTS.md) |
| MCP | `src/app/api/mcp/route.ts` |
| OAuth | `src/lib/oauth.ts`, `src/app/oauth/*` |
| Auth | `src/lib/auth.ts` |
| ACL | `src/lib/access.ts` |
| Repository | `src/lib/repository.ts` |
| Collab | `scripts/collab.mjs`, `src/components/CollabMarkdownEditor.tsx`, `src/components/CollabSlidesEditor.tsx` |

---

## 12. Checklist de reprise

- [ ] Lire le README, `IMPLEMENTATION_STATUS` et la section 10 ci-dessus.
- [ ] Vérifier `git status` et `git log -3 --oneline` ; l’arbre doit être propre.
- [ ] Démarrer PostgreSQL (`docker start homeartifact-db`).
- [ ] Lancer `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm db:migrate`.
- [ ] Démarrer l’app et la collaboration, vérifier `curl http://localhost:3000/api/health`.
- [ ] Lancer `pnpm test:e2e` (9 tests attendus).
- [ ] Créer un compte neuf (ne pas réutiliser les comptes de démo), vérifier `Live` sur un Doc, le partage public et OAuth/MCP.
- [ ] Ne pas implémenter vérification email ni MFA.
- [ ] En fin de session : mettre à jour la documentation, commit et push sur `main`.

---

*Fin du handoff.*
