# Home Artifact — Architecture, sécurité et auto-hébergement

**Annexe normative de [`SPEC_PRODUIT.md`](../SPEC_PRODUIT.md)**

| Champ | Valeur |
|---|---|
| Version | 1.1 |
| Date | 15 décembre 2026 |
| Statut | Normatif pour l'architecture, la sécurité et l'exploitation |
| Portée | Composants, données, runtime, menace, déploiement, sauvegarde, conformité |

---

## 1. Objectifs et contraintes

### 1.1 Objectifs d'architecture

1. **Self-hosted d'abord.** Une instance complète doit fonctionner sans service propriétaire.
2. **Multi-tenant sûr.** Chaque workspace est isolé logiquement et testé contre les fuites.
3. **Agents illimités.** Le nombre et le type d'agents ne doivent pas changer l'architecture.
4. **Contenu non fiable.** Le code d'un artefact est traité comme hostile.
5. **Collaboration temps réel.** Les éditeurs doivent fusionner sans perte.
6. **Exploitation simple.** Un déploiement Compose suffit pour une petite équipe ; Kubernetes pour la production.
7. **Évolutivité horizontale.** Les services sans état se répliquent ; la collaboration se partitionne par artefact.
8. **Observabilité et réversibilité.** Chaque opération est traçable, chaque déploiement est rollbackable.
9. **Portabilité.** PostgreSQL, Redis, S3 et OIDC sont les seules dépendances structurantes.
10. **Souveraineté.** Aucun appel sortant obligatoire, aucune télémétrie par défaut.

### 1.2 Contraintes

- Les artefacts HTML sont des pages statiques sans backend.
- Les navigateurs imposent leurs limites de mémoire, de rendu et de CSP.
- Les éditeurs collaboratifs doivent fonctionner avec des coupures réseau.
- Les exports Office et PDF ont des tolérances de fidélité.
- Le self-hoster peut ne pas avoir de SSO, de S3 ou de connecteur IA.
- La sécurité d'un artefact public ne peut pas dépendre de la bonne volonté de son auteur.

---

## 2. Contexte système

```mermaid
flowchart LR
    subgraph Users
        U[Utilisateurs]
        G[Agents MCP]
        S[Services / CLI]
    end
    subgraph HomeArtifact
        W[Web / Viewer / Embed]
        M[MCP Gateway]
        A[API REST]
        R[Realtime]
        B[Capability Broker]
        AI[AI Gateway]
        C[Connector Broker]
        OBJ[(Object Storage)]
        DB[(PostgreSQL)]
        RD[(Redis)]
    end
    subgraph External
        IDP[OIDC / SAML]
        MAIL[SMTP]
        MODELS[Model Providers]
        CONN[Connecteurs MCP]
    end
    U --> W
    G --> M
    S --> A
    W --> A
    W --> R
    W --> B
    M --> A
    R --> A
    B --> A
    A --> DB
    A --> OBJ
    A --> RD
    A --> AI
    A --> C
    AI --> MODELS
    C --> CONN
    A --> IDP
    A --> MAIL
```

Home Artifact est un **monolithe modulaire** au départ, déployable en un ou plusieurs processus. Les frontières de services sont logiques ; elles peuvent devenir des services séparés à l'échelle.

---

## 3. Architecture logique

### 3.1 Composants

| Composant | Responsabilité | État |
|---|---|---|
| **Web app** | Interface Home Artifact, SSR, viewer public, embed. | Sans état |
| **API** | Domaines métier, ACL, validation, orchestration. | Sans état |
| **MCP Gateway** | Négociation MCP, auth, outils, ressources, MCP Apps. | Sans état |
| **Realtime Gateway** | WebSocket, Yjs, présence, événements. | Stateful par connexion, état persisté |
| **Capability Broker** | Validation et médiation des appels d'artefacts. | Sans état |
| **AI Gateway** | Broker de capacité IA via connecteur MCP : quotas, consentement, streaming. Aucune console. | Sans état |
| **Connector Broker** | Exécution des connecteurs, egress, scopes. | Sans état |
| **Build Worker** | Validation, bundling, screenshots, preview. | File |
| **Export Worker** | PDF, DOCX, PPTX, XLSX, CSV, PNG. | File, isolé |
| **Notification Worker** | Emails, in-app, digest, webhooks. | File |
| **Search Indexer** | Extraction texte, index, permissions. | File |
| **Scheduler** | Rétention, purge, rappels, nettoyage. | Leader election |
| **Content Edge** | Service statique des bundles d'artefacts. | CDN / cache |
| **Admin console** | Gouvernance, politiques, audit, conformité. | Sans état |

### 3.2 Pourquoi un monolithe modulaire

Pour un produit self-hosted, multiplier les microservices augmente :

- le nombre de bases et de files à exploiter ;
- les pannes partielles ;
- la charge de documentation ;
- le coût de surveillance.

Le monolithe modulaire offre :

- un seul artefact de déploiement ;
- des transactions locales ;
- des frontières internes testables ;
- la possibilité d'extraire plus tard les workers et la collaboration.

Les modules suivants sont **strictement séparés** dans le code : identité, tenants, artefacts, versions, partage, collaboration, runtime, connecteurs, IA, audit, admin.

### 3.3 Flux de dépendances

```mermaid
flowchart TB
    HTTP[HTTP / MCP] --> AUTH
    AUTH --> TENANT
    TENANT --> ARTIFACT
    ARTIFACT --> VERSION
    ARTIFACT --> SHARE
    ARTIFACT --> COMMENT
    ARTIFACT --> RUNTIME
    RUNTIME --> CONNECTOR
    RUNTIME --> AI
    ARTIFACT --> EXPORT
    ARTIFACT --> SEARCH
    TENANT --> AUDIT
    SHARE --> AUDIT
    COMMENT --> NOTIFY
```

Aucun module de domaine ne dépend directement du transport HTTP. Les handlers traduisent les requêtes en commandes applicatives ; les services appliquent les règles.

---

## 4. Flux clés

### 4.1 Création et publication par un agent

```mermaid
sequenceDiagram
    participant Agent
    participant MCP as MCP Gateway
    participant Auth as Auth/ACL
    participant Art as Artifact Service
    participant Store as Object Storage
    participant DB as PostgreSQL
    participant Build as Build Worker
    Agent->>MCP: artifact_create
    MCP->>Auth: Vérifie token, scope, workspace
    Auth-->>MCP: Autorisé
    MCP->>Art: Crée l'artefact + version
    Art->>DB: Métadonnées, version, audit
    Art->>Store: Écrit le bundle source
    Art->>Build: Enfile le build
    Art-->>MCP: artefact + URL + version
    MCP-->>Agent: Résultat structuré
    Build->>Store: Écrit le bundle rendu
    Build->>DB: Statut du build
```

**Points de vigilance :**

- l'écriture de la version et l'écriture de l'audit sont dans la même transaction ;
- le build est asynchrone ; un artefact peut être créé avant d'être rendu ;
- un build échoué ne supprime pas la version source ;
- l'URL privée est disponible immédiatement ;
- l'agent ne reçoit jamais le contenu d'un autre utilisateur.

### 4.2 Ouverture d'un lien public

```mermaid
sequenceDiagram
    participant V as Visiteur
    participant Edge as Web/Edge
    participant Share as Share Service
    participant Art as Artifact Service
    participant Content as Content Origin
    V->>Edge: GET /s/{token}
    Edge->>Share: Résout le token
    Share->>Art: Charge métadonnées + version publiée
    Art-->>Edge: Titre, type, version, politique
    Edge-->>V: Wrapper HTML + iframe
    V->>Content: GET bundle (origine séparée)
    Content-->>V: HTML/CSS/JS avec CSP
    V->>Edge: Interactions via postMessage médié
```

**Sécurité :**

- le token est hashé en base ;
- aucune session n'est créée pour un visiteur anonyme ;
- le contenu ne reçoit aucun cookie ;
- les capacités d'écriture sont désactivées ;
- un visiteur connecté peut utiliser ses propres connecteurs/IA si la publication l'autorise, mais n'obtient jamais les credentials de l'auteur ;
- un visiteur connecté peut obtenir davantage de droits seulement via une invitation ou une appartenance explicite.

### 4.3 Collaboration

```mermaid
sequenceDiagram
    participant U1 as Utilisateur A
    participant U2 as Utilisateur B
    participant RT as Realtime Gateway
    participant Collab as Collab Service
    participant DB as PostgreSQL
    participant Store as Object Storage
    U1->>RT: join(artifact, last_version)
    U2->>RT: join(artifact, last_version)
    RT->>Collab: Charge le document Yjs
    Collab->>Store: Lit le snapshot
    Collab->>DB: Lit les updates récentes
    RT-->>U1: État initial + présence
    RT-->>U2: État initial + présence
    U1->>RT: update Yjs
    RT->>Collab: Applique et persiste
    Collab-->>RT: Broadcast
    RT-->>U2: update
    Collab->>DB: Journalise l'update
    Collab->>Store: Snapshot périodique
```

**Règles :**

- une session de collaboration est autorisée à la connexion et lors de chaque changement de droits ;
- les updates sont persistées avant l'acquittement ;
- un snapshot est créé toutes les 5 minutes d'activité ou 100 opérations ;
- le nombre d'updates est compacté ;
- l'historique utilisateur est séparé du journal technique.

### 4.4 Connecteur

```mermaid
sequenceDiagram
    participant Art as Iframe artefact
    participant Host as Home Artifact Host
    participant Broker as Connector Broker
    participant Grant as Grant Store
    participant Ext as Serveur MCP externe
    Art->>Host: capability connectors.call
    Host->>Host: Vérifie manifeste + consentement
    Host->>Broker: Appel outil + identité spectateur
    Broker->>Grant: Vérifie le grant et le scope
    Grant-->>Broker: Autorisé
    Broker->>Ext: Appel MCP
    Ext-->>Broker: Résultat
    Broker->>Broker: Filtre, limite, journalise
    Broker-->>Host: Résultat
    Host-->>Art: Données autorisées
```

**Règles :**

- le broker ne transmet jamais le token du connecteur à l'artefact ;
- il résout les credentials par utilisateur et par connecteur ;
- il bloque les IP privées, les redirections vers des schémas non HTTP et les réponses trop volumineuses ;
- il applique des timeouts et des quotas ;
- il journalise l'outil, l'artefact, l'utilisateur, la durée et le résultat, pas les données sensibles.

### 4.5 IA dans un artefact

```mermaid
sequenceDiagram
    participant Art as Iframe
    participant Host as Home Artifact Host
    participant AI as AI Gateway
    participant Conn as Connecteur MCP IA
    Art->>Host: capability ai.generate
    Host->>Host: Vérifie consentement + quota
    Host->>AI: Requête avec identité spectateur
    AI->>AI: Résout le connecteur MCP autorisé
    AI->>Conn: Appel outil MCP
    Conn-->>AI: Réponse
    AI->>AI: Décompte, filtre, journalise
    AI-->>Host: Réponse
    Host-->>Art: Réponse
```

**Règles :**

- l'artefact ne choisit pas un connecteur ou un modèle interdit par la politique ;
- le prompt et la réponse ne sont pas journalisés en clair par défaut ;
- les quotas sont vérifiés avant l'appel ;
- un refus du connecteur est traduit en erreur utilisateur ;
- les données envoyées au connecteur sont documentées.

### 4.6 Export

1. Demande validée et autorisée.
2. Job créé avec priorité et quota.
3. Worker isolé récupère la version.
4. Rendu dans un navigateur headless sans réseau.
5. Génération du fichier.
6. Analyse antivirus si applicable.
7. Stockage temporaire chiffré.
8. Notification et URL signée.
9. Suppression après 24 heures.

Les workers d'export n'ont pas accès aux secrets de production, seulement à un rôle de lecture temporaire.

---

## 5. Modèle de données

### 5.1 Principes

- PostgreSQL comme source de vérité relationnelle.
- Objets volumineux dans un stockage S3 compatible.
- Identifiants UUIDv7 ou ULID, non séquentiels.
- `workspace_id` sur toutes les tables multi-tenant.
- RLS PostgreSQL en défense en profondeur, en plus des contrôles applicatifs.
- Horodatage UTC, `created_at`, `updated_at`.
- Suppression logique avec `deleted_at`, purge planifiée.
- Contenu immuable par version.

### 5.2 Diagramme entités-relations

```mermaid
erDiagram
    USERS ||--o{ IDENTITIES : possede
    USERS ||--o{ SESSIONS : ouvre
    USERS ||--o{ MEMBERSHIPS : rejoint
    WORKSPACES ||--o{ MEMBERSHIPS : contient
    WORKSPACES ||--o{ GROUPS : contient
    GROUPS ||--o{ GROUP_MEMBERS : inclut
    WORKSPACES ||--o{ ARTIFACTS : possede
    ARTIFACTS ||--o{ ARTIFACT_VERSIONS : versionne
    ARTIFACTS ||--o{ ARTIFACT_SHARES : partage
    ARTIFACTS ||--o{ PUBLICATIONS : publie
    ARTIFACTS ||--o{ COMMENT_THREADS : commente
    COMMENT_THREADS ||--o{ COMMENTS : contient
    ARTIFACTS ||--o{ ARTIFACT_DATA_DOCS : stocke
    ARTIFACTS ||--o{ ARTIFACT_FILES : contient
    WORKSPACES ||--o{ CONNECTORS : configure
    CONNECTORS ||--o{ CONNECTOR_GRANTS : autorise
    WORKSPACES ||--o{ AI_CONNECTORS : configure
    WORKSPACES ||--o{ AUDIT_EVENTS : journalise
    USERS ||--o{ AGENT_CONNECTIONS : autorise
    ARTIFACTS ||--o{ EXPORT_JOBS : exporte
```

### 5.3 Tables principales

#### Identité et tenants

```sql
users (
  id uuid primary key,
  email citext not null unique,
  email_verified_at timestamptz,
  display_name text not null,
  avatar_url text,
  locale text not null default 'fr',
  timezone text not null default 'UTC',
  status text not null default 'active', -- active, suspended, deleted
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz
);

identities (
  id uuid primary key,
  user_id uuid not null references users(id),
  provider text not null, -- password, oidc:acme, saml:acme
  subject text not null,
  password_hash text,
  created_at timestamptz not null,
  unique (provider, subject)
);

workspaces (
  id uuid primary key,
  name text not null,
  slug text not null,
  kind text not null, -- personal, team, enterprise
  owner_id uuid not null references users(id),
  settings jsonb not null default '{}',
  created_at timestamptz not null,
  deleted_at timestamptz
);

memberships (
  workspace_id uuid not null references workspaces(id),
  user_id uuid not null references users(id),
  role text not null, -- owner, admin, member, guest, auditor
  status text not null default 'active',
  created_at timestamptz not null,
  primary key (workspace_id, user_id)
);

invitations (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id),
  email citext not null,
  role text not null,
  artifact_id uuid,
  token_hash text not null,
  invited_by uuid not null references users(id),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null
);
```

#### Artefacts et versions

```sql
artifacts (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id),
  folder_id uuid references folders(id),
  owner_id uuid not null references users(id),
  type text not null,
  title text not null,
  description text,
  status text not null default 'active',
  visibility text not null default 'private',
  current_version_id uuid,
  published_version_id uuid,
  manifest jsonb not null,
  capabilities jsonb not null default '{}',
  created_by_actor jsonb not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz
);

artifact_versions (
  id uuid primary key,
  artifact_id uuid not null references artifacts(id),
  sequence integer not null,
  content_kind text not null, -- files, document, binary
  content_hash text not null,
  storage_prefix text not null,
  size_bytes bigint not null,
  manifest jsonb not null,
  parent_version_id uuid,
  created_by uuid not null references users(id),
  created_via text not null, -- human, agent, system, import
  agent_connection_id uuid,
  message text,
  is_checkpoint boolean not null default false,
  created_at timestamptz not null,
  unique (artifact_id, sequence)
);

artifact_files (
  id uuid primary key,
  artifact_id uuid not null references artifacts(id),
  version_id uuid not null references artifact_versions(id),
  path text not null,
  mime_type text not null,
  size_bytes bigint not null,
  sha256 text not null,
  storage_key text not null,
  scan_status text not null default 'pending',
  created_at timestamptz not null
);
```

**Contenu :**

- `artifact_versions.storage_prefix` pointe vers un préfixe S3 contenant le bundle ou le JSON canonique ;
- les fichiers sont content-addressed et dédupliqués par hash ;
- un snapshot de version ne dépend jamais d'un fichier mutable ;
- le hash est calculé sur l'ensemble du contenu canonique.

#### Partage et publication

```sql
artifact_shares (
  id uuid primary key,
  artifact_id uuid not null references artifacts(id),
  principal_type text not null, -- user, group, workspace, email, domain
  principal_id text,
  role text not null, -- viewer, commenter, contributor, editor
  shared_by uuid not null references users(id),
  expires_at timestamptz,
  created_at timestamptz not null
);

publications (
  id uuid primary key,
  artifact_id uuid not null references artifacts(id),
  token_hash text not null unique,
  audience text not null, -- link, workspace (aucun annuaire public)
  mode text not null, -- live, snapshot
  version_id uuid references artifact_versions(id),
  password_hash text,
  allow_duplicate boolean not null default false,
  allow_viewer_capabilities boolean not null default true,
  indexable boolean not null default false,
  embed_domains text[] not null default '{}',
  expires_at timestamptz,
  revoked_at timestamptz,
  created_by uuid not null references users(id),
  created_at timestamptz not null
);

comments (
  id uuid primary key,
  artifact_id uuid not null references artifacts(id),
  thread_id uuid not null,
  parent_id uuid references comments(id),
  author_id uuid not null references users(id),
  author_agent_id uuid,
  body text not null,
  anchor jsonb,
  resolved_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null
);
```

#### Runtime et administration

```sql
agent_connections (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id),
  user_id uuid not null references users(id),
  client_id text not null,
  client_name text not null,
  scopes text[] not null,
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null
);

artifact_data_documents (
  id uuid primary key,
  artifact_id uuid not null references artifacts(id),
  scope text not null, -- personal, shared
  owner_user_id uuid,
  collection text not null,
  key text not null,
  value jsonb not null,
  revision integer not null default 1,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  unique (artifact_id, scope, owner_user_id, collection, key)
);

audit_events (
  id uuid primary key,
  workspace_id uuid not null,
  actor_type text not null, -- user, agent, system, service
  actor_id uuid,
  agent_connection_id uuid,
  action text not null,
  resource_type text not null,
  resource_id uuid,
  result text not null,
  ip inet,
  user_agent text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null
);
```

`audit_events` est partitionnée par mois, append-only, avec un rôle applicatif qui n'a que `INSERT` et `SELECT` (pas `UPDATE`/`DELETE`).

### 5.4 Index critiques

- `artifacts (workspace_id, updated_at desc)` ;
- `artifacts (workspace_id, owner_id, updated_at desc)` ;
- `artifacts (workspace_id, type, status)` ;
- index GIN sur `artifacts.search_vector` ;
- `artifact_versions (artifact_id, sequence desc)` ;
- `artifact_shares (artifact_id, principal_type, principal_id)` ;
- `publications (token_hash)` unique ;
- `comments (artifact_id, thread_id, created_at)` ;
- `audit_events (workspace_id, created_at desc)` ;
- `artifact_data_documents` unique déjà décrit ;
- index partiel sur les objets non supprimés.

### 5.5 Row-Level Security

Chaque table multi-tenant active RLS :

```sql
alter table artifacts enable row level security;

create policy artifacts_isolation on artifacts
  using (workspace_id = current_setting('app.workspace_id')::uuid);
```

Le service ouvre une transaction et définit `app.workspace_id` après authentification. Les workers définissent explicitement le workspace. Les tests vérifient qu'une requête sans contexte ne retourne rien.

**Attention :** RLS ne remplace pas les ACL fines. Elle empêche les fuites inter-tenant ; les ACL décident qui peut voir quoi dans un tenant.

### 5.6 Suppression et rétention

- `deleted_at` sur les objets utilisateur.
- Corbeille 30 jours par défaut.
- Purge planifiée par workspace.
- Les versions publiées peuvent être épinglées.
- Les sauvegardes conservent les données selon la politique de l'opérateur.
- Les exports temporaires sont supprimés après 24 heures.
- Les tokens révoqués sont supprimés après la période d'audit.

---

## 6. Authentification et autorisation

### 6.1 Authentification

| Méthode | Usage | Sécurité |
|---|---|---|
| Mot de passe | Comptes locaux | Argon2id, 12+ caractères, rate limit. |
| OIDC | Workspaces entreprise | PKCE, state, nonce, issuer/audience validés. |
| SAML | Enterprise | Assertions signées, horloge, audience, attribute mapping. |
| WebAuthn | MFA | Origine vérifiée, credentials par appareil. |
| TOTP | MFA | Secret chiffré, codes à usage unique. |
| PAT | Automatisation | Hashé, scopes, expiration. |
| OAuth MCP | Agents | PKCE, audience, refresh rotatif. |
| Service account | Machines | Secret/clé, scopes, rotation. |

### 6.2 Sessions

- cookie `ah_session`, `HttpOnly`, `Secure`, `SameSite=Lax`.
- durée d'inactivité 7 jours par défaut, absolue 30 jours.
- rotation à la connexion et à l'élévation.
- révocation par appareil.
- détection de vol par changement d'IP/user-agent signalé, sans blocage automatique abusif.
- CSRF token pour les mutations.

### 6.3 Algorithme d'autorisation

```text
1. Authentifier le principal (utilisateur, agent, service).
2. Vérifier le workspace du token et l'appartenance active.
3. Vérifier la capacité workspace (feature flag / politique).
4. Vérifier le scope du token (si agent/PAT).
5. Résoudre le rôle effectif sur la ressource :
   a. owner → owner
   b. partage direct utilisateur
   c. partage de groupe
   d. partage de dossier hérité
   e. partage workspace
   f. lien public (si route publique)
6. Prendre le rôle le plus élevé, sans dépasser les droits du workspace.
7. Vérifier que l'action est autorisée pour ce rôle.
8. Vérifier les politiques spécifiques (partage externe, IA, connecteurs, exports).
9. Journaliser si l'action est sensible.
```

Aucune règle de refus explicite en V1. Un refus explicite pourra être ajouté en V1.2.

### 6.4 Matrice action / rôle

| Action | Viewer | Commenter | Contributor | Editor | Owner |
|---|---:|---:|---:|---:|---:|
| Voir le contenu | Oui | Oui | Oui | Oui | Oui |
| Voir les commentaires | Oui | Oui | Oui | Oui | Oui |
| Commenter | Non | Oui | Oui | Oui | Oui |
| Modifier les données partagées | Non | Non | Oui | Oui | Oui |
| Modifier le contenu | Non | Non | Non | Oui | Oui |
| Uploader | Non | Non | Selon politique | Oui | Oui |
| Exporter | Selon politique | Oui | Oui | Oui | Oui |
| Inviter | Non | Non | Non | Selon politique | Oui |
| Gérer le lien public | Non | Non | Non | Non | Oui |
| Supprimer | Non | Non | Non | Non | Oui |
| Transférer | Non | Non | Non | Non | Oui |
| Voir l'audit de l'artefact | Non | Non | Non | Partiel | Oui |

### 6.5 Autorisation côté MCP

Le scope et l'ACL sont **intersectés** :

```text
autorisé = scope_token_autorise(action) ET role_effectif_autorise(action)
```

Un agent avec `artifacts:publish` ne peut pas publier un artefact qu'il ne peut pas lire ou dont l'utilisateur n'est pas owner/editor.

### 6.6 Identité des agents

Une connexion d'agent contient :

- `client_id`, `client_name`, `client_version` ;
- workspace et utilisateur ;
- scopes ;
- date de création, dernier usage ;
- IP/user-agent du dernier appel ;
- statut.

L'audit contient `actor_type=agent`, `actor_id=user`, `agent_connection_id`. L'interface affiche « via [client] » à côté des modifications.

---

## 7. Runtime des artefacts

### 7.1 Domaines

| Domaine | Rôle | Cookies |
|---|---|---|
| `homeartifact.example.com` | Application, API, MCP, viewer wrapper. | Oui, session. |
| `*.content.example.com` | Bundles d'artefacts, origine isolée. | Non. |
| `cdn.example.com` | Assets statiques de l'UI. | Non. |
| `mcp.example.com` | Optionnel, endpoint MCP dédié. | Non. |

Chaque artefact reçoit un sous-domaine aléatoire ou un identifiant d'origine. Les wildcard DNS et TLS sont obligatoires. Le bucket d'objets est privé : le Content Edge sert un bundle via une URL signée courte (5 minutes par défaut), liée à l'artefact, à la version et au contexte de partage. Une URL de contenu privée ne doit jamais être devinable ni réutilisable après révocation.

### 7.2 Isolation

- iframe avec `sandbox="allow-scripts"` dans Home Artifact ;
- pas de `allow-same-origin` pour les artefacts ;
- `referrerpolicy="no-referrer"` ;
- `allow` limité aux permissions déclarées ;
- CSP stricte ;
- `X-Frame-Options` interdit hors embed ;
- `Cross-Origin-Opener-Policy: same-origin` sur le wrapper ;
- `Cross-Origin-Embedder-Policy` compatible avec les ressources nécessaires ;
- `Permissions-Policy` restrictive.

### 7.3 CSP par défaut

```http
Content-Security-Policy:
  default-src 'none';
  script-src 'self' 'unsafe-inline';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: blob:;
  font-src 'self' data:;
  media-src 'self' data: blob:;
  connect-src 'none';
  frame-src 'none';
  object-src 'none';
  base-uri 'none';
  form-action 'none';
  frame-ancestors 'none';
```

Si le manifeste déclare des domaines réseau :

- `connect-src` reçoit uniquement les domaines approuvés ;
- `img-src`, `font-src`, `media-src` reçoivent les domaines de ressources ;
- `frame-src` reçoit les domaines de frames ;
- `base-uri` reste limité ;
- `form-action` reste `none`.

Les domaines sont validés (HTTPS, pas de wildcard trop large, pas d'IP privée).

### 7.4 Pont de capacités

**Handshake :**

1. Le parent crée l'iframe avec un nonce aléatoire.
2. L'iframe envoie `{type:"ha:ready", nonce}`.
3. Le parent vérifie `event.source === iframe.contentWindow` et l'origine attendue.
4. Le parent crée un `MessageChannel` et envoie le port.
5. Toutes les communications suivantes passent par ce port.
6. Le port est fermé à la destruction de l'iframe.

**Méthodes autorisées :**

| Méthode | Paramètres | Contrôles |
|---|---|---|
| `context.get` | — | Thème, locale, dimensions, version. |
| `storage.get` | scope, collection, key | ACL, consentement, quota. |
| `storage.set` | scope, collection, key, value, expected_revision | ACL, validation, quota, taille. |
| `storage.delete` | scope, collection, key | ACL. |
| `storage.list` | scope, collection, prefix, limit | ACL, pagination. |
| `connectors.call` | connector_id, tool, arguments | Manifeste, grant, scope, validation. |
| `ai.generate` | prompt, schema, options | Consentement, quota, politique. |
| `file.download` | filename, mime, bytes | Rôle, taille, antivirus. |
| `openLink` | url | HTTPS, allowlist, confirmation. |
| `clipboard.write` | text | Permission navigateur. |
| `resize` | width, height | Limites. |
| `notify` | level, message | Rate limit. |

**Interdits :**

- accès direct à `document.cookie` ;
- accès au `localStorage` du domaine principal ;
- appel réseau arbitraire non déclaré ;
- navigation du parent ;
- ouverture de popup ;
- accès aux objets globaux du host ;
- lecture des tokens.

### 7.5 SDK runtime

Le SDK fourni aux auteurs d'artefacts expose :

```ts
import { artifact } from "@home-artifact/runtime";

const ctx = await artifact.context();
const notes = artifact.storage("personal", "notes");
await notes.set("2026-12-15", { text: "..." });
const list = await notes.list({ prefix: "2026-12" });

const result = await artifact.ai.generate({
  prompt: "Résume ces notes",
  schema: { type: "object", properties: { summary: { type: "string" } } }
});

const issues = await artifact.connectors.call("github", "list_issues", {
  repo: "acme/app"
});

await artifact.download("export.csv", "text/csv", csvString);
```

Le SDK vérifie la présence du host, gère les timeouts et expose des erreurs typées. Il ne contient aucun secret.

### 7.6 Build et publication

**Pipeline :**

1. Réception des fichiers source.
2. Validation des chemins (pas de traversal, pas de fichier hors bundle).
3. Validation des types et tailles.
4. Détection des imports non autorisés.
5. Bundling JS/TS avec esbuild si nécessaire.
6. Minification optionnelle.
7. Remplacement des assets par des URLs hashées.
8. Scan de secrets.
9. Génération du manifeste effectif.
10. Calcul du hash.
11. Écriture du bundle rendu.
12. Screenshot de prévisualisation.
13. Test de chargement headless.
14. Publication du statut.

Un build ne peut pas exécuter de code serveur arbitraire. Les scripts de build sont fixes, pas fournis par l'artefact.

### 7.7 Uploads

- URL présignée, expiration 15 minutes.
- Taille maximale vérifiée avant et après upload.
- Type MIME réel détecté par signature binaire.
- Antivirus si activé.
- Images : transcodage, suppression EXIF, limites de dimensions.
- SVG : nettoyage des scripts, événements et URLs externes.
- PDF : stockage séparé, visualisation sandboxée.
- Fichiers en quarantaine inaccessibles.
- Noms de fichiers normalisés, chemins interdits.
- Stockage par artefact et par version.

### 7.8 Téléchargements

- Générés côté serveur ou via capability `file.download`.
- URL signée courte.
- `Content-Disposition: attachment`.
- Pas de `data:` ou `blob:` non contrôlé dans le viewer.
- Limite de taille et de débit.
- Journalisation de l'export.

### 7.9 MCP Apps

L'UI MCP Apps est une ressource HTML servie par Home Artifact. Elle :

- utilise le SDK MCP Apps pour le handshake ;
- applique les variables de thème du host ;
- affiche l'artefact via une iframe imbriquée ou un rendu natif pour les documents ;
- ne reçoit jamais de cookie ;
- appelle les outils via le host ;
- retourne un fallback URL.

---

## 8. Sécurité applicative

### 8.1 Menaces et contrôles

| Menace | Vecteur | Contrôles | Risque résiduel |
|---|---|---|---|
| XSS stocké | Titre, commentaire, document, SVG | Échappement, sanitisation, CSP, iframe | Faible |
| Vol de session | XSS, malware navigateur | HttpOnly, Secure, SameSite, MFA, rotation | Faible |
| CSRF | Formulaire malveillant | Token CSRF, SameSite, Origin | Faible |
| IDOR | ID deviné | IDs opaques, ACL objet, tests | Faible |
| Fuite inter-tenant | Requête mal filtrée | workspace_id, RLS, tests | Faible |
| SSRF | Connecteur, webhook, import | Egress proxy, allowlist, IP bloquées | Moyen |
| Upload malveillant | Fichier piégé | MIME réel, antivirus, sandbox | Moyen |
| Zip bomb | Archive | Limites de taille et de ratio | Faible |
| Déni de service | Gros documents, builds | Quotas, timeouts, files | Moyen |
| Vol de token OAuth | Redirect malveillant | PKCE, state, issuer, audience | Faible |
| Prompt injection | Contenu utilisateur | Balisage non fiable, confirmations | Moyen |
| Dépassement de connecteur | Outil trop permissif | Scopes, manifeste, consentement | Moyen |
| Fuite IA | Prompt contient des secrets | Avertissement, DLP optionnel, politique | Moyen |
| Lien public indexé | Moteur de recherche | `noindex` par défaut | Faible |
| Admin malveillant | Accès interne | Audit, break-glass, séparation | Moyen |
| Supply chain | Dépendance compromise | Lockfile, SBOM, signatures | Moyen |

### 8.2 Défense en profondeur

1. Pare-feu/WAF et rate limiting en périphérie.
2. Authentification et sessions.
3. Autorisation applicative.
4. RLS PostgreSQL.
5. Validation des schémas.
6. Chiffrement au repos et en transit.
7. Isolation réseau.
8. Sandbox navigateur.
9. Journalisation et détection.
10. Sauvegardes chiffrées.

### 8.3 Gestion des secrets

- secrets applicatifs dans un gestionnaire ou variables chiffrées ;
- clés de chiffrement en KMS/Vault ;
- rotation annuelle ou en cas d'incident ;
- secrets de connecteurs chiffrés par enveloppe ;
- pas de secrets dans les logs, les exports ou les artefacts ;
- scan de secrets au publish ;
- suppression des secrets lors du déchiffrement en mémoire après usage.

### 8.4 Sécurité des dépendances

- lockfiles commités ;
- Renovate/Dependabot avec revue ;
- SBOM CycloneDX ;
- scan CVE à chaque build ;
- images signées (cosign) ;
- base minimale (distroless) ;
- pas de `latest` en production ;
- vérification des licences.

### 8.5 Sécurité des connecteurs IA

- appels sortants uniquement si configuré ;
- allowlist de domaines ;
- pas de clé de connecteur dans le navigateur ;
- quotas et budgets ;
- politique de rétention par connecteur ;
- possibilité de désactiver complètement l'IA ;
- journaux sans prompt par défaut ;
- option de modèles locaux.

---

## 9. Modèle de menace détaillé

### 9.1 Actifs

- contenu des artefacts ;
- données personnelles des spectateurs ;
- tokens de connecteurs ;
- secrets d'infrastructure ;
- identités et sessions ;
- journal d'audit ;
- disponibilité du service ;
- réputation des organisations.

### 9.2 Acteurs

- utilisateur légitime ;
- invité externe ;
- agent compromis ou mal configuré ;
- auteur d'artefact malveillant ;
- attaquant externe ;
- administrateur malveillant ;
- connecteur d'IA compromis ;
- opérateur de l'infrastructure.

### 9.3 Scénarios critiques

**S1 — Un artefact public exfiltre les cookies du viewer.**
Contrôles : origine séparée, aucun cookie sur le domaine de contenu, iframe sans `allow-same-origin`, CSP `connect-src`. Test : tentative de `document.cookie`, `parent.document`, `fetch` vers le domaine principal.

**S2 — Un artefact lit les données d'un autre artefact.**
Contrôles : stockage scopé par artefact et utilisateur, tokens de capacité, ACL. Test : deux artefacts, deux utilisateurs, lectures croisées.

**S3 — Un agent publie un artefact privé.**
Contrôles : scope `artifacts:publish`, rôle owner/editor, confirmation, audit. Test : agent avec scope read/update mais sans publish.

**S4 — Un commentaire injecte une instruction.**
Contrôles : contenu balisé non fiable, pas d'élévation, confirmation. Test : commentaire demandant de révéler un secret ou de publier.

**S5 — Un connecteur est utilisé pour atteindre le réseau interne.**
Contrôles : broker, allowlist, blocage des IP privées, redirections contrôlées. Test : URL `169.254.169.254`, `localhost`, DNS rebinding.

**S6 — Un upload contient un SVG avec script.**
Contrôles : sanitisation, CSP, quarantaine. Test : SVG avec `<script>`, `onload`, `href="javascript:"`.

**S7 — Un membre supprimé conserve un token.**
Contrôles : révocation des sessions et agents, vérification à chaque requête. Test : désactivation SCIM, appel API immédiat.

**S8 — Un admin abuse de son accès.**
Contrôles : audit append-only, break-glass notifié, séparation des rôles, accès contenu désactivé par défaut. Test : tentative de lecture d'un artefact privé sans procédure.

**S9 — Une dépendance npm compromet le build.**
Contrôles : lockfile, SBOM, scan, signature, build reproductible. Test : injection d'un package malveillant détectée.

**S10 — Un export PDF contient une requête réseau.**
Contrôles : navigateur headless sans réseau, CSP, timeout. Test : artefact avec image distante, aucune requête sortante.

### 9.4 Risques acceptés

- Un artefact public peut toujours afficher du contenu trompeur ; la modération et le signalement limitent l'impact.
- Un propriétaire peut modifier le code d'un artefact pour lire les données personnelles des spectateurs ; c'est une limite du modèle « code contrôlé par l'auteur ». L'UI l'explique.
- Un connecteur d'IA peut conserver les prompts selon sa politique ; l'admin choisit le connecteur.
- Un connecteur peut avoir des permissions trop larges ; l'utilisateur doit consentir outil par outil.
- Les exports Office ne sont pas toujours fidèles à 100 %.

---

## 10. Vie privée et cycle de vie des données

### 10.1 Classification

| Classe | Exemples | Rétention par défaut |
|---|---|---|
| Compte | Email, nom, avatar, préférences | Jusqu'à suppression + 30 j |
| Contenu | Artefacts, versions, fichiers | Jusqu'à suppression + 30 j |
| Collaboration | Commentaires, présence, activité | Jusqu'à suppression + 30 j |
| Connecteurs | Grants, tokens chiffrés, logs d'appel | Jusqu'à révocation + 30 j |
| IA | Prompts/réponses si journalisation activée | 0 j par défaut, configurable |
| Audit | Événements de sécurité | 1 an par défaut, configurable |
| Sauvegardes | Snapshots chiffrés | 30 à 90 j |

### 10.2 Droits des personnes

- accès : export de compte et de contenu ;
- rectification : profil ;
- effacement : suppression de compte et purge ;
- portabilité : export ZIP lisible ;
- opposition : désactivation des analytics et des recommandations ;
- limitation : suspension de compte.

### 10.3 Suppression

1. L'utilisateur demande la suppression.
2. Le compte est désactivé et les sessions révoquées.
3. Les artefacts personnels sont supprimés ou transférés selon la politique.
4. Les données sont retirées des index de recherche.
5. Les caches et CDN sont invalidés.
6. Les objets sont marqués à purger.
7. La purge physique intervient après la période de grâce.
8. Les sauvegardes expirent selon leur rétention.
9. L'audit conserve la trace de l'opération sans contenu.

### 10.4 Télémétrie

- aucune télémétrie tierce par défaut ;
- événements produit internes, pseudonymisés ;
- opt-out par workspace ;
- pas de contenu dans les événements ;
- documentation de chaque événement ;
- durée de conservation configurable.

### 10.5 Conformité

Le produit fournit les **contrôles** nécessaires, mais l'opérateur reste responsable de sa conformité :

- registre des activités de traitement ;
- DPA avec les fournisseurs ;
- politique de rétention ;
- gestion des incidents ;
- contrôle d'accès ;
- journalisation ;
- sauvegardes ;
- tests de restauration ;
- analyse de risque ;
- formation des administrateurs.

Aucune certification n'est revendiquée sans audit externe.

---

## 11. Auto-hébergement

### 11.1 Profil Solo

```text
┌─────────────────────────────────────────────────────────────┐
│                        Reverse proxy                        │
│                  TLS, HTTP/2, WebSocket                     │
└───────────────┬─────────────────────────────┬───────────────┘
                │                             │
        ┌───────▼────────┐            ┌───────▼────────┐
        │   Web/API      │            │  Content edge  │
        │   + workers    │            │  (statique)    │
        └───┬────────┬───┘            └───────┬────────┘
            │        │                        │
      ┌─────▼──┐ ┌───▼────┐             ┌─────▼─────┐
      │Postgres│ │ Redis  │             │  MinIO    │
      └────────┘ └────────┘             └───────────┘
```

**Caractéristiques :**

- un seul hôte ;
- volumes persistants ;
- sauvegarde quotidienne ;
- mises à jour manuelles ;
- TLS via reverse proxy ;
- pas de HA.
- adapté à 1 à 50 utilisateurs actifs.

### 11.2 Profil Team

- 2+ réplicas web/API ;
- workers séparés ;
- PostgreSQL managé ou HA ;
- Redis avec persistance ;
- S3 avec versioning ;
- CDN pour le contenu ;
- load balancer ;
- monitoring ;
- sauvegardes automatisées.
- adapté à 50 à 5 000 utilisateurs actifs.

### 11.3 Profil Enterprise

- Kubernetes avec HPA/PDB ;
- PostgreSQL HA multi-AZ ;
- S3 avec réplication ;
- KMS/HSM ;
- IdP SAML/SCIM ;
- SIEM ;
- WAF ;
- réseau privé ;
- support 24/7 ;
- tests de restauration trimestriels ;
- option air-gapped.

### 11.4 Domaines et certificats

Exigences :

- `homeartifact.example.com` : application ;
- `*.content.example.com` : contenu isolé ;
- certificat wildcard pour le contenu ;
- certificat principal ;
- HSTS ;
- renouvellement automatique ;
- vérification de la chaîne ;
- préchargement HSTS optionnel.

### 11.5 Configuration réseau

| Flux | Source | Destination | Port |
|---|---|---|---|
| HTTP public | Internet | Reverse proxy | 443 |
| Web/API | Reverse proxy | App | 3000 |
| Contenu | Internet | Content edge | 443 |
| PostgreSQL | App/workers | DB | 5432 |
| Redis | App/workers | Redis | 6379 |
| S3 | App/workers | S3 | 443 |
| SMTP | Workers | SMTP | 587 |
| OIDC | App | IdP | 443 |
| IA | AI Gateway | Connecteur MCP IA | 443 |
| Connecteurs | Broker | Serveurs MCP | 443 |

Les workers n'ont pas d'ingress. Les conteneurs n'ont pas de privilèges. Les volumes sont montés en lecture seule quand possible.

### 11.6 Installation Compose

```yaml
services:
  proxy:
    image: caddy:2
    ports: ["80:80", "443:443"]
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile
      - caddy_data:/data
  app:
    image: ghcr.io/home-artifact/app:1.0.0
    env_file: .env
    depends_on: [db, redis, minio]
  worker:
    image: ghcr.io/home-artifact/app:1.0.0
    command: ["node", "dist/worker.js"]
    env_file: .env
    depends_on: [db, redis, minio]
  db:
    image: postgres:16
    volumes: [db_data:/var/lib/postgresql/data]
  redis:
    image: redis:7
    volumes: [redis_data:/data]
  minio:
    image: minio/minio
    command: server /data --console-address ":9001"
    volumes: [minio_data:/data]
```

Les images doivent être épinglées par digest en production.

### 11.7 Kubernetes

Le chart Helm fournit :

- Deployment web, api, worker, collab ;
- Service et Ingress ;
- HPA sur CPU/RPS ;
- PodDisruptionBudget ;
- ConfigMap et Secret ;
- Job de migration pré-install ;
- CronJob de sauvegarde ;
- ServiceMonitor ;
- NetworkPolicy ;
- PodSecurityContext non-root ;
- readOnlyRootFilesystem ;
- probes readiness/liveness ;
- topologySpreadConstraints.

### 11.8 Sauvegarde

**À sauvegarder :**

- PostgreSQL (dump logique + WAL) ;
- objets S3 (artefacts, uploads, exports) ;
- configuration chiffrée ;
- secrets (dans le gestionnaire, pas dans le dump) ;
- index de recherche (reconstructible) ;
- audit (export séparé).

**Fréquences :**

- PostgreSQL : continu + snapshot quotidien ;
- objets : versioning + réplication ;
- configuration : à chaque changement ;
- test de restauration : mensuel.

**Chiffrement :** sauvegardes chiffrées avec une clé distincte, stockées hors du site principal.

### 11.9 Mise à jour et rollback

- migrations expand/contract ;
- nouvelle version déployée en parallèle ;
- tests de fumée ;
- bascule du trafic ;
- rollback possible pendant 24 heures ;
- migration irréversible interdite sans sauvegarde ;
- changelog et notes de sécurité.

### 11.10 Observabilité

Métriques minimum :

- `http_requests_total`, `http_request_duration_seconds` ;
- `mcp_tool_calls_total`, `mcp_tool_errors_total` ;
- `collab_connections`, `collab_update_latency` ;
- `build_jobs_total`, `build_duration_seconds` ;
- `export_jobs_total`, `export_duration_seconds` ;
- `ai_requests_total`, `ai_tokens_total`, `ai_errors_total` ;
- `connector_calls_total`, `connector_errors_total` ;
- `storage_bytes`, `artifact_versions_total` ;
- `backup_last_success_timestamp` ;
- `audit_write_failures_total`.

Alertes :

- taux d'erreur 5xx > 1 % pendant 5 min ;
- p95 latence > 2× SLO pendant 10 min ;
- file de build > 100 ou > 10 min ;
- échec de sauvegarde ;
- certificat < 30 jours ;
- saturation disque > 80 % ;
- PostgreSQL connexions > 80 % ;
- Redis mémoire > 80 % ;
- augmentation anormale des partages publics ;
- échecs d'audit.

### 11.11 Mode air-gapped

- images et charts dans un registre interne ;
- polices et librairies servies localement ;
- pas de Google Fonts, CDN, télémétrie ;
- modèle local (Ollama/vLLM) ;
- connecteurs internes uniquement ;
- documentation hors ligne ;
- import de templates par archive signée ;
- mises à jour via bundle signé ;
- scan de vulnérabilités local.

### 11.12 Licence et distribution

Décision :

- serveur, UI, SDK, CLI, schémas et documentation : Apache-2.0 ;
- marque et logo : politique séparée, hors licence ;
- fichier `NOTICE` conservé dans les distributions ;
- images Docker signées et SBOM publiés ;
- builds reproductibles ;
- aucun phone-home.

---

## 12. Performance et scalabilité

### 12.1 Chemins chauds

| Chemin | Optimisation |
|---|---|
| Ouverture d'artefact | Cache CDN, métadonnées en cache, préchargement. |
| Édition | Optimistic UI, CRDT local, debounce. |
| Sauvegarde | Écriture append-only, snapshot asynchrone. |
| Recherche | Index FTS, cache de facettes. |
| Partage | Cache d'ACL invalidable. |
| MCP create | Validation rapide, build asynchrone. |
| Export | File séparée, workers dédiés. |
| Contenu public | CDN, immutable cache, hash d'URL. |

### 12.2 Partitionnement

- collaboration par artefact : un seul owner de document à la fois, routage par hash ;
- audit par mois ;
- artefacts par workspace pour les recherches ;
- files par priorité ;
- exports par tenant pour éviter la famine.

### 12.3 Limites de protection

- taille de requête HTTP ;
- taille de JSON ;
- taille de fichier ;
- profondeur de JSON ;
- nombre d'opérations de patch ;
- temps CPU de build ;
- temps d'export ;
- nombre de connexions WebSocket ;
- débit par tenant.

### 12.4 Tests de charge

Scénarios :

1. 2 000 éditeurs sur 200 artefacts.
2. 10 000 lectures publiques/min.
3. 500 créations MCP/min.
4. 1 000 commentaires/min.
5. 100 exports simultanés.
6. 50 builds simultanés.
7. Panne Redis avec reconnexion.
8. Croissance de 1 M d'artefacts.

---

## 13. Tests et assurance

### 13.1 Portes CI

- lint et typecheck ;
- tests unitaires ;
- tests d'intégration PostgreSQL/S3/Redis ;
- tests de contrat MCP ;
- tests E2E ;
- analyse SAST ;
- scan de dépendances ;
- scan d'images ;
- test de build reproductible ;
- vérification des migrations ;
- audit d'accessibilité automatisé.

### 13.2 Tests manuels de sécurité

- revue de l'ACL ;
- test d'évasion de sandbox ;
- test SSRF ;
- test d'upload ;
- test de prompt injection ;
- test de révocation ;
- test de restauration ;
- test de fuite de logs ;
- test de partage public ;
- test d'export.

### 13.3 Bug bounty et divulgation

- politique de divulgation responsable ;
- canal sécurisé ;
- délais de réponse ;
- récompenses si budget ;
- publication des correctifs ;
- CVE si applicable ;
- pas de poursuite pour recherche de bonne foi.

---

## 14. Runbooks

### 14.1 Incident de sécurité

1. Déclarer la sévérité.
2. Isoler l'instance ou le tenant si nécessaire.
3. Révoquer les sessions et tokens compromis.
4. Préserver les logs et l'audit.
5. Identifier la portée.
6. Corriger.
7. Notifier selon les obligations.
8. Post-mortem sans blâme.
9. Mettre à jour les tests.

### 14.2 Compromission d'une clé

1. Révoquer la clé.
2. Faire tourner les secrets dépendants.
3. Invalider les sessions.
4. Vérifier les accès.
5. Rechiffrer si nécessaire.
6. Auditer.
7. Documenter.

### 14.3 Fuite de données

1. Confirmer.
2. Révoquer les liens et accès.
3. Identifier les données et personnes.
4. Notifier.
5. Corriger la cause.
6. Renforcer les contrôles.

### 14.4 Sauvegarde échouée

1. Alerter.
2. Vérifier l'espace et les credentials.
3. Relancer.
4. Tester une restauration.
5. Corriger.
6. Documenter.

### 14.5 File bloquée

1. Identifier le type de job.
2. Vérifier le worker.
3. Tuer les jobs bloqués.
4. Relancer avec limite.
5. Corriger la cause.
6. Surveiller.

---

## 15. Décisions d'architecture

| ID | Décision | Alternatives | Raison |
|---|---|---|---|
| AD-01 | Monolithe modulaire | Microservices | Simplicité self-hosted. |
| AD-02 | PostgreSQL + S3 | Tout en DB | Coût et scalabilité. |
| AD-03 | Yjs | OT maison, Automerge | Maturité et écosystème. |
| AD-04 | Iframe multi-origine | Shadow DOM, Web Components | Isolation navigateur. |
| AD-05 | CSP stricte | Sandbox permissif | Sécurité. |
| AD-06 | OAuth 2.1 MCP | Clés API uniquement | Standard et délégation. |
| AD-07 | Scopes + ACL | Rôles seuls | Moindre privilège agents. |
| AD-08 | Publication vivante/figée | Un seul mode | Besoin de stabilité et de mise à jour. |
| AD-09 | Worker d'export isolé | Export dans l'API | Sécurité et résilience. |
| AD-10 | Stockage content-addressed | Fichiers mutables | Versions fiables. |
| AD-11 | Audit append-only | Logs applicatifs | Conformité. |
| AD-12 | Connecteur IA MCP externe, sans console intégrée | Modèle imposé | Souveraineté et périmètre. |
| AD-13 | Apache-2.0 pour tout le dépôt | Propriétaire | Adoption, contributions et compatibilité commerciale. |
| AD-14 | PWA avant desktop | App native immédiate | Coût et portabilité. |

---

## 16. Risques techniques et parades

| Risque | Parade |
|---|---|
| Complexité CRDT + versions | Snapshot + updates, tests de convergence. |
| Coût de stockage des versions | Déduplication content-addressed, rétention. |
| Latence des exports | Files, workers, cache, notification. |
| Compatibilité MCP | Tests multi-hosts, fallback REST, versioning. |
| Sécurité des iframes | Origine séparée, CSP, tests d'attaque, bug bounty. |
| Connecteurs OAuth | Broker, refresh, révocation, allowlist. |
| IA coûteuse | Quotas, cache, modèles locaux, budget. |
| Migration de schéma | Expand/contract, sauvegarde, tests. |
| Multi-tenant | RLS + tests négatifs + revue. |
| Adoption self-hosted | Compose, Helm, diagnostic, docs. |

---

## 17. Conclusion

L'architecture proposée privilégie **la simplicité d'exploitation**, **l'isolation du contenu** et **la portabilité**. Elle permet de démarrer avec un seul serveur, puis de scaler sans réécrire les domaines. Les décisions les plus structurantes sont :

1. un artefact unifié et versionné ;
2. un runtime statique isolé avec un pont de capacités ;
3. une identité de spectateur stricte pour les données, les connecteurs et l'IA ;
4. un serveur MCP de première classe ;
5. un modèle de partage privé par défaut et révocable ;
6. une administration et un audit intégrés ;
7. un déploiement autonome sans dépendance obligatoire.

---

*Fin de l'annexe architecture et sécurité.*
