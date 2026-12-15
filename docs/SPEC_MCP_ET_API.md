# Home Artifact — Spécification MCP et API

**Annexe normative de [`SPEC_PRODUIT.md`](../SPEC_PRODUIT.md)**

| Champ | Valeur |
|---|---|
| Version | 1.1 |
| Date | 15 décembre 2026 |
| Statut | Normatif pour les contrats d'interface |
| Portée | Serveur MCP, MCP Apps, API REST, temps réel, webhooks, erreurs, sécurité des interfaces |

---

## 1. Principes de conception

1. **MCP est l'interface Agent principale.** Toute capacité produit centrale doit être accessible via MCP. L'API REST sert l'interface web, les intégrations et les fallbacks.
2. **Aucune confiance dans le client.** Chaque requête est authentifiée, autorisée et validée côté serveur, même si l'interface a déjà masqué l'action.
3. **Identité composite.** Une action est toujours attribuée à un utilisateur (ou service account), une connexion d'agent, un client et éventuellement un modèle.
4. **Moindre privilège.** Les scopes OAuth sont granulaires ; les outils retournés par `tools/list` sont filtrés ; les ACL sont intersectées avec les scopes.
5. **Contrats stables.** Les noms d'outils, schémas d'entrée/sortie et codes d'erreur sont versionnés. Un changement cassant suit un cycle de dépréciation.
6. **Idempotence et concurrence explicites.** Les mutations peuvent être rejouées sans doublon et ne peuvent pas écraser une version récente sans conflit.
7. **Sorties structurées et lisibles.** Chaque outil retourne `structuredContent` et un texte de secours pour les hosts qui ne lisent pas le structured output.
8. **Sécurité des contenus non fiables.** Les textes, commentaires, fichiers et sorties d'outils sont balisés comme non fiables. Aucun contenu utilisateur ne doit être interprété comme une instruction système.

---

## 2. Standards et versions

### 2.1 Standards cibles

| Standard | Usage |
|---|---|
| MCP 2026-07-28 | Protocole principal, transports, outils, ressources, autorisation. |
| MCP 2025-11-25 | Compatibilité avec les hosts qui n'ont pas encore migré. |
| MCP Apps 2026-01-26 | UI inline via ressource `ui://`. |
| OAuth 2.1 draft-ietf-oauth-v2-1-13 | Autorisation. |
| RFC 9728 | Protected Resource Metadata. |
| RFC 8414 / OIDC Discovery | Découverte du serveur d'autorisation. |
| RFC 8707 | Resource Indicators et audience des tokens. |
| RFC 9207 | Validation de l'émetteur dans la réponse d'autorisation. |
| RFC 9457 | Format des erreurs REST (`application/problem+json`). |
| RFC 9110 | Sémantique HTTP, ETag, If-Match. |
| JSON Schema 2020-12 | Schémas MCP et API. |
| OpenAPI 3.1 | Description de l'API REST. |

### 2.2 Négociation de version

- Le serveur expose `MCP-Protocol-Version` dans les réponses.
- Le client envoie `MCP-Protocol-Version` sur chaque requête HTTP.
- Le serveur accepte `2026-07-28` et `2025-11-25`.
- Pour `2025-11-25`, le serveur maintient le handshake `initialize` et les sessions si le client les demande.
- Le serveur annonce `protocolVersion` dans `serverInfo` et dans les métadonnées de découverte.
- Une version inconnue reçoit `400` avec la liste des versions supportées.
- Le support de `2025-11-25` est garanti jusqu'au 30 juin 2027 au minimum.

### 2.3 Transport

- Endpoint principal : `POST https://homeartifact.example.com/mcp`.
- Streamable HTTP : réponse JSON ou flux SSE pour une requête.
- `GET /mcp` peut ouvrir un flux de notifications pour les clients qui le supportent.
- `DELETE /mcp` termine une session legacy si applicable.
- Un bridge local `home-artifact-mcp` peut exposer stdio et relayer vers HTTP pour les clients sans transport distant.
- Un endpoint SSE legacy (`/sse` + `/messages`) peut être activé en mode compatibilité pour les clients antérieurs ; il est désactivé par défaut et peut être coupé par l'admin.
- Aucun WebSocket MCP personnalisé : le temps réel produit utilise `/realtime`.

---

## 3. Découverte et autorisation

### 3.1 Protected Resource Metadata

`GET https://homeartifact.example.com/.well-known/oauth-protected-resource/mcp`

```json
{
  "resource": "https://homeartifact.example.com/mcp",
  "authorization_servers": ["https://homeartifact.example.com"],
  "scopes_supported": [
    "artifacts:read",
    "artifacts:create",
    "artifacts:update",
    "artifacts:delete",
    "artifacts:publish",
    "shares:manage",
    "comments:read",
    "comments:write",
    "files:write",
    "exports:create",
    "data:read",
    "data:write",
    "templates:read",
    "connectors:invoke",
    "offline_access"
  ],
  "bearer_methods_supported": ["header"],
  "resource_documentation": "https://docs.homeartifact.example.com/mcp"
}
```

Le document est aussi exposé au chemin dérivé de l'endpoint si nécessaire. Le champ `resource` doit correspondre exactement à l'URL canonique utilisée par le client, sans fragment ni slash final incohérent.

### 3.2 Challenge HTTP

Sans token valide :

```http
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer resource_metadata="https://homeartifact.example.com/.well-known/oauth-protected-resource/mcp",
                         scope="artifacts:read"
```

Avec un token mais un scope insuffisant :

```http
HTTP/1.1 403 Forbidden
WWW-Authenticate: Bearer error="insufficient_scope",
                         scope="artifacts:publish shares:manage",
                         resource_metadata="https://homeartifact.example.com/.well-known/oauth-protected-resource/mcp"
```

### 3.3 Serveur d'autorisation

Home Artifact agit comme serveur d'autorisation OAuth 2.1 pour les clients MCP, ou délègue à un IdP compatible. Endpoints :

| Endpoint | Rôle |
|---|---|
| `/.well-known/oauth-authorization-server` | Métadonnées OAuth. |
| `/.well-known/openid-configuration` | Métadonnées OIDC. |
| `/oauth/authorize` | Consentement utilisateur. |
| `/oauth/token` | Échange de code, refresh, révocation. |
| `/oauth/register` | Enregistrement dynamique (désactivable). |
| `/oauth/revoke` | Révocation. |
| `/oauth/introspect` | Introspection interne. |

Le serveur supporte :

- Authorization Code + PKCE (`S256`) obligatoire ;
- Client ID Metadata Documents (recommandé) ;
- Dynamic Client Registration (compatibilité, désactivable) ;
- clients pré-enregistrés pour les intégrations d'entreprise ;
- refresh tokens rotatifs ;
- `resource` dans la requête d'autorisation et de token ;
- `iss` dans la réponse d'autorisation ;
- scopes granulaires et step-up.

### 3.4 Cycle de consentement

1. Le client MCP appelle `/mcp` sans token.
2. Le serveur renvoie `401` et la découverte.
3. Le client découvre le serveur d'autorisation.
4. Le client obtient un `client_id` (CIMD, DCR ou pré-enregistré).
5. Le navigateur ouvre `/oauth/authorize` avec PKCE.
6. L'utilisateur se connecte si nécessaire.
7. Il choisit le workspace et les scopes.
8. Il voit un résumé lisible :
   - « Créer et modifier des artefacts dans Acme » ;
   - « Publier des artefacts avec un lien public » ;
   - « Lire et répondre aux commentaires ».
9. Il approuve. Le token est émis pour l'audience `https://homeartifact.example.com/mcp`.
10. Le client appelle les outils.

**Règles :**

- Un token est lié à un workspace (`ah_ws`).
- Un token ne peut pas changer de workspace sans nouvelle autorisation.
- Le consentement est révocable depuis **Paramètres > Agents**.
- La révocation invalide les access tokens et refresh tokens associés.
- Un agent ne peut jamais obtenir un scope supérieur au rôle de l'utilisateur dans le workspace.

### 3.5 Scopes

| Scope | Autorise |
|---|---|
| `artifacts:read` | Lister, lire les métadonnées, versions et contenus autorisés. |
| `artifacts:create` | Créer un artefact. |
| `artifacts:update` | Modifier le contenu, le titre, les métadonnées. |
| `artifacts:delete` | Mettre en corbeille, archiver, restaurer, purger selon rôle. |
| `artifacts:publish` | Créer ou révoquer des publications et liens. |
| `shares:manage` | Gérer les invitations, groupes et rôles. |
| `comments:read` | Lire les fils et l'activité. |
| `comments:write` | Créer, répondre, résoudre des fils. |
| `files:write` | Uploader des fichiers et pièces jointes. |
| `exports:create` | Demander et télécharger des exports. |
| `data:read` | Lire les données d'un artefact. |
| `data:write` | Écrire les données d'un artefact. |
| `templates:read` | Lister et instancier les modèles autorisés. |
| `connectors:invoke` | Appeler un outil de connecteur autorisé par l'utilisateur. |
| `offline_access` | Obtenir un refresh token. |

Les scopes sont **cumulatifs** mais ne contournent jamais les ACL. Exemple : `artifacts:read` ne donne pas accès à un artefact privé d'un autre utilisateur.

### 3.6 Tokens personnels

Pour les clients sans OAuth :

```http
Authorization: Bearer ah_pat_<random>
```

Propriétés :

- création par l'utilisateur, avec nom, workspace, scopes et expiration ;
- hash Argon2id en base, jamais réaffiché ;
- dernier usage et IP enregistrés ;
- révocation immédiate ;
- limite de 25 par utilisateur par défaut ;
- impossibilité de créer un PAT avec un scope que l'utilisateur n'a pas.

### 3.7 Service accounts

Pour les automatisations d'organisation :

- identité non humaine, rattachée à un workspace ;
- authentification par secret ou clé privée ;
- scopes explicites ;
- quotas propres ;
- aucun accès à l'interface web ;
- rotation obligatoire ;
- audit séparé.

---

## 4. Capacités MCP

### 4.1 Capacités déclarées

```json
{
  "capabilities": {
    "tools": { "listChanged": true },
    "resources": { "subscribe": true, "listChanged": true },
    "prompts": { "listChanged": true },
    "logging": {},
    "extensions": {
      "io.modelcontextprotocol/ui": {}
    }
  }
}
```

Les capacités sont négociées avec le client. Les outils, ressources et prompts non supportés restent disponibles via API REST.

### 4.2 Filtrage

`tools/list` retourne uniquement :

- les outils autorisés par les scopes du token ;
- les outils dont l'utilisateur a le rôle minimal ;
- les outils compatibles avec le workspace ;
- les outils non désactivés par l'admin.

Le filtrage ne doit pas dépendre de l'état de connexion pour les versions 2026-07-28. Il dépend des credentials de la requête, ce qui est autorisé.

### 4.3 Annotations

Chaque outil déclare :

```json
{
  "annotations": {
    "title": "Créer un artefact",
    "readOnlyHint": false,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  }
}
```

| Outil | readOnly | destructive | idempotent | openWorld |
|---|---:|---:|---:|---:|
| `artifact_list` | oui | non | oui | non |
| `artifact_get` | oui | non | oui | non |
| `artifact_create` | non | non | oui | non |
| `artifact_update` | non | non | non | non |
| `artifact_apply_edits` | non | non | selon clé | non |
| `artifact_delete` | non | oui | oui | non |
| `artifact_publish` | non | non | oui | oui |
| `artifact_share` | non | non | oui | non |
| `artifact_export` | non | non | oui | non |
| `artifact_view` | oui | non | oui | non |
| `connector_tool_call` | selon outil | selon outil | selon outil | oui |

`openWorldHint: true` signale qu'une action peut affecter un système externe (publication, connecteur, email).

---

## 5. Catalogue des outils

### 5.1 Vue d'ensemble

| Outil | Rôle | Scope minimal | Version |
|---|---|---|---|
| `artifact_create` | Créer un artefact typé. | `artifacts:create` | V1 |
| `artifact_get` | Lire métadonnées, manifeste ou contenu. | `artifacts:read` | V1 |
| `artifact_list` | Lister les artefacts accessibles. | `artifacts:read` | V1 |
| `artifact_search` | Rechercher dans les artefacts accessibles. | `artifacts:read` | V1 |
| `artifact_update` | Remplacer le contenu ou les métadonnées avec contrôle de version. | `artifacts:update` | V1 |
| `artifact_apply_edits` | Appliquer des opérations ciblées. | `artifacts:update` | V1 |
| `artifact_duplicate` | Créer une copie privée. | `artifacts:create` + read | V1 |
| `artifact_delete` | Archiver, mettre en corbeille, purger. | `artifacts:delete` | V1 |
| `artifact_publish` | Publier un lien ou une audience. | `artifacts:publish` | V1 |
| `artifact_unpublish` | Révoquer une publication. | `artifacts:publish` | V1 |
| `artifact_share` | Inviter ou modifier un accès. | `shares:manage` | V1 |
| `artifact_unshare` | Retirer un accès. | `shares:manage` | V1 |
| `artifact_versions_list` | Lister les versions. | `artifacts:read` | V1 |
| `artifact_version_get` | Lire une version et son diff. | `artifacts:read` | V1 |
| `artifact_version_restore` | Restaurer une version. | `artifacts:update` | V1 |
| `artifact_comment_list` | Lister les commentaires. | `comments:read` | V1 |
| `artifact_comment_create` | Créer un fil. | `comments:write` | V1 |
| `artifact_comment_reply` | Répondre à un fil. | `comments:write` | V1 |
| `artifact_comment_resolve` | Résoudre ou rouvrir. | `comments:write` | V1 |
| `artifact_activity_list` | Lire l'activité. | `artifacts:read` | V1 |
| `artifact_export` | Demander un export. | `exports:create` | V1 |
| `artifact_export_status` | Suivre/télécharger un export. | `exports:create` | V1 |
| `artifact_view` | Afficher via MCP Apps. | `artifacts:read` | V1.1 |
| `artifact_file_create_upload` | Créer une URL d'upload. | `files:write` | V1 |
| `artifact_file_complete_upload` | Finaliser et analyser un upload. | `files:write` | V1 |
| `template_list` | Lister les modèles. | `templates:read` | V1 |
| `template_instantiate` | Créer depuis un modèle. | `artifacts:create` | V1 |
| `artifact_data_query` | Lire les données d'un artefact. | `data:read` | V1.1 |
| `artifact_data_set` | Écrire des documents. | `data:write` | V1.1 |
| `artifact_data_delete` | Supprimer des documents. | `data:write` | V1.1 |
| `connector_list` | Lister les connecteurs disponibles. | `connectors:invoke` | V1.1 |
| `connector_tools_list` | Lister les outils d'un connecteur. | `connectors:invoke` | V1.1 |
| `connector_tool_call` | Appeler un outil de connecteur. | `connectors:invoke` | V1.1 |

Un client basique ne voit que les outils correspondant à ses scopes. Un agent de lecture seule voit 4 à 6 outils, pas 30.

### 5.2 Types communs

```ts
type ArtifactType =
  | "html"
  | "markdown"
  | "doc"
  | "slides"
  | "sheet"
  | "whiteboard"
  | "data"
  | "bundle";

type ArtifactStatus = "draft" | "active" | "archived" | "trashed" | "purged";
type Visibility = "private" | "invited" | "workspace" | "link";
type Role = "viewer" | "commenter" | "contributor" | "editor" | "owner";

interface ArtifactSummary {
  id: string;                 // ULID opaque
  type: ArtifactType;
  title: string;
  description?: string;
  status: ArtifactStatus;
  visibility: Visibility;
  url: string;
  owner: PrincipalSummary;
  current_version: number;
  published_version?: number;
  created_at: string;
  updated_at: string;
  capabilities: CapabilitySummary;
  tags?: string[];
}

interface Artifact extends ArtifactSummary {
  manifest: ArtifactManifest;
  links: {
    self: string;
    content: string;
    versions: string;
    comments: string;
    public?: string;
    embed?: string;
  };
  permissions: {
    role: Role;
    can_edit: boolean;
    can_share: boolean;
    can_delete: boolean;
    can_publish: boolean;
  };
}

interface VersionSummary {
  number: number;
  id: string;
  hash: string;
  size: number;
  created_at: string;
  created_by: PrincipalSummary;
  via: "human" | "agent" | "system" | "import";
  message?: string;
  is_checkpoint: boolean;
  is_published: boolean;
}

interface ArtifactManifest {
  schema: "home-artifact/v1";
  type: ArtifactType;
  title: string;
  entry?: string;
  capabilities: {
    network?: {
      connect: string[];
      resources: string[];
      frames: string[];
    };
    storage?: "personal" | "shared" | "both" | null;
    ai?: { connector_id?: string } | null;
    connectors?: Array<{ connector_id: string; tools: string[] }>;
    downloads?: boolean;
    clipboard_write?: boolean;
    open_links?: boolean;
  };
  accessibility?: {
    title?: string;
    description?: string;
    language?: string;
  };
  metadata?: Record<string, unknown>;
}
```

### 5.3 `artifact_create`

**Description pour le modèle :** « Crée un artefact durable et versionné. Utiliser cet outil lorsqu'un contenu est autonome, substantiel, destiné à être rouvert, modifié ou partagé. Ne pas l'utiliser pour une réponse conversationnelle courte. »

**Entrée :**

```json
{
  "type": "html",
  "title": "Tableau de bord des déploiements",
  "description": "Vue hebdomadaire des échecs de déploiement par service.",
  "content": {
    "kind": "files",
    "entry": "index.html",
    "files": [
      {
        "path": "index.html",
        "content": "<!doctype html><html lang=\"fr\">...</html>",
        "encoding": "utf-8"
      }
    ]
  },
  "manifest": {
    "schema": "home-artifact/v1",
    "type": "html",
    "title": "Tableau de bord des déploiements",
    "capabilities": {
      "network": { "connect": [], "resources": [], "frames": [] },
      "storage": null,
      "ai": null,
      "connectors": [],
      "downloads": true
    }
  },
  "folder_id": null,
  "tags": ["deploiement", "dashboard"],
  "idempotency_key": "01JQ8Z5K4W7M2N9P3R6T8V1X0B",
  "origin": {
    "host": "claude-code",
    "conversation_id": "conv_123",
    "message_id": "msg_456"
  }
}
```

**Sortie :**

```json
{
  "artifact": {
    "id": "art_01JQ8Z5K4W7M2N9P3R6T8V1X0B",
    "type": "html",
    "title": "Tableau de bord des déploiements",
    "status": "active",
    "visibility": "private",
    "url": "https://homeartifact.example.com/a/art_01JQ...",
    "current_version": 1
  },
  "version": {
    "number": 1,
    "id": "ver_01JQ...",
    "hash": "sha256:...",
    "created_at": "2026-12-15T18:22:00Z",
    "via": "agent"
  },
  "warnings": []
}
```

**Règles :**

- `content` est une union discriminée :
  - `{kind:"files", entry, files[]}` pour HTML, Markdown, SVG, bundle ;
  - `{kind:"document", schema, data}` pour doc, slides, sheet, whiteboard, data ;
  - `{kind:"template", template_id, initial_content?}` pour partir d'un modèle.
- Les fichiers texte sont limités à 2 Mo chacun et 25 Mo au total.
- Les binaires passent par les outils d'upload.
- Le manifeste est validé avant stockage.
- Les scripts externes non déclarés sont supprimés et signalés dans `warnings`.
- `idempotency_key` est recommandé ; si absent, le serveur peut dédupliquer une requête identique reçue moins de 60 secondes après la première.
- `origin` est facultatif et purement informatif ; il ne donne aucun droit.
- Le retour inclut toujours `url`, même si l'artefact est privé.

### 5.4 `artifact_get`

**Entrée :**

```json
{
  "artifact_id": "art_01JQ...",
  "include": ["metadata", "manifest", "permissions"],
  "content": "none"
}
```

Valeurs de `content` : `none` (défaut), `preview` (version rendue), `canonical` (JSON ou fichiers). `canonical` peut être volumineux ; préférer `artifact://` pour les ressources.

**Sortie :** `Artifact`.

**Règles :**

- Un utilisateur sans accès reçoit `not_found` pour ne pas révéler l'existence.
- Les URLs retournées sont des liens d'application, pas des credentials.
- `permissions` reflète les droits effectifs, pas seulement les ACL directes.

### 5.5 `artifact_list`

**Entrée :**

```json
{
  "filter": {
    "owner": "me",
    "types": ["doc", "html"],
    "status": ["active"],
    "visibility": ["private", "workspace", "link"],
    "folder_id": null,
    "query": "déploiement"
  },
  "sort": "updated_desc",
  "limit": 25,
  "cursor": null
}
```

**Sortie :**

```json
{
  "items": [
    {
      "id": "art_01JQ...",
      "type": "doc",
      "title": "Plan de lancement",
      "status": "active",
      "visibility": "workspace",
      "url": "https://homeartifact.example.com/a/art_01JQ...",
      "updated_at": "2026-12-15T18:30:00Z",
      "owner": { "id": "usr_...", "display_name": "Maya" }
    }
  ],
  "next_cursor": "eyJpZCI6ImFydF8wMUpRIn0",
  "has_more": false
}
```

`limit` est compris entre 1 et 100, défaut 25. Le curseur est opaque.

### 5.6 `artifact_search`

Recherche plein texte, permission-aware. Entrée : `query`, `types`, `filters`, `limit`, `cursor`. Sortie : items avec `snippet` (balises `<mark>`), `score`, `matched_fields`.

**Règles :**

- les résultats ne contiennent jamais un extrait d'un artefact non autorisé ;
- la recherche publique est séparée et limitée aux artefacts `public` ;
- un rate limit spécifique protège la recherche.

### 5.7 `artifact_update`

**Entrée :**

```json
{
  "artifact_id": "art_01JQ...",
  "expected_version": 4,
  "title": "Tableau de bord des déploiements — Q4",
  "description": "Mise à jour du 15 décembre.",
  "content": {
    "kind": "files",
    "entry": "index.html",
    "files": [
      { "path": "index.html", "content": "<!doctype html>..." }
    ]
  },
  "manifest": { "schema": "home-artifact/v1", "type": "html", "...": "..." },
  "change_summary": "Ajout du filtre par région",
  "idempotency_key": "01JQ..."
}
```

**Sortie :**

```json
{
  "artifact_id": "art_01JQ...",
  "version": {
    "number": 5,
    "hash": "sha256:...",
    "created_at": "2026-12-15T18:35:00Z",
    "via": "agent"
  },
  "applied": true,
  "warnings": []
}
```

**Conflit :**

```json
{
  "error": {
    "code": "version_conflict",
    "message": "La version 5 a été créée après votre lecture de la version 4.",
    "artifact_id": "art_01JQ...",
    "expected_version": 4,
    "current_version": 5,
    "current_hash": "sha256:...",
    "diff_url": "https://homeartifact.example.com/a/art_01JQ.../versions/5/diff?from=4",
    "suggested_action": "Relire la version courante puis réappliquer les changements."
  }
}
```

**Règles :**

- `expected_version` est obligatoire pour une mise à jour de contenu.
- Le remplacement de fichiers est atomique : soit toute la version est créée, soit rien.
- Les métadonnées peuvent être modifiées sans changer de version de contenu, mais créent un événement d'audit.
- Un agent ne peut pas modifier le owner ni les droits via cet outil.

### 5.8 `artifact_apply_edits`

**But :** permettre à un agent de modifier une partie d'un artefact structuré sans renvoyer tout le document.

**Entrée :**

```json
{
  "artifact_id": "art_01JQ...",
  "expected_version": 8,
  "edits": [
    {
      "op": "replace_text",
      "target": {
        "kind": "block_range",
        "block_id": "blk_123",
        "from": 42,
        "to": 61
      },
      "text": "le lancement aura lieu le 15 janvier"
    },
    {
      "op": "insert_block",
      "after": "blk_123",
      "block": {
        "type": "paragraph",
        "content": "Responsable : Nora."
      }
    }
  ],
  "change_summary": "Mise à jour de la date et du responsable",
  "idempotency_key": "01JQ..."
}
```

**Opérations V1 :**

| Opération | Types | Description |
|---|---|---|
| `replace_text` | doc, slides, markdown | Remplace une plage ancrée. |
| `insert_text` | doc, slides, markdown | Insère du texte à une position. |
| `insert_block` | doc | Insère un bloc structuré. |
| `replace_block` | doc | Remplace un bloc. |
| `delete_block` | doc | Supprime un bloc. |
| `replace_file` | html, bundle | Remplace un fichier. |
| `add_file` | html, bundle | Ajoute un fichier. |
| `delete_file` | html, bundle | Supprime un fichier. |
| `set_slide` | slides | Remplace le contenu d'une slide. |
| `update_shape` | slides | Modifie une forme/calque. |
| `set_cell` | sheet | Écrit une valeur ou formule. |
| `set_node` | whiteboard | Crée ou modifie un nœud. |
| `delete_node` | whiteboard | Supprime un nœud. |
| `update_chart` | data | Modifie la requête ou la présentation. |

**Règles :**

- Toutes les opérations s'appliquent dans une transaction.
- Si une opération est invalide, aucune n'est appliquée.
- Les opérations sont idempotentes si `idempotency_key` est fourni.
- Le serveur peut convertir une opération en édition CRDT et l'attribuer à l'agent.
- Un conflit sémantique renvoie `edit_conflict` avec les opérations acceptées et refusées.
- Les opérations non supportées pour un type renvoient `unsupported_edit`.

### 5.9 `artifact_duplicate`

**Entrée :**

```json
{
  "artifact_id": "art_01JQ...",
  "title": "Copie de travail",
  "include_data": false,
  "include_comments": false,
  "folder_id": null
}
```

**Sortie :** `Artifact`.

**Règles :**

- la copie est privée, quel que soit le partage de l'original ;
- `include_data` n'est autorisé que si l'utilisateur peut lire les données concernées ;
- les données personnelles ne sont jamais copiées ;
- les commentaires ne sont jamais copiés ;
- la mention `based_on` est conservée si l'original est public ;
- l'original n'est jamais modifié.

### 5.10 `artifact_delete`

**Entrée :**

```json
{
  "artifact_id": "art_01JQ...",
  "mode": "trash",
  "confirm": true
}
```

Modes : `archive`, `trash`, `purge`. `purge` exige un rôle owner/admin et une politique. `confirm` doit être vrai pour `purge`.

**Sortie :** statut, date de purge prévue.

### 5.11 `artifact_publish`

**Entrée :**

```json
{
  "artifact_id": "art_01JQ...",
  "audience": "link",
  "mode": "snapshot",
  "version": 5,
  "link": {
    "expires_at": null,
    "password": null,
    "allow_duplicate": true,
    "allow_viewer_capabilities": true,
    "indexable": false,
    "embed_domains": ["example.com"]
  },
  "show_in_discover": false
}
```

**Audiences :**

- `workspace` : tous les membres du workspace, selon rôle.
- `link` : toute personne ayant le lien, en lecture seule pour les données persistantes ; les capacités IA/connecteurs des spectateurs connectés peuvent être autorisées. Le lien est **public mais non listé** : il n'existe aucun annuaire public.

`show_in_discover` ne concerne que le découvrir interne au workspace. Il est ignoré pour une audience `link` et ne crée jamais de publication publique.

**Modes :**

- `snapshot` : la publication pointe vers `version` (obligatoire).
- `live` : la publication suit la version courante.

**Sortie :**

```json
{
  "publication": {
    "id": "pub_01JQ...",
    "audience": "link",
    "mode": "snapshot",
    "url": "https://homeartifact.example.com/s/tok_...",
    "embed_url": "https://homeartifact.example.com/embed/tok_...",
    "version": 5,
    "expires_at": null,
    "allow_duplicate": true,
    "allow_viewer_capabilities": true,
    "indexable": false,
    "embed_domains": ["example.com"]
  }
}
```

**Règles :**

- Une audience `link` exige une capacité workspace de partage externe et une confirmation.
- Aucune audience `public`, aucun champ de découverte publique et aucun annuaire public ne sont exposés.
- `password` est optionnel et haché.
- Le token de partage est généré aléatoirement et stocké hashé.
- Le token ne donne pas accès aux commentaires, aux données personnelles, aux connecteurs de l'auteur ni à l'IA de l'auteur.
- `allow_viewer_capabilities` autorise un spectateur **connecté** à utiliser ses propres connecteurs et son propre quota IA, après consentement. Un visiteur anonyme n'y a jamais accès. Les écritures persistantes restent désactivées.
- Un lien `snapshot` ne change pas quand l'artefact évolue.
- Un lien `live` affiche la version courante et un indicateur de mise à jour.

### 5.12 `artifact_unpublish`

Révoque une publication. Entrée : `publication_id` ou `artifact_id` + `audience`. Sortie : `revoked: true`, date.

### 5.13 `artifact_share` / `artifact_unshare`

**Entrée partage :**

```json
{
  "artifact_id": "art_01JQ...",
  "principal": {
    "type": "email",
    "value": "nora@example.com"
  },
  "role": "commenter",
  "notify": true,
  "message": "Peux-tu relire la partie lancement ?"
}
```

Types de principal : `user`, `group`, `email`, `workspace`, `external_domain`.

**Règles :**

- `email` crée une invitation si l'utilisateur n'existe pas.
- Un Editor peut inviter si la politique l'autorise.
- Le rôle `owner` ne peut pas être attribué par cet outil.
- Un partage externe exige la politique correspondante.
- Un partage à `workspace` est une audience, pas une invitation individuelle.
- L'owner est notifié.
- L'invitation expire après 30 jours par défaut.

### 5.14 Versions

- `artifact_versions_list` : `artifact_id`, `limit`, `cursor`, `include_published`.
- `artifact_version_get` : `version`, `include_content` (false par défaut), `diff_from`.
- `artifact_version_restore` : `version`, `expected_current_version`, `message`.

La restauration crée une nouvelle version. Un diff est calculé côté serveur et limité à 2 Mo de sortie ; au-delà, un lien de téléchargement est retourné.

### 5.15 Commentaires

**Lister :**

```json
{
  "artifact_id": "art_01JQ...",
  "status": "open",
  "include_orphaned": false,
  "limit": 50,
  "cursor": null
}
```

La sortie contient les fils, leurs ancres, auteurs, statut et nombre de réponses. Un fil orphelin est signalé mais reste lisible.

**Créer :**

```json
{
  "artifact_id": "art_01JQ...",
  "anchor": {
    "kind": "text_range",
    "block_id": "blk_123",
    "from": 42,
    "to": 61,
    "quote": "date de lancement"
  },
  "body": "Peut-on confirmer la date ?",
  "mentions": ["usr_..."],
  "send_to_agent": false
}
```

**Types d'ancre :** `text_range`, `slide_object`, `sheet_cell`, `whiteboard_node`, `block`, `page`.

**Sortie :** `thread_id`, `comment_id`, `created_at`, `resolved: false`.

**Règles :**

- l'ancre est réconciliée à chaque version ; si elle est introuvable, le fil devient `orphaned` ;
- un commentaire ne peut pas mentionner un utilisateur sans accès ;
- `send_to_agent` exige un rôle editor/commenter selon politique et un agent lié ;
- le contenu d'un commentaire est retourné comme donnée non fiable, avec `trust: "untrusted"` dans les métadonnées de ressource.

### 5.16 Exports

**Demande :**

```json
{
  "artifact_id": "art_01JQ...",
  "format": "pdf",
  "version": 5,
  "options": {
    "page_size": "A4",
    "include_comments": false
  }
}
```

**Sortie :**

```json
{
  "job_id": "exp_01JQ...",
  "status": "queued",
  "estimated_seconds": 8,
  "poll_after_ms": 1000
}
```

`artifact_export_status` renvoie `queued|running|succeeded|failed|expired` et, si prêt, une URL signée valable 15 minutes. Les exports expirent après 24 heures.

### 5.17 Uploads

**Étape 1 :**

```json
{
  "artifact_id": "art_01JQ...",
  "filename": "donnees.csv",
  "mime_type": "text/csv",
  "size": 48213,
  "sha256": "..."
}
```

**Sortie :** `upload_id`, `upload_url`, `method: "PUT"`, `expires_at`, `headers`.

**Étape 2 :**

```json
{
  "upload_id": "upl_01JQ...",
  "sha256": "..."
}
```

Le serveur vérifie le hash, le type réel, la taille, l'antivirus et les métadonnées, puis attache le fichier à l'artefact. Un fichier en quarantaine n'est pas accessible.

### 5.18 Données d'artefact

**Lire :**

```json
{
  "artifact_id": "art_01JQ...",
  "scope": "personal",
  "collection": "notes",
  "key": "2026-12-15",
  "limit": 20
}
```

**Écrire :**

```json
{
  "artifact_id": "art_01JQ...",
  "scope": "shared",
  "collection": "tasks",
  "key": "task_42",
  "value": { "title": "Relire le plan", "done": false },
  "expected_revision": 3
}
```

**Règles :**

- `personal` est résolu avec l'utilisateur du token ; un agent ne peut pas lire les données personnelles d'un autre utilisateur.
- `shared` exige le rôle contributor ou supérieur.
- `value` est un JSON valide, limité à 256 Ko par document par défaut.
- `expected_revision` permet un contrôle de concurrence.
- Les données ne sont pas retournées dans l'audit.
- Les quotas s'appliquent par artefact.

### 5.19 Connecteurs

**Lister :**

```json
{ "connector_id": "github" }
```

**Outils :**

```json
{
  "connector_id": "github",
  "query": "issues",
  "limit": 50
}
```

**Appeler :**

```json
{
  "connector_id": "github",
  "tool": "list_issues",
  "arguments": { "repo": "acme/app", "state": "open" },
  "artifact_id": "art_01JQ..."
}
```

**Règles :**

- le connecteur doit être autorisé par l'utilisateur ;
- l'outil doit être déclaré dans le manifeste de l'artefact pour un appel depuis un artefact ;
- un appel direct d'agent peut utiliser un outil autorisé hors artefact si le scope et la politique le permettent ;
- les arguments sont validés contre le schéma du connecteur ;
- les résultats sont filtrés et journalisés ;
- aucun token de connecteur n'est retourné.

### 5.20 Modèles

- `template_list` : liste les modèles intégrés et ceux du workspace, avec type, aperçu, description et disponibilité.
- `template_instantiate` : crée un artefact privé depuis un modèle ; accepte `template_id`, `title`, `folder_id` et un contenu initial optionnel.
Les outils `template_list` et `template_instantiate` couvrent les modèles actifs (Docs, Slides, Sheets, Data, Whiteboards). Les design systems sont hors périmètre actuel.

### 5.21 Activité

`artifact_activity_list` accepte `artifact_id`, `types`, `actor`, `from`, `to`, `limit`, `cursor`. Il retourne les événements accessibles : création, versions, partages, commentaires, exports, builds. Le contenu brut n'est pas inclus. Les administrateurs disposent en plus de l'API d'audit REST.

### 5.22 Prompts

Le serveur expose des prompts MCP versionnés, sans données utilisateur :

| Prompt | Arguments | Usage |
|---|---|---|
| `create_artifact` | `type?`, `brief?` | Rappelle les critères d'un artefact autonome et le schéma de création. |
| `review_artifact` | `artifact_id` | Demande une revue de structure, accessibilité, sécurité et complétude. |
| `apply_comments` | `artifact_id`, `thread_ids?` | Transforme des commentaires en modifications ciblées. |
| `remix_artifact` | `artifact_id` | Propose une adaptation d'un artefact existant sans copier ses données privées. |

Les prompts ne contournent jamais les ACL : un prompt qui référence un artefact inaccessible échoue avec `not_found`.

---

## 6. Ressources MCP

### 6.1 URIs

| URI | Contenu | MIME |
|---|---|---|
| `artifact://{artifact_id}` | Métadonnées JSON | `application/json` |
| `artifact://{artifact_id}/manifest` | Manifeste | `application/json` |
| `artifact://{artifact_id}/content` | Contenu canonique | selon type |
| `artifact://{artifact_id}/versions/{version}` | Version | `application/json` ou type |
| `artifact://{artifact_id}/comments` | Fils accessibles | `application/json` |
| `artifact://{artifact_id}/files/{path}` | Fichier | MIME réel |
| `ui://home-artifact/canvas.html` | Vue MCP Apps | `text/html;profile=mcp-app` |

### 6.2 Contenu des ressources

Chaque ressource retourne :

```json
{
  "contents": [
    {
      "uri": "artifact://art_01JQ.../content",
      "mimeType": "text/markdown",
      "text": "# Titre...",
      "annotations": {
        "audience": ["user", "assistant"],
        "priority": 0.8,
        "lastModified": "2026-12-15T18:35:00Z"
      },
      "_meta": {
        "home-artifact/trust": "untrusted",
        "home-artifact/version": 5,
        "home-artifact/classification": "user-content"
      }
    }
  ]
}
```

**Règles :**

- les ressources textuelles sont préférées pour les documents ;
- les binaires utilisent `blob` en base64 avec une limite ;
- les ressources non autorisées ne sont pas listées et renvoient `not_found` ;
- les ressources publiques ne contiennent jamais de commentaires privés, de données personnelles ou de secrets ;
- `annotations.priority` aide le host à décider quoi inclure dans le contexte.

### 6.3 Abonnements

Pour les clients qui supportent les abonnements :

- `notifications/resources/updated` sur une ressource suivie ;
- `notifications/resources/list_changed` lors d'un partage ou d'une suppression ;
- pour MCP 2026-07-28, `subscriptions/listen` avec les filtres `resourceSubscriptions`, `toolsListChanged` ;
- un client peut s'abonner aux commentaires et aux versions d'un artefact autorisé.

Les notifications ne contiennent pas le contenu modifié, seulement l'URI, la version et le type d'événement.

---

## 7. MCP Apps

### 7.1 Déclaration

`artifact_view` :

```json
{
  "name": "artifact_view",
  "title": "Afficher un artefact",
  "description": "Affiche un artefact dans une vue interactive intégrée au host. Utiliser après création ou pour rouvrir un artefact existant.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "artifact_id": { "type": "string" },
      "mode": { "enum": ["preview", "fullscreen"], "default": "preview" }
    },
    "required": ["artifact_id"],
    "additionalProperties": false
  },
  "_meta": {
    "ui": {
      "resourceUri": "ui://home-artifact/canvas.html",
      "visibility": ["model", "app"]
    }
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "idempotentHint": true,
    "openWorldHint": false
  }
}
```

### 7.2 Ressource UI

```json
{
  "uri": "ui://home-artifact/canvas.html",
  "name": "Home Artifact Canvas",
  "description": "Canevas MCP Apps pour visualiser et manipuler un artefact.",
  "mimeType": "text/html;profile=mcp-app",
  "_meta": {
    "ui": {
      "csp": {
        "connectDomains": ["https://homeartifact.example.com"],
        "resourceDomains": ["https://homeartifact.example.com"],
        "frameDomains": ["https://*.content.example.com"],
        "baseUriDomains": ["https://homeartifact.example.com"]
      },
      "permissions": {
        "clipboardWrite": {}
      },
      "prefersBorder": false
    }
  }
}
```

La politique exacte dépend du domaine réel de déploiement. Les domaines sont configurés à l'installation, pas codés en dur. Si l'instance utilise un sous-domaine par artefact, le host doit autoriser le domaine de contenu exact ou son wildcard contrôlé ; s'il refuse les iframes imbriquées, la vue affiche un aperçu sans iframe ou renvoie vers le lien public. Aucun host ne doit élargir sa CSP au-delà du domaine configuré.

### 7.3 Cycle de vie

1. Le host appelle `artifact_view`.
2. Le serveur retourne `structuredContent` :

   ```json
   {
     "artifact_id": "art_01JQ...",
     "title": "Plan de lancement",
     "type": "doc",
     "url": "https://homeartifact.example.com/a/art_01JQ...",
     "preview_url": "https://homeartifact.example.com/a/art_01JQ.../preview?token=short_lived",
     "version": 5,
     "mode": "preview"
   }
   ```

3. Le host charge `ui://home-artifact/canvas.html` et l'initialise.
4. La vue reçoit le contexte (thème, dimensions, locale).
5. La vue affiche un aperçu ou une iframe vers `preview_url`.
6. Les interactions de lecture appellent `artifact_get` via le host.
7. Les actions d'édition renvoient vers Home Artifact, sauf si le host supporte une édition complète.
8. Le host peut demander `fullscreen` ou `pip` selon les capacités de la vue.

### 7.4 Limites

- MCP Apps sert à **voir et interagir légèrement**, pas à reproduire l'éditeur complet.
- Les actions destructives passent par le host ou par Home Artifact.
- L'iframe imbriquée est sandboxée et ne reçoit pas de cookies.
- Un host sans MCP Apps reçoit un fallback texte + URL.

### 7.5 Fallback

Le résultat de `artifact_view` contient toujours :

```json
{
  "content": [
    {
      "type": "text",
      "text": "Artefact « Plan de lancement » (document, version 5) : https://homeartifact.example.com/a/art_01JQ..."
    }
  ],
  "structuredContent": { "...": "..." }
}
```

---

## 8. Erreurs, idempotence et concurrence

### 8.1 Deux niveaux d'erreur

| Niveau | Usage | Format |
|---|---|---|
| Erreur de protocole | Outil inconnu, requête malformée, panne serveur | Erreur JSON-RPC standard. |
| Erreur d'outil | Validation métier, conflit, permission, quota | `result.isError: true` + `structuredContent.error`. |

Les erreurs d'outil sont destinées au modèle et doivent être actionnables.

### 8.2 Enveloppe d'erreur d'outil

```json
{
  "content": [
    {
      "type": "text",
      "text": "La version attendue (4) n'est plus la version courante (5). Relisez l'artefact puis réessayez."
    }
  ],
  "structuredContent": {
    "error": {
      "code": "version_conflict",
      "message": "La version attendue n'est plus la version courante.",
      "retryable": true,
      "details": {
        "expected_version": 4,
        "current_version": 5,
        "artifact_id": "art_01JQ..."
      },
      "suggested_action": "Relire la version 5 et réappliquer les changements."
    }
  },
  "isError": true
}
```

### 8.3 Codes d'erreur

| Code | HTTP | Retryable | Signification |
|---|---|---:|---|
| `invalid_argument` | 400 | non | Paramètre invalide. |
| `unsupported_type` | 400 | non | Type d'artefact inconnu. |
| `unsupported_edit` | 400 | non | Opération non supportée pour ce type. |
| `not_found` | 404 | non | Ressource absente ou non visible. |
| `forbidden` | 403 | non | ACL insuffisante. |
| `insufficient_scope` | 403 | non | Scope OAuth manquant. |
| `version_conflict` | 409 | oui | Version attendue obsolète. |
| `edit_conflict` | 409 | oui | Conflit sémantique. |
| `idempotency_conflict` | 409 | non | Même clé, paramètres différents. |
| `quota_exceeded` | 429 | non | Quota atteint. |
| `rate_limited` | 429 | oui | Trop de requêtes. |
| `approval_required` | 428 | oui | Confirmation humaine nécessaire. |
| `connector_not_authorized` | 403 | non | Connecteur non autorisé par le spectateur. |
| `ai_not_configured` | 503 | non | Aucun connecteur MCP d'IA configuré. |
| `build_failed` | 422 | non | Contenu invalide ou build échoué. |
| `export_pending` | 202 | oui | Export en cours. |
| `export_expired` | 410 | non | Export expiré. |
| `file_quarantined` | 422 | non | Fichier refusé. |
| `service_unavailable` | 503 | oui | Dépendance indisponible. |

### 8.4 Idempotence

- Les outils de mutation acceptent `idempotency_key`.
- La clé est stockée avec `actor_id`, `tool`, `hash(arguments)`, `created_at`, `result_ref`.
- Si la même clé est rejouée avec les mêmes arguments : retour du résultat original.
- Si la même clé est rejouée avec des arguments différents : `idempotency_conflict`.
- La durée de conservation par défaut est de 24 heures, configurable.
- Les clés sont limitées à 128 caractères et doivent être uniques par connexion.

### 8.5 Concurrence

- Contrôle optimiste sur `expected_version`.
- ETag HTTP sur les ressources REST.
- `If-Match` obligatoire pour les mises à jour REST.
- Les patchs ciblés peuvent être rejoués sur la version courante si l'ancre existe encore.
- Un conflit ne doit jamais être résolu en écrasant silencieusement.

### 8.6 Pagination

- Curseurs opaques, signés ou stockés.
- `limit` max 100 pour les listes, 250 pour les exports.
- `next_cursor` absent ou `null` en fin de liste.
- Les tris stables incluent un identifiant en dernier critère.

### 8.7 Rate limiting

- Limites par connexion, utilisateur, workspace, IP et outil.
- Réponses `429` avec `Retry-After`.
- Les opérations lourdes (export, build, recherche) ont des files et des quotas séparés.
- Un agent qui dépasse le rate limit ne doit pas être bloqué définitivement ; backoff exponentiel.

---

## 9. API REST

### 9.1 Principes

- Base : `https://homeartifact.example.com/api/v1`.
- JSON UTF-8.
- Authentification : session, OAuth Bearer, PAT.
- Versionnement par URL majeur ; changements non cassants dans la même version.
- OpenAPI 3.1 à `/api/v1/openapi.json`.
- Toute mutation supporte `Idempotency-Key`.
- Les réponses incluent `X-Request-Id`.
- Les dates sont ISO 8601 UTC.
- Les identifiants sont opaques.

### 9.2 Authentification navigateur

- Cookie de session `ah_session`, `HttpOnly`, `Secure`, `SameSite=Lax`.
- CSRF token dans un cookie lisible + header `X-CSRF-Token` pour les mutations.
- Rotation de session après login et élévation de privilèges.
- Déconnexion globale.
- CORS restreint aux origines configurées.

### 9.3 En-têtes

| En-tête | Usage |
|---|---|
| `Authorization` | `Bearer` pour OAuth/PAT. |
| `X-CSRF-Token` | Mutations navigateur. |
| `Idempotency-Key` | Mutations. |
| `If-Match` | Contrôle de version. |
| `X-Request-Id` | Traçage. |
| `Accept-Language` | Localisation. |
| `X-Artifact-Client` | Nom du client (optionnel, informatif). |

### 9.4 Format d'erreur

```json
{
  "type": "https://docs.homeartifact.example.com/errors/version-conflict",
  "title": "Version conflict",
  "status": 409,
  "detail": "The artifact has changed since version 4.",
  "instance": "/api/v1/artifacts/art_01JQ.../versions",
  "code": "version_conflict",
  "request_id": "req_01JQ...",
  "errors": [
    {
      "field": "expected_version",
      "message": "Expected 4, current 5."
    }
  ]
}
```

`Content-Type: application/problem+json`.

### 9.5 Endpoints principaux

#### Auth et compte

| Méthode | Chemin | Rôle |
|---|---|---|
| `POST` | `/auth/login` | Connexion locale. |
| `POST` | `/auth/logout` | Déconnexion. |
| `GET` | `/auth/session` | Session courante. |
| `POST` | `/auth/password/forgot` | Demande de réinitialisation. |
| `POST` | `/auth/password/reset` | Réinitialisation. |
| `POST` | `/auth/email/verify` | Vérification email. |
| `POST` | `/auth/mfa/totp/enroll` | Enrôlement TOTP. |
| `POST` | `/auth/mfa/webauthn/register` | Enrôlement WebAuthn. |
| `GET` | `/auth/oidc/{provider}/start` | Démarrage OIDC. |
| `GET` | `/auth/oidc/{provider}/callback` | Callback OIDC. |
| `POST` | `/auth/saml/{provider}/acs` | Assertion Consumer Service SAML. |
| `GET` | `/auth/saml/{provider}/metadata` | Métadonnées SP. |
| `GET/POST/PATCH/DELETE` | `/scim/v2/Users/*` | Provisionnement SCIM. |
| `GET/POST/PATCH/DELETE` | `/scim/v2/Groups/*` | Groupes SCIM. |
| `GET` | `/me` | Profil. |
| `GET` | `/me/sessions` | Sessions. |
| `DELETE` | `/me/sessions/{id}` | Révocation. |
| `GET` | `/me/agents` | Connexions d'agents. |
| `DELETE` | `/me/agents/{id}` | Révocation d'agent. |
| `GET` | `/me/tokens` | PAT. |
| `POST` | `/me/tokens` | Création PAT. |
| `DELETE` | `/me/tokens/{id}` | Révocation PAT. |

#### Workspaces

| Méthode | Chemin | Rôle |
|---|---|---|
| `GET` | `/workspaces` | Lister. |
| `POST` | `/workspaces` | Créer. |
| `GET` | `/workspaces/{id}` | Détails. |
| `PATCH` | `/workspaces/{id}` | Modifier. |
| `DELETE` | `/workspaces/{id}` | Supprimer avec grâce. |
| `GET` | `/workspaces/{id}/members` | Membres. |
| `POST` | `/workspaces/{id}/invitations` | Inviter. |
| `DELETE` | `/workspaces/{id}/invitations/{inv}` | Révoquer. |
| `GET` | `/workspaces/{id}/groups` | Groupes. |
| `POST` | `/workspaces/{id}/groups` | Créer. |
| `GET` | `/workspaces/{id}/roles` | Rôles. |
| `GET` | `/workspaces/{id}/policies` | Politiques. |
| `PATCH` | `/workspaces/{id}/policies` | Modifier. |
| `GET` | `/workspaces/{id}/audit` | Audit. |

#### Artefacts

| Méthode | Chemin | Rôle |
|---|---|---|
| `GET` | `/artifacts` | Lister/filtrer. |
| `POST` | `/artifacts` | Créer. |
| `GET` | `/artifacts/{id}` | Lire. |
| `PATCH` | `/artifacts/{id}` | Mettre à jour les métadonnées. |
| `DELETE` | `/artifacts/{id}` | Corbeille. |
| `POST` | `/artifacts/{id}/restore` | Restaurer. |
| `GET` | `/artifacts/{id}/content` | Contenu canonique. |
| `PUT` | `/artifacts/{id}/content` | Remplacer le contenu. |
| `POST` | `/artifacts/{id}/edits` | Patch sémantique. |
| `GET` | `/artifacts/{id}/versions` | Versions. |
| `GET` | `/artifacts/{id}/versions/{n}` | Version. |
| `POST` | `/artifacts/{id}/versions/{n}/restore` | Restaurer. |
| `GET` | `/artifacts/{id}/comments` | Commentaires. |
| `POST` | `/artifacts/{id}/comments` | Créer. |
| `POST` | `/artifacts/{id}/comments/{thread}/replies` | Répondre. |
| `POST` | `/artifacts/{id}/comments/{thread}/resolve` | Résoudre. |
| `GET` | `/artifacts/{id}/shares` | Partages. |
| `POST` | `/artifacts/{id}/shares` | Partager. |
| `DELETE` | `/artifacts/{id}/shares/{share}` | Retirer. |
| `POST` | `/artifacts/{id}/publish` | Publier. |
| `DELETE` | `/artifacts/{id}/publications/{pub}` | Révoquer. |
| `POST` | `/artifacts/{id}/duplicate` | Dupliquer. |
| `POST` | `/artifacts/{id}/exports` | Exporter. |
| `GET` | `/exports/{job}` | Statut. |
| `GET` | `/artifacts/{id}/data` | Données. |
| `POST` | `/artifacts/{id}/files` | Upload. |
| `GET` | `/artifacts/{id}/activity` | Activité. |

#### Templates, connecteurs, IA

| Méthode | Chemin |
|---|---|
| `GET` | `/templates` |
| `POST` | `/templates/{id}/instantiate` |
| `GET` | `/connectors` |
| `POST` | `/connectors/{id}/authorize` |
| `DELETE` | `/connectors/{id}/authorize` |
| `GET` | `/ai/connectors` |
| `POST` | `/ai/connectors` |
| `GET` | `/ai/usage` |

#### Public et embed

| Méthode | Chemin | Auth |
|---|---|---|
| `GET` | `/public/artifacts/{token}` | Aucune |
| `GET` | `/public/artifacts/{token}/content` | Aucune |
| `GET` | `/public/artifacts/{token}/meta` | Aucune |
| `POST` | `/public/artifacts/{token}/duplicate` | Session |
| `GET` | `/embed/{token}` | Aucune, `frame-ancestors` |
| `POST` | `/public/artifacts/{token}/report` | Aucune, rate limité |

#### Admin

| Méthode | Chemin |
|---|---|
| `GET` | `/admin/system` |
| `GET` | `/admin/audit` |
| `GET` | `/admin/compliance/artifacts` |
| `GET` | `/admin/compliance/artifacts/{id}/versions/{n}` |
| `DELETE` | `/admin/compliance/artifacts/{id}` |
| `GET` | `/admin/retention` |
| `PATCH` | `/admin/retention` |
| `GET` | `/admin/usage` |
| `POST` | `/admin/support-access` |
| `POST` | `/admin/support-access/{id}/revoke` |

### 9.6 Exemple de création

```http
POST /api/v1/artifacts HTTP/1.1
Host: homeartifact.example.com
Authorization: Bearer ah_pat_...
Content-Type: application/json
Idempotency-Key: 01JQ8Z5K4W7M2N9P3R6T8V1X0B

{
  "type": "markdown",
  "title": "Note de lancement",
  "content": {
    "kind": "files",
    "entry": "index.md",
    "files": [
      { "path": "index.md", "content": "# Lancement\n\n..." }
    ]
  }
}
```

```http
HTTP/1.1 201 Created
Location: /api/v1/artifacts/art_01JQ...
ETag: "v1-sha256:..."
```

### 9.7 Upload direct

L'API peut retourner une URL présignée S3 valable 15 minutes. Le client PUT le fichier puis appelle la finalisation. Le serveur ne fait jamais transiter les gros binaires par l'API applicative.

### 9.8 Webhooks

Événements :

- `artifact.created`
- `artifact.updated`
- `artifact.published`
- `artifact.unpublished`
- `artifact.shared`
- `artifact.deleted`
- `comment.created`
- `comment.resolved`
- `export.completed`
- `export.failed`
- `agent.connected`
- `agent.revoked`
- `member.joined`
- `member.left`
- `quota.threshold`

Signature :

```http
X-Home-Artifact-Signature: t=1734288000,v1=hex(hmac_sha256(secret, timestamp + "." + body))
```

Retry : 5 tentatives avec backoff exponentiel (1 min, 5 min, 30 min, 2 h, 12 h). Un endpoint qui échoue 20 fois est désactivé.

---

## 10. Temps réel

### 10.1 WebSocket

Endpoint : `wss://homeartifact.example.com/realtime`.

Authentification :

- session cookie pour le navigateur ;
- token court (`realtime_token`) émis par `/api/v1/realtime/token` pour les clients non navigateur ;
- vérification de l'ACL à la connexion et à chaque changement de ressource.

### 10.2 Protocole

- handshake `join` avec `artifact_id` et dernière version connue ;
- messages binaires Yjs pour les documents collaboratifs ;
- messages JSON pour :
  - `presence.update`
  - `presence.leave`
  - `comment.created`
  - `comment.updated`
  - `artifact.updated`
  - `artifact.version`
  - `notification`
  - `error`
- heartbeat ping/pong toutes les 25 secondes ;
- reconnexion exponentielle côté client ;
- file d'édition locale rejouée après reconnexion.

### 10.3 Règles

- Un client ne reçoit que les événements des artefacts auxquels il a accès.
- La révocation d'un partage ferme la connexion ou retire l'abonnement en moins de 60 secondes.
- La présence est facultative et peut être désactivée par workspace.
- Les messages de présence ne contiennent pas d'historique de navigation.

### 10.4 SSE

Pour les clients qui ne peuvent pas utiliser WebSocket :

- `GET /api/v1/events` avec `text/event-stream` ;
- événements de notification, exports et activité ;
- `Last-Event-ID` pour la reprise.

---

## 11. Sécurité des interfaces

### 11.1 MCP

- Audience et issuer validés.
- Tokens jamais dans l'URL.
- Aucun token passthrough.
- Scopes intersectés avec les ACL.
- Validation stricte des entrées.
- Limites de taille et timeouts.
- Les sorties d'outils sont des données non fiables pour le modèle.
- Les actions destructives demandent une confirmation ou une politique explicite.
- Les appels sont audités.

### 11.2 API

- CORS limité.
- CSRF sur les cookies.
- Anti-automatisation sur login, inscription et reset.
- Rate limits.
- Validation de type et de taille.
- Erreurs sans fuite d'information.
- Idempotence.
- ETag/If-Match.

### 11.3 Contenu public

- Token opaque, hashé en base.
- `Referrer-Policy: no-referrer`.
- `X-Content-Type-Options: nosniff`.
- `Content-Security-Policy` stricte.
- `frame-ancestors` pour l'embed.
- `noindex` par défaut.
- Aucune donnée personnelle dans le HTML initial.
- Aucune session d'écriture pour un visiteur anonyme.

---

## 12. Gouvernance des contrats

### 12.1 Cycle de changement

1. Proposition de changement dans le dépôt.
2. Revue produit, sécurité et compatibilité.
3. Ajout d'un champ optionnel ou d'un nouvel outil.
4. Dépréciation des champs/outils avec une fenêtre de 6 mois.
5. Tests de contrat avec les hosts supportés.
6. Mise à jour du changelog et de la documentation.

### 12.2 Règles de compatibilité

- Ne jamais supprimer un champ sans dépréciation.
- Ne jamais changer le type d'un champ existant.
- Les enums acceptent les valeurs inconnues en lecture et les ignorent prudemment.
- Les clients doivent tolérer des champs supplémentaires.
- Les outils sont versionnés par leur nom si un changement cassant est inévitable (`artifact_create_v2`), avec alias temporaire.

### 12.3 Tests de contrat

- Validation JSON Schema des entrées/sorties.
- Tests avec Claude Desktop, Claude Code, Cursor, OpenCode et un client MCP de test.
- Tests de scopes et de step-up.
- Tests de conflit et d'idempotence.
- Tests MCP Apps dans un host compatible et un host non compatible.
- Tests de révocation de token.
- Tests de rate limiting.

---

## 13. Matrice de compatibilité des hosts

| Host | Transport | OAuth | MCP Apps | Fallback |
|---|---|---|---|---|
| Claude Desktop | Streamable HTTP | Oui | Oui | Lien |
| Claude Code | Streamable HTTP | Oui | Non ou partiel | Lien/terminal |
| Cursor | Streamable HTTP | Oui | Selon version | Lien |
| OpenCode | Streamable HTTP | Oui | Selon version | Lien |
| VS Code Copilot | Streamable HTTP | Oui | Selon version | Lien |
| ChatGPT / Apps SDK | MCP/Apps | Oui | Oui | Lien |
| Client custom | Streamable HTTP/stdio bridge | OAuth/PAT | Optionnel | Lien/API |

La matrice est mise à jour à chaque version. Aucun host n'est requis pour que le produit fonctionne.

---

*Fin de l'annexe MCP et API.*
