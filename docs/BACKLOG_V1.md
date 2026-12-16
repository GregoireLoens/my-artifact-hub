# Home Artifact — Backlog V1

**Statut :** backlog d'implémentation initial, aligné sur `SPEC_PRODUIT.md` v1.1.
**Date :** 15 décembre 2026.
**Périmètre :** V1 uniquement. Design, Motion et Design Systems sont exclus.

---

## 1. Définition de la V1

La V1 doit permettre à un agent MCP externe de créer un artefact, à un humain de l'ouvrir, le modifier, le versionner et le partager par lien, avec une isolation de contenu et des comptes locaux.

### Critère de sortie V1

- un utilisateur crée un compte, un workspace personnel et un token d'agent ;
- un agent MCP crée un artefact HTML, Markdown, Doc ou Slides ;
- l'artefact est visible dans la bibliothèque et versionné ;
- l'utilisateur peut éditer un Doc ou des Slides et créer une nouvelle version ;
- une mise à jour concurrente basée sur une ancienne version renvoie un conflit ;
- un lien public non listé permet la consultation sans compte ;
- le contenu HTML est isolé dans une iframe sandboxée ;
- un PAT est révocable ;
- les tests unitaires, le typecheck et le build passent ;
- l'application démarre avec PostgreSQL et Docker Compose.

---

## 2. Épopées et stories

### E1 — Fondations du dépôt

| ID | Story | Critères d'acceptation | Statut |
|---|---|---|---|
| E1-S1 | Initialiser l'application Next.js/TypeScript | `pnpm dev`, `pnpm build`, `pnpm typecheck` fonctionnent | Fait |
| E1-S2 | Ajouter la configuration d'environnement | `.env.example`, validation des variables | Fait |
| E1-S3 | Ajouter Docker Compose PostgreSQL + app | `docker compose up` démarre l'app et la base | Fait |
| E1-S4 | Ajouter les scripts de migration et de seed | `pnpm db:migrate` crée le schéma | Fait |
| E1-S5 | Ajouter la documentation de démarrage | README avec parcours local et MCP | Fait |

### E2 — Comptes, sessions et workspaces

| ID | Story | Critères d'acceptation | Statut |
|---|---|---|---|
| E2-S1 | Inscription email/mot de passe | Mot de passe hashé, email unique, premier utilisateur admin | Fait |
| E2-S2 | Connexion / déconnexion | Cookie de session HttpOnly, révocation en base | Fait |
| E2-S3 | Workspace personnel automatique | Chaque utilisateur a un workspace personnel | Fait |
| E2-S4 | Middleware d'authentification | Les pages privées redirigent vers `/login` | Fait |
| E2-S5 | Paramètres du compte | Affichage email, workspace, tokens | Fait |
| E2-S6 | Workspaces d’équipe | Création et sélection du workspace actif | Fait |
| E2-S7 | Invitations et rôles | Lien d’invitation, owner/admin/member | Fait |

### E3 — Artefacts et versions

| ID | Story | Critères d'acceptation | Statut |
|---|---|---|---|
| E3-S1 | Modèle `artifacts` + `artifact_versions` | Version courante, hash, auteur, date | Fait |
| E3-S2 | Créer un artefact HTML/Markdown/Doc/Slides | Contenu validé, version 1 créée | Fait |
| E3-S3 | Lister les artefacts du workspace | Tri par date, filtre par type | Fait |
| E3-S4 | Lire un artefact | Métadonnées et contenu autorisés | Fait |
| E3-S5 | Mettre à jour avec `expectedVersion` | Conflit 409 si la version a changé | Fait |
| E3-S6 | Lister les versions | Auteur, date, changement | Fait |
| E3-S7 | Restaurer une version | Crée une nouvelle version, ne réécrit pas l'historique | Fait |
| E3-S8 | Supprimer / archiver | Soft delete, accès retiré | Partiel |

### E4 — Expérience Docs et Slides

| ID | Story | Critères d'acceptation | Statut |
|---|---|---|---|
| E4-S1 | Viewer Markdown/Doc | Rendu lisible, métadonnées, version | Fait |
| E4-S2 | Éditeur Doc simple | Édition Markdown, aperçu, sauvegarde versionnée | Fait |
| E4-S3 | Viewer Slides | Navigation slide précédente/suivante, plein écran | Fait |
| E4-S4 | Éditeur Slides simple | Ajout/suppression/réordonnancement de slides | Fait |
| E4-S5 | Éditeur HTML | Code source et aperçu sandboxé | Fait |
| E4-S6 | Accessibilité de base | Clavier, focus, contrastes, titres | Partiel |
| E4-S7 | Collaboration live Docs | Yjs/WebSocket, présence, sauvegarde explicite | Partiel |

### E5 — Partage et viewer public

| ID | Story | Critères d'acceptation | Statut |
|---|---|---|---|
| E5-S1 | Créer un lien public non listé | Token opaque, hash en base, URL affichée une fois | Fait |
| E5-S2 | Viewer public sans compte | Lecture seule, aucun cookie, `noindex` | Fait |
| E5-S3 | Révoquer un lien | Les nouvelles requêtes échouent | Fait |
| E5-S4 | Viewer HTML isolé | Iframe sandboxée, scripts sans accès aux cookies | Fait |
| E5-S5 | Duplication interdite en V1 | Pas de bouton de copie publique | Fait |

### E6 — MCP

| ID | Story | Critères d'acceptation | Statut |
|---|---|---|---|
| E6-S1 | Endpoint MCP Streamable HTTP | `initialize`, `tools/list`, `tools/call` | Fait |
| E6-S2 | Auth PAT + OAuth | Bearer token, scopes, PKCE, consentement, révocation | Fait |
| E6-S3 | Outil `artifact_create` | Crée un artefact et renvoie URL + version | Fait |
| E6-S4 | Outils `artifact_list/get` | Lecture filtrée par workspace | Fait |
| E6-S5 | Outil `artifact_update` | Conflit de version actionnable | Fait |
| E6-S6 | Outil `artifact_versions_list` | Historique accessible | Fait |
| E6-S7 | Outil `artifact_publish` | Crée un lien public non listé | Fait |
| E6-S8 | Instructions client | Exemple JSON/curl MCP | Fait |
| E6-S9 | OAuth MCP | DCR, métadonnées, consentement, tokens, refresh | Fait |

### E7 — Sécurité et robustesse

| ID | Story | Critères d'acceptation | Statut |
|---|---|---|---|
| E7-S1 | Isolation des artefacts HTML | `sandbox="allow-scripts"` sans same-origin | Fait |
| E7-S2 | Hash des tokens et sessions | Aucun token brut en base | Fait |
| E7-S3 | Validation Zod de toutes les entrées | Erreurs 400 structurées | Fait |
| E7-S4 | Protection CSRF de base | Cookie double-submit + en-tête/formulaire et vérification d'origine | Fait |
| E7-S5 | `noindex` public | Métadonnées et `robots.txt` | Fait |
| E7-S6 | Tests de conflit et d'isolation | Tests automatisés (unitaires, E2E Playwright, smoke MCP) | Fait |

### E8 — Administration minimale

| ID | Story | Critères d'acceptation | Statut |
|---|---|---|---|
| E8-S1 | Liste des tokens d'agent | Nom, scopes, dernier usage, révocation | Fait |
| E8-S2 | Informations système | Version, état base, URL publique | Partiel |
| E8-S3 | Suppression de compte | Soft delete et révocation des sessions | Non commencé |

### E9 — Qualité et livraison

| ID | Story | Critères d'acceptation | Statut |
|---|---|---|---|
| E9-S1 | Tests unitaires du domaine | Versions, hash, tokens, permissions | Fait |
| E9-S2 | Typecheck et build CI-ready | `pnpm typecheck` et `pnpm build` | Fait |
| E9-S3 | Test de fumée MCP | `curl` initialize + create + get | Fait |
| E9-S4 | Documentation d'état | Ce qui est implémenté / différé | Fait |
| E9-S5 | Test OAuth de fumée | Flow PKCE complet | Partiel |

---

## 3. Ordre d'exécution

1. **E1** Fondations.
2. **E2** Comptes et workspace.
3. **E3** Artefacts et versions.
4. **E5** Partage public.
5. **E6** MCP.
6. **E4** Docs/Slides.
7. **E7** Sécurité et tests.
8. **E8** Administration minimale.
9. **E9** Livraison.

Le slice vertical prioritaire est **E1 → E2 → E3 → E5 → E6**, avec un artefact HTML. Docs/Slides suivent.

---

## 4. Hors V1

- Design, Design Systems, Motion ;
- OAuth 2.1 complet pour MCP (PAT en V1 alpha, OAuth en V1.1) ;
- collaboration CRDT temps réel ;
- commentaires ;
- connecteurs MCP ;
- IA dans les artefacts ;
- Sheets/Data/Whiteboards ;
- SSO/SCIM ;
- rétention avancée ;
- Explore public ;
- console de chat.

---

## 5. Definition of Done

- code typé, pas de `any` non justifié ;
- route protégée par session ou PAT ;
- validation d'entrée ;
- test unitaire ou d'intégration ;
- erreur actionnable ;
- documentation mise à jour ;
- pas de secret dans le dépôt ;
- build vert.
