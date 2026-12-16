# Home Artifact — État d'implémentation

**Date :** 16 décembre 2026
**Version :** alpha 0.1.0
**Backlog :** [`BACKLOG_V1.md`](BACKLOG_V1.md)

---

## 1. Résumé

L’alpha implémente le slice vertical prioritaire :

> un agent MCP crée un artefact → un humain l’ouvre → il le modifie → il crée un lien public → une mise à jour concurrente renvoie un conflit.

Le projet compile, passe le typecheck, les tests unitaires et un test de fumée MCP réel.

---

## 2. Implémenté

### Comptes et workspace

- [x] Inscription email/mot de passe.
- [x] Hash Argon2id (`@node-rs/argon2`).
- [x] Sessions en base, cookie `HttpOnly`, expiration 30 jours.
- [x] Premier compte administrateur d’instance.
- [x] Workspace personnel automatique.
- [x] Workspaces d’équipe, sélection du workspace actif.
- [x] Invitations par email avec lien à copier, expiration 7 jours.
- [x] Rôles owner/admin/member et contrôle des modifications.
- [x] Déconnexion et révocation de session.
- [x] Changement de mot de passe connecté (vérifie l’ancien, révoque les autres sessions).
- [x] Liens de réinitialisation de mot de passe à usage unique (1 h) générés par un administrateur d’instance.
- [x] Protection CSRF double-submit sur les mutations navigateur et vérification d’origine.
- [x] Rate limiting distribué en PostgreSQL (login, inscription, OAuth, MCP, commentaires, partages, invitations, mots de passe).
- [x] En-têtes de sécurité (nosniff, frame deny, referrer policy, permissions policy, COOP, HSTS en HTTPS).

### Artefacts

- [x] Types `doc`, `slides`, `markdown`, `html`.
- [x] Création via UI et API.
- [x] Création via MCP.
- [x] Versions immuables avec hash SHA-256.
- [x] Mise à jour avec `expectedVersion`.
- [x] Conflit `409 version_conflict` actionnable.
- [x] Liste des versions.
- [x] Restauration d’une version (crée une nouvelle version).
- [x] Suppression logique.
- [x] Historique d’audit de base.

### Docs, Slides, HTML

- [x] Viewer Markdown/Doc.
- [x] Éditeur Markdown avec aperçu.
- [x] Éditeur Slides avec ajout/suppression/réordonnancement.
- [x] Viewer Slides avec navigation.
- [x] Éditeur HTML avec preview sandboxée.
- [x] Viewer HTML avec `sandbox="allow-scripts"` et CSP injectée.

### Partage

- [x] Lien public non listé.
- [x] Mode vivant ou snapshot.
- [x] Hash du token en base.
- [x] Révocation.
- [x] Page publique sans compte.
- [x] `noindex` et `robots.txt`.
- [x] Aucun annuaire public.
- [x] Droits fins par artefact : Viewer, Commenter, Contributor, Editor.
- [x] Bibliothèque filtrée selon les artefacts accessibles ; les artefacts privés ne sont plus visibles par les autres membres tant qu’ils ne sont pas partagés.

### MCP

- [x] Endpoint `POST /api/mcp`.
- [x] Authentification Bearer PAT.
- [x] OAuth 2.1 : PRM, AS metadata, DCR, consentement, PKCE, refresh, révocation.
- [x] `initialize` pour protocoles `2025-11-25` et `2026-07-28`.
- [x] `tools/list`, `tools/call`, `ping`.
- [x] `artifact_create`, `artifact_list`, `artifact_get`, `artifact_update`, `artifact_versions_list`, `artifact_publish`.
- [x] `artifact_comment_list`, `artifact_comment_create`.
- [x] Filtrage par scopes.
- [x] Erreurs de conflit structurées.
- [x] Tokens PAT et OAuth hashés, révocables.
- [x] Instructions client génériques.

### Collaboration initiale

- [x] Commentaires par artefact, avec résolution.
- [x] Ancrage des commentaires sur une sélection de texte, une slide ou la page.
- [x] Rafraîchissement périodique côté client.
- [x] Versionnement optimiste.
- [x] Collaboration live Docs/Markdown via Yjs + WebSocket.
- [x] Collaboration live Slides via Yjs (ajout, édition, suppression, réordonnancement).
- [x] Présence du nombre d’éditeurs dans la salle.
- [x] Persistance de l’état Yjs en PostgreSQL (`collab_documents`) et reprise de session.
- [x] Autosave collaboratif par versions après pause ou déconnexion du dernier éditeur.
- [ ] Mentions, notifications, fils imbriqués et réouverture des commentaires.
- [ ] Curseurs et sélections distants.

### Exploitation

- [x] Dockerfile multi-stage, testé avec PostgreSQL local.
- [x] `docker-compose.yml`.
- [x] Migration Drizzle, exécutée automatiquement au démarrage du conteneur.
- [x] `robots.txt`.
- [x] Healthcheck base.
- [x] Vue d’administration minimale (utilisateurs, workspaces, artefacts).
- [ ] Sauvegarde/restauration automatisées testées.
- [ ] Helm.
- [ ] Observabilité Prometheus.

---

## 3. Tests exécutés

```bash
pnpm typecheck
pnpm test
pnpm build
HOME_ARTIFACT_TOKEN=ha_pat_... pnpm test:smoke
```

Tests de fumée automatisés : `initialize`, `tools/list`, création, lecture, mise à jour,
conflit de version, publication et ouverture de la page publique.

Tests manuels complémentaires :

- inscription ;
- création de token ;
- `initialize` MCP ;
- `tools/list` ;
- `artifact_create` ;
- `artifact_get` ;
- `artifact_update` ;
- conflit de version ;
- `artifact_publish` ;
- ouverture du lien public ;
- commentaire ;
- restauration de version.

---

## 4. Limites connues

- **Collaboration live Docs/Markdown et Slides** ; autosave par versions après une courte pause ou à la déconnexion, avec état Yjs persisté en PostgreSQL.
- **Autosave** : pas de version à chaque frappe ; regroupement par debounce (`COLLAB_AUTOSAVE_MS`).
- **Commentaires** : ancrage texte/slide/page et résolution disponibles ; pas encore de mentions, notifications ni réouverture.
- **Rôles** : droits fins par artefact disponibles ; pas encore de groupes, dossiers partagés ni transfert de propriété.
- **OAuth MCP** : DCR activé par défaut, désactivable via `OAUTH_DCR_ENABLED=false` ou protégeable via `OAUTH_DCR_TOKEN`.
- **Pas de Sheets/Data/Whiteboards** : V1.1.
- **Pas de connecteurs MCP entrants** ni d’IA d’artefact.
- **Rate limiting distribué en PostgreSQL** ; nettoyage opportuniste des fenêtres expirées, pas encore de politique anti-abus complète.
- **Pas de vérification d’email ni de MFA** (hors périmètre actuel).
- **Réinitialisation de mot de passe** : changement connecté + lien admin à usage unique ; pas d’envoi SMTP/email.
- **CSRF** : cookie double-submit + vérification d’origine sur les mutations navigateur.
- **Tests E2E Playwright** : parcours principaux couverts (9 tests) ; couverture exhaustive à compléter.
- **Docker Compose** dépend du plugin Compose de l’hôte ; `docker run` est documenté.

---

## 5. Architecture actuelle

```text
Next.js App Router
├── pages serveur (dashboard, artefacts, viewers, settings, public)
├── route handlers (auth, artefacts, versions, comments, share, PAT, MCP)
├── domain/artifact.ts (Zod, versionnement)
├── lib/repository.ts (PostgreSQL/Drizzle)
├── lib/auth.ts (sessions, Argon2id, cookies)
└── db/schema.ts (users, workspaces, artifacts, versions, shares, comments, audit)
```

Le slice est volontairement un **monolithe modulaire**. Les frontières de services prévues dans la spécification restent valides.

---

## 6. Prochaine étape

1. **Collaboration** : curseurs/sélections distants, reconnexion automatique avec reprise.
2. **Commentaires** : mentions, notifications, réouverture.
3. **Droits** : groupes, dossiers partagés, transfert de propriété.
4. **Exploitation** : stockage S3/uploads, sauvegardes, audit étendu.
5. **V1.1** : Sheets, Data, Whiteboards.
