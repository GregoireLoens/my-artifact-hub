# Home Artifact — Handoff de reprise

**À lire avant toute nouvelle session de développement.**

Dernière mise à jour : 16 décembre 2026.
Branche : `main`.
État Git : commit initial `8fa1f7e` (`feat: bootstrap Home Artifact V1`) ; les chantiers CI, E2E, durcissement sécurité, commentaires ancrés et ACL par artefact sont dans l’arbre de travail (voir `git status`).

---

## 1. En une phrase

Home Artifact est une application self-hosted, MCP-only pour les agents, qui permet de créer, versionner, commenter, partager et éditer en direct des artefacts HTML, Markdown, Docs et Slides.

Le **slice V1 fonctionnel** est en place. Ce n’est pas encore une version production certifiée : plusieurs points de durcissement et de finition sont listés en section 9.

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
- Contrôle : un owner/admin de workspace ou le propriétaire de l’artefact peut modifier/supprimer/partager. Les autres membres peuvent lire.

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
- Live Docs : Yjs + WebSocket, présence du nombre d’éditeurs, sauvegarde explicite.
- Slides : édition des slides, ordre, ajout/suppression, viewer.
- HTML : code source + preview sandboxée.
- Commentaires simples et résolution.
- Pas d’ancrage de commentaire, pas de mentions.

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
- Client : `src/components/CollabMarkdownEditor.tsx`.
- Salle Yjs en mémoire par artefact.
- Seed depuis la dernière version PostgreSQL.
- Auth par cookie `ha_session` + appartenance au workspace.
- Pas d’autosauvegarde de la salle : **Save version** est nécessaire.
- Pas de collaboration live Slides.

---

## 5. Architecture et carte du code

```text
src/app/                 Pages Next.js App Router
  page.tsx               Bibliothèque
  artifacts/             Création, viewer, édition
  s/[token]/             Viewer public
  team/                  Membres et invitations
  admin/                 Vue admin minimale
  settings/              PAT, OAuth, instructions MCP
  oauth/                 Consentement + routes OAuth
  api/                   Auth, artefacts, MCP, PAT, OAuth, workspaces
src/components/          UI client
src/db/
  schema.ts              Schéma Drizzle
  index.ts               Pool PostgreSQL
src/domain/artifact.ts   Zod, types, versionnement
src/lib/
  repository.ts          Accès données, versions, partage, équipes
  auth.ts                Sessions, cookies, Argon2id
  oauth.ts               DCR, codes, tokens, refresh, révocation
  access.ts              ACL workspace/artefact
  crypto.ts              Hash, tokens, PKCE
  content.ts             Parsing et sandbox HTML
  http.ts                Erreurs et serialisation
scripts/
  collab.mjs             Serveur WebSocket Yjs
  migrate.mjs            Migrations Docker
  migrate.ts             Migrations locales
  smoke-mcp.mjs          Test MCP de bout en bout
drizzle/                 Migrations SQL générées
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

- `users`, `sessions`, `pats` ;
- `workspaces`, `memberships`, `workspace_invitations` ;
- `artifacts`, `artifact_versions` ;
- `share_links` ;
- `comments` ;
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
pnpm test        # 5 tests OK
pnpm build       # OK
```

Smoke MCP :

```bash
HOME_ARTIFACT_URL=http://localhost:3000 \
HOME_ARTIFACT_TOKEN=ha_pat_REPLACE_ME \
pnpm test:smoke
```

Le smoke teste : `initialize`, `tools/list`, création, lecture, update, conflit, commentaire, publication, ouverture du lien public.

Tests manuels effectués :

- inscription / login ;
- création de workspace d’équipe ;
- invitation + acceptation + contrôle des droits ;
- flow OAuth complet avec PKCE ;
- connexion MCP via OAuth et PAT ;
- collaboration Docs avec deux clients WebSocket ;
- build Docker + migration + healthcheck.

Tests manquants :

- Playwright/E2E navigateur complet ;
- tests de charge ;
- tests d’intrusion ;
- restauration de sauvegarde automatisée.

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

### Hors périmètre

- Design, Motion, Design Systems ;
- Sheets, Data, Whiteboards ;
- console de chat ;
- Explore public ;
- IA d’artefact et connecteurs MCP entrants ;
- applications natives.

---

## 10. Prochaines étapes recommandées

### Fait récemment

- **CI GitHub Actions** (`.github/workflows/ci.yml`) : typecheck, tests unitaires, build, migrations, E2E Playwright.
- **Tests E2E Playwright** : artefact + partage public + commentaire, collaboration live Docs et Slides avec autosave, OAuth/MCP, CSRF, rate limiting, changement/réinitialisation de mot de passe, invitation/ACL/ancrage.
- **Sécurité** : CSRF, rate limiting distribué PostgreSQL, protection DCR, en-têtes de sécurité.
- **Commentaires ancrés** et **ACL par artefact** (Viewer/Commenter/Contributor/Editor) avec UI de partage membre.
- **Mot de passe** : changement connecté + reset admin à usage unique.
- **Collaboration** : autosave par versions, persistance Yjs, collaboration live Slides.

### Priorité 1 — Stabiliser la V1

1. **Collaboration** : reconnexion automatique, curseurs/sélections distants.
2. **Commentaires** : mentions, notifications, réouverture.
3. **Droits** : groupes, dossiers partagés, transfert de propriété.
4. **Exploitation** : S3/uploads, sauvegardes, audit étendu.

### Priorité 2 — Équipes

- Invitations par email via SMTP (actuellement lien copié).

### Priorité 3 — V1.1

- Sheets avec Univer core (Apache-2.0).
- Whiteboards avec Excalidraw (MIT).
- Data avec connecteurs.
- Pas de tldraw, pas de moteur AGPL/SSPL/CC-BY-NC.
- Voir [`SPEC_PRODUIT.md`](SPEC_PRODUIT.md) section 20.3.

### Priorité 4 — Production

- S3, uploads, antivirus.
- Embed.
- Sauvegardes, rétention, audit export.
- Helm, Prometheus, OpenTelemetry.
- Reverse proxy TLS + WSS pour la collaboration.
- Tests de charge et test d’intrusion.

---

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
| Collab | `scripts/collab.mjs`, `src/components/CollabMarkdownEditor.tsx` |

---

## 12. Checklist de reprise

- [ ] Lire le README et `IMPLEMENTATION_STATUS`.
- [ ] Vérifier `git status` et ne rien supprimer.
- [ ] Créer un commit initial si demandé.
- [ ] Lancer `pnpm typecheck`, `pnpm test`, `pnpm build`.
- [ ] Vérifier `pnpm db:migrate`.
- [ ] Lancer `pnpm dev:all`.
- [ ] Créer un compte neuf, pas réutiliser le compte de démo.
- [ ] Créer un token, tester `pnpm test:smoke`.
- [ ] Ouvrir un Doc, vérifier `Live`.
- [ ] Tester un conflit de version.
- [ ] Tester un lien public sans session.
- [ ] Tester OAuth avec un client MCP.
- [ ] Lire la section 9 avant de promettre une V1 production.

---

*Fin du handoff.*
