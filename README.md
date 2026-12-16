# Home Artifact

**Universal, agent-agnostic, self-hosted artifacts.**

> Statut : spécification complète + alpha V1 exécutable. L’application permet à un agent MCP de créer un artefact, à un humain de l’éditer et de le partager, avec versions, commentaires, équipes et collaboration live sur les documents.

Home Artifact reproduit les capacités de Claude Artifacts dans une architecture ouverte :

- tout agent compatible MCP peut créer, lire, modifier, commenter et publier des artefacts ;
- les humains disposent d’une interface de canevas, d’édition, de commentaires et de partage ;
- les comptes, workspaces, rôles et données appartiennent à l’instance ;
- l’ensemble se déploie sur l’infrastructure du client.

## Ce qui fonctionne

- inscription, connexion, sessions et Argon2id ;
- workspaces personnels et d’équipe ;
- invitations par lien, rôles owner/admin/member ;
- droits fins par artefact : Viewer, Commenter, Contributor, Editor ;
- artefacts HTML, Markdown, Docs et Slides ;
- versions, conflits de version, restauration et suppression logique ;
- commentaires ancrés (sélection de texte, slide, page) avec résolution ;
- changement de mot de passe connecté et liens de réinitialisation à usage unique générés par l’administrateur ;
- collaboration live Docs/Markdown **et Slides** via Yjs + WebSocket ;
- autosave collaboratif : état Yjs persisté en PostgreSQL et versions créées après une courte pause ou à la déconnexion ;
- liens publics non listés, révocables et `noindex` ;
- viewer public sans compte ;
- HTML sandboxé sans cookie ni accès parent ;
- PAT et OAuth 2.1 pour MCP ;
- outils MCP : `artifact_create`, `artifact_list`, `artifact_get`, `artifact_update`, `artifact_versions_list`, `artifact_publish`, `artifact_comment_list`, `artifact_comment_create` ;
- l’upload de fichiers n’est pas encore disponible (les artefacts sont créés via texte/HTML/Markdown/JSON) ;
- vue d’administration minimale ;
- protection CSRF (cookie double-submit + en-tête), vérification d’origine, rate limiting distribué en PostgreSQL et en-têtes de sécurité ;
- DCR OAuth désactivable ou protégé par token ;
- Docker, migrations, healthcheck, smoke test MCP, CI GitHub Actions et tests E2E Playwright.

**Exclus du périmètre actuel :** Design, Motion et Design Systems. **Planifiés V1.1 :** Sheets, Data, Whiteboards.

## Prérequis

- Node.js 22 ou plus récent ;
- pnpm 10 ou plus récent ;
- PostgreSQL 16 ou plus récent ;
- Docker uniquement si vous utilisez la base conteneurisée.

## Démarrage local

### 1. Installer les dépendances

```bash
cp .env.example .env
pnpm install
```

Le fichier `.env` minimal est :

```dotenv
DATABASE_URL=postgres://homeartifact:homeartifact@localhost:5432/homeartifact
PUBLIC_BASE_URL=http://localhost:3000
NODE_ENV=development
COLLAB_PORT=1234
```

`PUBLIC_BASE_URL` doit correspondre exactement à l’URL utilisée par le navigateur. Les cookies sont `Secure` automatiquement si cette URL est en `https://`.

### 2. Démarrer PostgreSQL

Avec Docker :

```bash
docker run -d --name homeartifact-db \
  -e POSTGRES_USER=homeartifact \
  -e POSTGRES_PASSWORD=homeartifact \
  -e POSTGRES_DB=homeartifact \
  -p 5432:5432 \
  postgres:17-alpine
```

Ou avec une instance PostgreSQL existante : adaptez `DATABASE_URL`.

### 3. Appliquer les migrations

```bash
pnpm db:migrate
```

La commande est idempotente et utilise les migrations Drizzle du dossier `drizzle/`.

### 4. Lancer l’application

```bash
pnpm dev:all
```

Cette commande démarre :

- l’application Next.js sur [http://localhost:3000](http://localhost:3000) ;
- le serveur de collaboration WebSocket sur `ws://localhost:1234`.

Pour lancer les deux séparément :

```bash
# terminal 1
pnpm dev

# terminal 2
pnpm collab
```

Sans `pnpm collab`, l’application fonctionne ; l’édition live des documents affiche simplement `Offline`.

### 5. Créer le premier compte

Ouvrir [http://localhost:3000/register](http://localhost:3000/register).

Le premier compte devient administrateur d’instance. Un workspace personnel est créé automatiquement.

## Démarrage avec Docker Compose

Si votre installation dispose du plugin Docker Compose :

```bash
docker compose up --build
```

Services :

| Service | URL / port | Rôle |
|---|---|---|
| `app` | `http://localhost:3000` | Application Next.js, migrations automatiques |
| `collab` | `ws://localhost:1234` | Collaboration live Yjs |
| `db` | localhost:5432 | PostgreSQL |

Le `Dockerfile` utilise un build multi-stage et exécute les migrations avant de démarrer Next.js.

Si l’application doit être exposée sur un autre domaine, modifiez `PUBLIC_BASE_URL` dans `docker-compose.yml` et reconstruisez. En production, placez l’application et le serveur de collaboration derrière un reverse proxy TLS et utilisez `wss://` pour la collaboration.

## Créer une équipe

1. Se connecter.
2. Aller dans **Team**.
3. Cliquer sur **Create one**.
4. Donner un nom au workspace.
5. Inviter une personne par email.
6. Copier le lien d’invitation affiché et l’envoyer.

L’invitation expire après 7 jours. L’invité doit se connecter avec l’adresse email invitée. Les owners et admins peuvent inviter ; les membres peuvent consulter la bibliothèque du workspace. Les rôles fins par artefact sont prévus dans la suite du V1.

## Utiliser MCP

Home Artifact n’a **aucune console de chat**. Les agents se connectent via MCP.

### Option A — PAT

1. Aller dans **Agents**.
2. Créer un token.
3. Copier le token : il n’est affiché qu’une fois.
4. Configurer le client MCP :

```json
{
  "mcpServers": {
    "home-artifact": {
      "type": "http",
      "url": "http://localhost:3000/api/mcp",
      "headers": {
        "Authorization": "Bearer ha_pat_REPLACE_ME"
      }
    }
  }
}
```

### Option B — OAuth 2.1

Le serveur publie les métadonnées suivantes :

- `GET /.well-known/oauth-protected-resource`
- `GET /.well-known/oauth-protected-resource/mcp`
- `GET /.well-known/oauth-authorization-server`
- `GET /.well-known/openid-configuration`
- `POST /oauth/register` (DCR)
- `GET /oauth/authorize`
- `POST /oauth/token`
- `POST /oauth/revoke`

Un client MCP compatible OAuth découvre le serveur, s’enregistre, ouvre la page de consentement, puis reçoit un access token et un refresh token. Les tokens OAuth sont révocables dans **Agents**.

### Tester MCP avec curl

```bash
curl -s http://localhost:3000/api/mcp \
  -H "Authorization: Bearer $HOME_ARTIFACT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

Créer un document :

```bash
curl -s http://localhost:3000/api/mcp \
  -H "Authorization: Bearer $HOME_ARTIFACT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc":"2.0",
    "id":2,
    "method":"tools/call",
    "params":{
      "name":"artifact_create",
      "arguments":{
        "type":"doc",
        "title":"Launch brief",
        "content":{"kind":"doc","markdown":"# Launch brief\n\nWritten by an MCP agent."}
      }
    }
  }'
```

Le résultat contient l’URL de l’artefact, sa version et son hash de contenu.

### Outils MCP

| Outil | Rôle |
|---|---|
| `artifact_create` | Créer un artefact versionné. |
| `artifact_list` | Lister les artefacts du workspace. |
| `artifact_get` | Lire un artefact. |
| `artifact_update` | Créer une version avec `expectedVersion`. |
| `artifact_versions_list` | Lister les versions. |
| `artifact_publish` | Créer un lien public non listé. |
| `artifact_comment_list` | Lire les commentaires. |
| `artifact_comment_create` | Ajouter un commentaire. |

## Collaboration live

Le serveur `scripts/collab.mjs` synchronise les documents Markdown via Yjs. Le client édite le document en temps réel et affiche le nombre d’éditeurs connectés.

- Serveur : `pnpm collab`.
- URL par défaut : `ws://<host>:1234/?artifactId=…`.
- Authentification : cookie de session et vérification de l’appartenance au workspace.
- Sauvegarde : bouton **Save version** (la session live n’est pas encore autosauvegardée).
- Slides : édition versionnée simple, collaboration live pas encore branchée.

Pour un déploiement HTTPS, configurez un reverse proxy WebSocket et définissez `NEXT_PUBLIC_COLLAB_URL=wss://votre-domaine/collab` avant le build.

## Configuration

| Variable | Obligatoire | Rôle |
|---|---|---|
| `DATABASE_URL` | Oui | Connexion PostgreSQL. |
| `PUBLIC_BASE_URL` | Oui | URL publique exacte de l’application ; détermine l’origine OAuth, les liens de partage et le flag `Secure` des cookies. |
| `NODE_ENV` | Non | `development` ou `production`. |
| `COLLAB_PORT` | Non | Port WebSocket, `1234` par défaut. |
| `COLLAB_AUTOSAVE_MS` | Non | Délai d’inactivité avant l’autosave d’une version, `2500` ms par défaut. |
| `COLLAB_PERSIST_MS` | Non | Délai de persistance de l’état Yjs, `400` ms par défaut. |
| `NEXT_PUBLIC_COLLAB_URL` | Non | URL WebSocket explicite, utile derrière un reverse proxy TLS. |
| `PORT` | Non | Port Next.js si vous adaptez le démarrage. |
| `OAUTH_DCR_ENABLED` | Non | Mettre `false` pour désactiver l’enregistrement dynamique de clients OAuth en production. |
| `OAUTH_DCR_TOKEN` | Non | Si défini, exige `Authorization: Bearer <token>` sur `/oauth/register`. |

Ne commitez jamais le fichier `.env`.

## Vérifications

```bash
pnpm typecheck
pnpm test
pnpm build
```

Tests E2E Playwright (l’application et le serveur de collaboration doivent être lancés, la base migrée) :

```bash
pnpm test:e2e
```

Ils couvrent l’inscription, la création/édition/publication d’un artefact, la collaboration live Docs et Slides avec autosave, OAuth + MCP, la protection CSRF, le rate limiting PostgreSQL, le changement/réinitialisation de mot de passe, l’invitation d’un membre et la matrice Viewer/Commenter/Editor avec commentaire ancré.

Test de fumée MCP :

```bash
HOME_ARTIFACT_URL=http://localhost:3000 \
HOME_ARTIFACT_TOKEN=ha_pat_REPLACE_ME \
pnpm test:smoke
```

Le test vérifie : `initialize`, `tools/list`, création, lecture, mise à jour, conflit de version, commentaire, publication et ouverture du lien public.

## Dépannage

### `ERR_PNPM_IGNORED_BUILDS` à l’installation

Autoriser les scripts de build nécessaires :

```bash
pnpm approve-builds --all
pnpm install
```

### `DATABASE_URL is not configured`

Le fichier `.env` est absent ou n’est pas chargé. Vérifiez `DATABASE_URL` et relancez `pnpm db:migrate`.

### `ECONNREFUSED 127.0.0.1:5432`

PostgreSQL n’est pas démarré ou n’écoute pas sur le port attendu :

```bash
docker ps
docker logs homeartifact-db
```

### MCP retourne 401

Vérifiez que le header est exactement :

```http
Authorization: Bearer ha_pat_...
```

Le token doit être actif et ne pas avoir été révoqué. Pour OAuth, vérifiez que `resource_metadata` pointe vers la bonne URL publique.

### MCP retourne 403

Le token est valide mais le scope manque, ou l’utilisateur n’a pas les droits sur l’artefact. Les scopes disponibles sont `artifacts:read`, `artifacts:create`, `artifacts:update`, `artifacts:publish`, `comments:read`, `comments:write`.

### Collaboration `Offline`

Le serveur `pnpm collab` n’est pas lancé, ou le port `1234` est bloqué. Vérifiez :

```bash
curl http://localhost:1234
```

Une réponse HTTP n’est pas nécessaire : l’important est que le port accepte les connexions WebSocket. En HTTPS, utilisez un proxy `wss://` et `NEXT_PUBLIC_COLLAB_URL`.

### Les cookies ne restent pas connectés

`PUBLIC_BASE_URL` doit correspondre au protocole et au host utilisés. En local : `http://localhost:3000`. En HTTPS, le cookie devient `Secure`.

### OAuth : `invalid authorization request`

Vérifiez que `redirect_uri` est exactement celle enregistrée via DCR, que `code_challenge_method` vaut `S256` et que `resource` vaut `PUBLIC_BASE_URL/api/mcp`.

### Port occupé

```bash
lsof -i :3000
lsof -i :1234
```

### Accès administrateur

Le premier compte créé est administrateur d’instance. Le lien **Admin** apparaît dans la navigation et donne les compteurs utilisateurs/workspaces/artefacts ainsi que la génération de liens de réinitialisation de mot de passe. Les politiques avancées restent à ajouter.

## Limites de l’alpha

- OAuth DCR reste activé par défaut ; désactivez-le ou protégez-le par token avant une exposition publique.
- Pas de vérification d’email ni de MFA (hors périmètre actuel).
- Réinitialisation de mot de passe : changement connecté dans les réglages + lien à usage unique (1 h) généré par un administrateur d’instance. Aucun email/SMTP n’est configuré ; le lien doit être transmis hors bande.
- Le rate limiting est stocké dans PostgreSQL et partagé entre instances ; le nettoyage des vieilles fenêtres est opportuniste.
- La protection CSRF est un cookie double-submit ; les clients Bearer (MCP) en sont exclus car non ambiants.
- Le contenu est stocké dans PostgreSQL en JSONB ; le stockage objet S3 est une cible de déploiement.
- Collaboration live Docs/Markdown et Slides avec autosave par versions ; pas encore d’autosave par frappe (débounce après pause) ni de curseurs distants.
- Commentaires ancrés sur texte, slide ou page ; pas encore de mentions, notifications, fils imbriqués ni réouverture.
- ACL par artefact disponibles ; pas encore de groupes, dossiers partagés ni transfert de propriété.
- Tests E2E limités aux parcours principaux ; couverture exhaustive et tests de charge à venir.
- Sauvegardes, rétention et audit avancé à industrialiser.

## Documentation

| Document | Contenu |
|---|---|
| [`HANDOFF.md`](HANDOFF.md) | Consignes de reprise pour une nouvelle session de développement. |
| [`SPEC_PRODUIT.md`](SPEC_PRODUIT.md) | Spécification produit complète. |
| [`docs/BACKLOG_V1.md`](docs/BACKLOG_V1.md) | Backlog, stories et critères d’acceptation. |
| [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md) | État réel de l’alpha, tests et limites. |
| [`docs/SPEC_MCP_ET_API.md`](docs/SPEC_MCP_ET_API.md) | Contrat MCP/API, OAuth, outils, erreurs. |
| [`docs/ARCHITECTURE_ET_SECURITE.md`](docs/ARCHITECTURE_ET_SECURITE.md) | Architecture, sécurité et auto-hébergement. |
| [`docs/PARITE_CLAUDE_ARTIFACTS.md`](docs/PARITE_CLAUDE_ARTIFACTS.md) | Analyse de parité et exclusions. |

## Licence

Apache License 2.0 pour le code, le SDK, le CLI, les schémas et la documentation. Voir [`LICENSE`](LICENSE) et [`NOTICE`](NOTICE). Les marques, logos et noms commerciaux ne sont pas couverts par la licence.
