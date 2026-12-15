# Home Artifact — Analyse de parité avec Claude Artifacts

**Annexe de référence de [`SPEC_PRODUIT.md`](../SPEC_PRODUIT.md)**

| Champ | Valeur |
|---|---|
| Version | 1.1 |
| Date de référence | 15 décembre 2026 |
| Objet | Inventaire fonctionnel de Claude Artifacts et matrice de parité |
| Statut | Document d'analyse et de décision |
| Avertissement | Analyse fondée uniquement sur la documentation publique. Aucun reverse engineering, aucune copie de code ou d'actif propriétaire. |

> **Périmètre actuel de Home Artifact :** Design, Motion et Design Systems sont exclus (décision D-19). Les lignes correspondantes restent dans la matrice uniquement pour documenter la référence Claude.

---

## 1. Méthode

### 1.1 Objectif

Répondre à une question simple : **que faut-il construire pour que l'expérience Home Artifact soit fonctionnellement équivalente à Claude Artifacts, tout en étant universelle et self-hostable ?**

La méthode :

1. inventorier les capacités publiques de Claude Artifacts ;
2. les regrouper par domaine et parcours ;
3. qualifier chaque capacité :
   - **Parité** : même capacité, adaptée à notre architecture ;
   - **Équivalent** : même résultat par un autre mécanisme ;
   - **Différencié** : capacité propre à Home Artifact ;
   - **Différé** : prévu après la V1 ;
   - **Hors périmètre** : volontairement exclu.
4. rattacher chaque capacité à une exigence de la spécification principale ;
5. identifier les risques de faux 1:1.

### 1.2 Limites

- La documentation publique évolue. Les comportements décrits peuvent changer.
- Les fonctions internes d'Anthropic ne sont pas observables.
- La qualité des modèles n'est pas reproductible par une spécification.
- La parité porte sur les capacités et les parcours, pas sur l'identité visuelle.
- Certaines fonctions sont liées à l'écosystème Anthropic et n'ont pas d'équivalent exact.

### 1.3 Définition du score

| Statut | Signification |
|---|---|
| **P0 — Parité V1** | Indispensable au lancement. Sans cela, le produit n'est pas crédible face à la référence. |
| **P1 — Parité V1.1** | Important pour une équipe complète, mais peut suivre le lancement. |
| **P2 — Parité V1.2 / V2** | Nécessaire pour l'entreprise ou les cas avancés. |
| **Équivalent** | Le parcours est couvert par un mécanisme différent, documenté. |
| **Différé** | Reconnu, mais volontairement repoussé. |
| **Hors périmètre** | Ne sera pas reproduit. |

---

## 2. Ce qu'est Claude Artifacts aujourd'hui

La documentation publique de décembre 2026 décrit trois générations coexistantes.

### 2.1 Artifacts historiques de chat

- contenu substantiel, autonome, souvent > 15 lignes ;
- rendu dans un panneau à côté de la conversation ;
- HTML, Markdown, SVG, code, diagrammes, petits outils ;
- édition par conversation ;
- code source, copie, téléchargement ;
- publication sur un lien public, embed, non-publication ;
- duplication par copie du code ;
- erreurs corrigeables avec Claude.

### 2.2 Artifacts de template

- **Docs** : documents vivants, édition directe, commentaires, temps réel, export ;
- **Slides** : présentation, édition directe, présentation, export PPTX/PDF ;
- **Design** : canvas, artboards, design systems, export ;
- **Data** : dashboards, requêtes visibles, sources, refresh, live sharing ;
- **Sheets** : tableur, formules, collaboration, import/export ;
- **Whiteboards** : board partagé, conversion en doc/deck ;
- **Motion** : animations code, timeline, export MP4 ;
- **Design systems** : tokens, composants, synchronisation ;
- édition directe, commentaires, édition par sélection, versions, partage, rôles.

### 2.3 Artifacts vivants de Claude Code

- publication d'une page à URL privée ;
- mise à jour en place pendant la session ;
- partage ;
- lecture du source par un autre agent ;
- commentaires ;
- édition partagée avec gestion des conflits ;
- appels de connecteurs MCP ;
- téléchargements ;
- publication publique optionnelle ;
- politique d'organisation.

### 2.4 Synthèse du modèle de référence

| Dimension | Référence |
|---|---|
| Création | Chat, template, code, mobile, détection automatique |
| Surface | Panneau à côté du chat, page autonome, viewer public |
| Persistance | Compte, bibliothèque, versions |
| Collaboration | Temps réel, commentaires, rôles, invitations |
| Partage | Privé, lien, organisation, groupes, email, embed, Explore |
| Données | Stockage personnel/partagé, uploads, quotas |
| Connecteurs | Apps connectées, consentement par spectateur, live sharing |
| IA | Claude dans l'artefact, compte du spectateur |
| Export | Formats bureautiques, PDF, images, vidéo, Google |
| Administration | Politiques, rôles, audit, rétention, conformité |
| Écosystème | Claude web/desktop/mobile, Claude Code, Claude Cowork |

---

## 3. Matrice de parité détaillée

### 3.1 Création et découverte

| Capacité de référence | Comportement Claude | Home Artifact | Statut | Version | Exigence |
|---|---|---|---|---|---|
| Créer depuis une conversation | Claude décide de créer un artefact si le contenu est significatif. | Tout agent MCP externe peut appeler `artifact_create` ; chaque agent applique ses propres critères. | Équivalent | V1 | AGT-01, AGT-15, ART-03 |
| Créer depuis un template | Docs, Slides, Design, Data, Sheets, Whiteboards, Motion. | Docs, Slides, Sheets, Data et Whiteboards ; Design/Motion exclus. | Parité partielle | V1/V1.1 | 10.6 |
| Créer depuis du code | Claude Code publie une page live. | MCP create/update + URL stable + watch. | Équivalent | V1 | AGT-04, AGT-05 |
| Détection automatique | Claude choisit quand créer un artefact. | Prompts et descriptions d'outils MCP ; chaque agent externe reste maître de la décision. | Équivalent | V1 | 2.5, 12 |
| Créer sur mobile | Demande dans le chat, consultation dans l'onglet Artefacts. | Web responsive + PWA, création et édition de base. | Équivalent | V1/V2 | MOB-01, MOB-04 |
| Créer depuis un fichier | Import de fichiers et pièces jointes. | Import HTML/MD/CSV/images/ZIP/JSON, puis Office en V1.1. | Parité | V1/V1.1 | EXP-05, IMP-01 |
| Trouver ses artefacts | Bibliothèque centrale. | Bibliothèque, filtres, favoris, dossiers, recherche. | Parité | V1 | LIB-01 à LIB-10 |
| Trouver les artefacts des autres | Explore public et organisationnel. | Découvrir interne au workspace uniquement ; aucun Explore public. | Équivalent | V1.1 | SHR-09, SHR-19, 10.13 |
| Voir un artefact dans le host | Panneau intégré à Claude. | MCP Apps + fallback URL. | Équivalent | V1.1 | AGT-11 |
| Créer sans compte | Non. | Non : un agent ou un utilisateur doit être authentifié pour créer. | Parité | V1 | IDN-02 |

### 3.2 Types et éditeurs

| Capacité | Référence | Home Artifact | Statut | Version |
|---|---|---|---|---|
| HTML/CSS/JS, React/JSX | Oui, page unique | Oui, bundle statique, build JSX/TSX, iframe | Parité | V1 |
| Markdown | Oui, rendu stylisé | Oui, éditeur + rendu | Parité | V1 |
| SVG | Oui | Oui, sanitisation | Parité | V1 |
| Diagrammes | Oui | Mermaid, SVG, blocs de diagramme | Parité | V1 |
| Petits outils interactifs | Oui | Oui, runtime sandboxé | Parité | V1 |
| Docs | Oui | Oui, éditeur riche, onglets, commentaires | Parité | V1 |
| Slides | Oui | Oui, édition, présentation, export | Parité | V1 |
| Design | Oui | Exclu du périmètre actuel | Hors périmètre | — |
| Data | Oui | Oui, dashboards, requêtes, sources | Parité | V1.1 |
| Sheets | Oui, bêta | Oui, formules, collaboration | Parité | V1.1 |
| Whiteboards | Oui, bêta | Oui, board infini, conversion | Parité | V1.1 |
| Motion | Oui, bêta | Exclu du périmètre actuel | Hors périmètre | — |
| Design systems | Oui | Exclu avec Design | Hors périmètre | — |
| Code multi-fichiers | Partiel | Oui, bundle de fichiers | Différencié | V1 |
| Applications installées | Oui, bêta desktop | PWA + wrapper desktop | Différé | V2 |
| Widgets d'écran d'accueil | Oui, mobile | Hors périmètre | Hors périmètre | — |

### 3.3 Édition

| Capacité | Référence | Home Artifact | Statut | Version |
|---|---|---|---|---|
| Édition directe | Oui | Oui, par type | Parité | V1/V1.1 |
| Édition par conversation | Oui | Via un agent MCP externe ; aucune console de chat intégrée | Équivalent | V1 |
| Édition sur sélection | Oui | Oui, « Modifier avec l'agent » | Parité | V1 |
| Commentaire pour demander une modification | Oui | Oui, « Envoyer à l'agent » | Parité | V1.1 |
| Agent intégré au canevas | Oui, bêta | Oui, optionnel | Parité | V1.1 |
| Édition mobile | Partielle | Oui, mobile web | Équivalent | V1 |
| Édition simultanée | Oui | Oui, CRDT | Parité | V1 |
| Présence / curseurs | Oui | Oui | Parité | V1 |
| Annulation d'une exécution d'agent | Partiel | Oui, undo par run | Différencié | V1.1 |
| Édition de code | Oui, via chat | Oui, Monaco + chat | Parité | V1 |
| Aperçu live | Oui | Oui | Parité | V1 |
| Réparation d'erreur | Oui | Oui, « Réparer avec l'agent » | Parité | V1 |

### 3.4 Versions et historique

| Capacité | Référence | Home Artifact | Statut | Version |
|---|---|---|---|---|
| Version history | Oui, variable selon type | Oui, toutes versions | Parité | V1 |
| Restaurer une version | Oui | Oui, restaure en nouvelle version | Parité | V1 |
| Voir le code / source | Oui | Oui, onglet source | Parité | V1 |
| Comparer des versions | Partiel | Oui, diff | Différencié | V1 |
| Publication d'une version | Oui | Oui, snapshot ou live | Parité | V1 |
| Version publiée distincte du brouillon | Oui, selon type | Oui | Parité | V1 |
| Version nommée / checkpoint | Partiel | Oui | Différencié | V1 |
| Bonne gestion des conflits multi-agents | Partielle | Oui, version optimiste + conflit visible | Différencié | V1 |

### 3.5 Collaboration

| Capacité | Référence | Home Artifact | Statut | Version |
|---|---|---|---|---|
| Édition temps réel | Oui | Oui | Parité | V1 |
| Présence | Oui | Oui | Parité | V1 |
| Commentaires | Oui | Oui | Parité | V1 |
| Mentions | Oui | Oui | Parité | V1 |
| Résolution de commentaires | Oui | Oui | Parité | V1 |
| Commentaires de l'agent | Oui | Oui | Parité | V1.1 |
| Réponse de l'agent aux commentaires | Oui | Oui | Parité | V1.1 |
| Rôles Viewer/Commenter/Contributor/Editor | Oui | Oui | Parité | V1 |
| Invitations email | Oui | Oui | Parité | V1 |
| Groupes | Oui, Enterprise | Oui | Parité | V1.2 |
| Notifications | Oui | Oui | Parité | V1 |
| Digest | Partiel | Oui | Différencié | V1.1 |
| Suivi d'un collaborateur | Oui, whiteboards | Oui | Parité | V1.1 |
| Activité de visualisation | Oui, option | Oui | Parité | V1.2 |
| Achievements / profils | Oui | Différé | Différé | V2 |

### 3.6 Partage et publication

| Capacité | Référence | Home Artifact | Statut | Version |
|---|---|---|---|---|
| Privé par défaut | Oui | Oui | Parité | V1 |
| Lien public | Oui | Oui | Parité | V1 |
| Lien sans compte | Oui, la plupart | Oui | Parité | V1 |
| IA/connecteurs sur lien public | Oui, avec compte et consentement | Oui, si activé par l'auteur et si le spectateur est connecté | Parité | V1.1 |
| Lien organisation | Oui | Oui | Parité | V1 |
| Groupes | Oui | Oui | Parité | V1.2 |
| Invitations email | Oui | Oui | Parité | V1 |
| Invitation externe limitée | Oui | Oui, 50 par défaut | Parité | V1 |
| Lien vivant / figé | Oui | Oui | Parité | V1 |
| Révocation | Oui | Oui | Parité | V1 |
| Embed | Oui | Oui | Parité | V1 |
| Domaines d'embed autorisés | Oui | Oui | Parité | V1 |
| Non-publication | Oui | Oui | Parité | V1 |
| Duplication d'un artefact public | Oui | Oui, contrôlable | Parité | V1 |
| « Basé sur » | Oui | Oui | Parité | V1 |
| Explore public | Oui | Non, hors périmètre par décision produit | Hors périmètre | — |
| Explore organisationnel | Oui | Découvrir interne au workspace | Parité | V1.1 |
| Curation / feature | Oui | Oui | Parité | V1.1 |
| Signalement | Oui | Oui | Parité | V1.1 |
| Indexation moteurs | Non par défaut | `noindex` par défaut | Parité | V1 |
| Profil public | Oui | Non, aucun profil public d'artefacts | Hors périmètre | — |
| Domaine personnalisé | Non | Optionnel | Différencié | V2 |

### 3.7 Données et runtime

| Capacité | Référence | Home Artifact | Statut | Version |
|---|---|---|---|---|
| Code sandboxé | Oui | Oui, iframe multi-origine | Parité | V1 |
| Pas de backend | Oui | Oui | Parité | V1 |
| CSP | Oui | Oui, plus stricte | Parité | V1 |
| Stockage personnel | Oui | Oui | Parité | V1 |
| Stockage partagé | Oui | Oui | Parité | V1 |
| Quotas | Oui | Oui, configurables | Parité | V1 |
| Uploads | Oui | Oui | Parité | V1 |
| Fichiers téléchargeables | Oui | Oui | Parité | V1 |
| Connecteurs | Oui | Oui, MCP génériques | Parité | V1.1 |
| Identité du spectateur | Oui | Oui | Parité | V1.1 |
| Consentement outil par outil | Oui | Oui | Parité | V1.1 |
| Live sharing | Oui, bêta | Oui, opt-in | Parité | V1.2 |
| IA dans l'artefact | Oui | Oui, capacité médiée sans console, via connecteur MCP d'IA | Parité | V1.1 |
| Quota IA du spectateur | Oui | Oui | Parité | V1.1 |
| Clés API auteur | Non | Non | Parité | V1 |
| Accès fichiers locaux | Oui, apps desktop | Hors périmètre web | Différé | V2 |
| Applications natives | Oui, bêta | PWA/wrapper | Différé | V2 |

### 3.8 Exports et imports

| Capacité | Référence | Home Artifact | Statut | Version |
|---|---|---|---|---|
| HTML | Oui | Oui | Parité | V1 |
| Markdown | Oui | Oui | Parité | V1 |
| PDF | Oui | Oui | Parité | V1 |
| DOCX | Oui | Oui | Parité | V1 |
| PPTX | Oui | Oui | Parité | V1 |
| XLSX / CSV | Oui | Oui | Parité | V1.1 |
| PNG | Oui | Oui | Parité | V1.1 |
| ZIP | Oui | Oui | Parité | V1 |
| MP4 | Oui, Motion | Non, Motion exclu | Hors périmètre | — |
| JSON canonique | Non exposé | Oui | Différencié | V1 |
| Google Docs/Slides | Oui | Optionnel via connecteur | Différé | V1.2 |
| Envoi vers outils tiers | Oui | Optionnel via connecteurs | Différé | V1.2 |
| Import DOCX/PPTX/XLSX | Partiel | V1.1 | Parité | V1.1 |
| Export de workspace | Partiel | Oui | Différencié | V1.2 |

### 3.9 Administration

| Capacité | Référence | Home Artifact | Statut | Version |
|---|---|---|---|---|
| Activer/désactiver les artefacts | Oui | Oui | Parité | V1 |
| Activer les templates | Oui | Oui | Parité | V1 |
| Partage externe | Oui | Oui | Parité | V1 |
| Invitations externes | Oui | Oui | Parité | V1 |
| Rôles personnalisés | Oui, Enterprise | Oui | Parité | V1.2 |
| Groupes | Oui | Oui | Parité | V1.2 |
| Rétention | Oui | Oui | Parité | V1.2 |
| Audit | Oui | Oui | Parité | V1 |
| API de conformité | Oui, Enterprise | Oui | Parité | V1.2 |
| CMEK | Oui | Optionnel KMS | Parité | V1.2 |
| ZDR | Oui | Auto-hébergé, contrôle opérateur | Équivalent | V1 |
| HIPAA | Oui, configuration dédiée | Non revendiqué | Hors périmètre | — |
| SSO | Oui | OIDC/SAML | Parité | V1.1/V1.2 |
| SCIM | Oui | Oui | Parité | V1.2 |
| Analytics | Oui | Oui | Parité | V1.2 |
| Marque blanche | Partiel | Oui | Différencié | V1.2 |
| Support access | Oui | Break-glass | Parité | V1.2 |

### 3.10 Claude Code et agents

| Capacité | Référence | Home Artifact | Statut | Version |
|---|---|---|---|---|
| Publier depuis un agent de code | Oui | Oui, MCP | Parité | V1 |
| URL stable et mise à jour | Oui | Oui | Parité | V1 |
| Lire le source | Oui | Oui, ressource MCP | Parité | V1 |
| Commenter | Oui | Oui | Parité | V1 |
| Répondre aux commentaires | Oui | Oui | Parité | V1.1 |
| Éditeurs multiples | Oui | Oui | Parité | V1 |
| Conflit de version | Oui | Oui | Parité | V1 |
| Connecteurs live | Oui | Oui | Parité | V1.1 |
| Téléchargements | Oui | Oui | Parité | V1 |
| Connexion à plusieurs agents | Non, Claude uniquement | Oui | Différencié | V1 |
| Fallback API/CLI | Non | Oui | Différencié | V1 |
| Hosts sans MCP Apps | N/A | Lien + carte | Équivalent | V1.1 |

### 3.11 Fonctions mineures ou différées

| Capacité | Référence | Décision | Raison |
|---|---|---|---|
| Templates juridiques | Oui | V2, templates génériques en V1 | Contenu spécifique à un métier, à valider juridiquement. |
| Recommandations personnalisées du découvrir interne | Oui, optionnel | V2, jamais public | Nécessite un moteur de classement et une politique de données. |
| Labels/catégories générés | Oui | Catégories manuelles V1.1, labels IA V2 | Valeur secondaire, coût IA. |
| Profils publics | Oui | Hors périmètre | Décision produit : aucun annuaire ni profil public d'artefacts. |
| Achievements | Oui | V2 | Gamification non prioritaire. |
| Widgets d'écran d'accueil | Oui, mobile | Hors périmètre | Dépendance OS mobile native. |
| Applications natives avec accès système | Oui, bêta desktop | V2 | Surface de sécurité et coût de distribution. |
| Templates et plugins d'organisation | Oui | V1.1/V2 | Modèle de distribution à définir. |
| Intégration Google Docs/Slides | Oui | V1.2 via connecteur | Dépendance à un fournisseur externe. |
| Claude for Teachers / éducation | Oui | Hors périmètre | Offre et conformité distinctes. |
| Claude in Chrome | Oui | Hors périmètre | Produit navigateur distinct. |

---

## 4. Scorecard de parité

### 4.1 Par domaine

| Domaine | Poids | V1 | V1.1 | V1.2/V2 | Commentaire |
|---|---:|---:|---:|---:|---|
| Création | 10 | 70 % | 20 % | 10 % | Les agents externes décident de la création. |
| Types/éditeurs | 20 | 60 % | 30 % | 10 % | Docs/Slides en V1, Sheets/Data/Whiteboards en V1.1 ; Design/Motion/Design systems exclus. |
| Édition | 15 | 80 % | 20 % | 0 % | Le cœur est couvert. |
| Collaboration | 15 | 60 % | 30 % | 10 % | Groupes et profils plus tard. |
| Partage | 15 | 80 % | 15 % | 5 % | Le partage par lien est couvert ; l'annuaire public est exclu. |
| Données/runtime | 10 | 70 % | 25 % | 5 % | Connecteurs/IA en V1.1. |
| Exports | 5 | 60 % | 30 % | 10 % | Google/Office import en V1.1/V1.2. |
| Administration | 10 | 50 % | 30 % | 20 % | Enterprise en V1.2. |
| Total pondéré | 100 | **≈ 68 %** | **≈ 26 %** | **≈ 6 %** | La V1 couvre le cœur ; la V1.1 complète les éditeurs. |

**Lecture :** ces pourcentages sont des estimations pondérées destinées à la planification, pas une mesure de qualité. La V1 n'est pas une parité 100 % au jour 1 : c'est une **parité cœur** crédible. La V1.1 atteint une parité fonctionnelle large. La V1.2 couvre l'entreprise. La V2 dépasse la référence sur l'universalité et l'extension.

### 4.2 Écarts assumés

| Écart | Pourquoi | Impact | Réponse |
|---|---|---|---|
| Pas de modèle Claude | Le produit est agent-agnostique | Qualité variable selon l'agent | Agents MCP externes + guides et prompts |
| Pas de Claude Code | Le produit est un serveur MCP | Pas de session locale | MCP + CLI + API |
| Pas d'app mobile native | Coût et priorité | Expérience mobile moins riche | PWA + web responsive |
| Pas d'app desktop native en V1 | Coût | Pas d'accès fichiers local | V2 |
| Pas de Google Docs/Slides en V1 | Dépendance externe | Export moins direct | Connecteur en V1.2 |
| Design/Motion/Design Systems exclus | Décision de périmètre | Pas de canvas design, d'animations ni de design systems | Assumé ; réévaluation ultérieure possible |
| Pas de profils publics | Décision produit | Découverte publique limitée | Assumé |
| Pas de HIPAA | Audit et cadre | Secteur santé exclu | V2/partenaire |
| Pas de widgets mobiles | Hors périmètre | N/A | Non prévu |

---

## 5. Ce qui doit être vrai pour dire « 1:1 »

La parité ne sera crédible que si les **parcours critiques** sont couverts, pas seulement les fonctionnalités.

### 5.1 Parcours de création

- un agent peut créer un artefact sans interface ;
- un humain peut créer depuis un template ;
- un humain peut reprendre un artefact existant ;
- un agent peut le modifier sans casser le travail humain ;
- le résultat est visible dans une interface adaptée ;
- l'artefact est retrouvable, versionné et partageable.

### 5.2 Parcours de collaboration

- plusieurs humains éditent en même temps ;
- un agent peut travailler sur une sélection ou un commentaire ;
- les contributions sont attribuées ;
- les conflits sont visibles et récupérables ;
- un rôle ne peut pas faire plus que ce qu'il devrait.

### 5.3 Parcours de partage

- privé par défaut ;
- invitation par email ;
- lien public sans compte ;
- embed avec domaines autorisés ;
- révocation ;
- duplication ;
- découvrir interne au workspace, sans annuaire public.

### 5.4 Parcours de confiance

- le code d'un artefact ne peut pas voler une session ;
- un spectateur utilise ses propres données/connecteurs/IA ;
- un admin peut auditer, restreindre, supprimer ;
- une sauvegarde restaure l'ensemble ;
- une instance peut vivre sans Internet.

### 5.5 Parcours d'export

- chaque type a un export lisible ;
- les formats bureautiques sont acceptables ;
- les données sont exportables ;
- le workspace est exportable.

---

## 6. Risques de « faux 1:1 »

| Risque | Description | Mitigation |
|---|---|---|
| **Parité de façade** | Reproduire les boutons sans les garanties (ACL, audit, conflits). | Tests de parcours et de sécurité, pas seulement captures d'écran. |
| **Qualité des éditeurs** | Docs/Slides/Sheets sont difficiles à égaler. | Réutiliser des briques matures, prioriser, mesurer la satisfaction. |
| **Détection automatique** | Un agent externe ne sait pas quand créer un artefact. | Prompts, descriptions d'outils et guides par host MCP. |
| **Connecteurs** | Tous les connecteurs Claude ne sont pas disponibles. | MCP génériques, fallback, documentation. |
| **Formats** | Les exports Office ne sont pas fidèles à 100 %. | Tests de fidélité, avertissements, format ouvert. |
| **Performance** | Les éditeurs collaboratifs peuvent être lents. | Budgets, tests de charge, CRDT, workers. |
| **Sécurité** | Un clone rapide peut négliger le sandbox. | Tests d'attaque, revue, bug bounty. |
| **Administration** | Les fonctions entreprise sont souvent oubliées. | Les inclure dès la conception, même si livrées en V1.2. |
| **Mobilité** | Le mobile est souvent une version dégradée. | Prioriser consultation et édition de base. |
| **Marque** | Utiliser « Claude » ou imiter l'UI crée un risque juridique. | Identité propre, référence nominative, revue juridique. |

---

## 7. Priorisation de la parité

### 7.1 V1 — Le socle crédible

Doit être présent au lancement :

- comptes, workspaces, rôles ;
- HTML/Markdown/Docs/Slides ;
- MCP create/read/update/list ;
- versions et conflits ;
- commentaires et présence ;
- partage privé, invitation, lien public, embed ;
- exports HTML/MD/PDF/DOCX/PPTX ;
- viewer public isolé ;
- admin de base ;
- self-hosting Compose/Helm ;
- audit ;
- tests de sécurité.

### 7.2 V1.1 — La parité large

- Sheets, Data, Whiteboards ;
- connecteurs MCP ;
- IA dans les artefacts ;
- Découvrir interne ;
- imports Office ;
- MCP Apps ;
- notifications avancées ;
- rôles de groupe ;
- mobile enrichi.

### 7.3 V1.2 — L'entreprise

- SAML, SCIM ;
- rôles personnalisés ;
- rétention ;
- conformité ;
- audit SIEM ;
- CMEK ;
- live sharing ;
- support ;
- marque blanche.

### 7.4 V2 — L'extension

- PWA/desktop avancé ;
- marketplace ;
- fédération ;
- plugins ;
- applications natives ;
- widgets ;
- fonctions expérimentales.

---

## 8. Traçabilité vers la spécification

| Domaine de parité | Sections de la spécification |
|---|---|
| Comptes et identité | 10.1, 14 |
| Workspaces et administration | 10.2, 10.13 |
| Bibliothèque et recherche | 10.3 |
| Cycle de vie | 10.4 |
| Agents et MCP | 10.5, 12, annexe MCP |
| Docs | 10.6.1 |
| Slides | 10.6.2 |
| Sheets | 10.6.4 |
| Whiteboards | 10.6.5 |
| Data | 10.6.6 |
| Design / Motion / Design systems | Hors périmètre |
| Versions | 10.7 |
| Collaboration | 10.8 |
| Partage | 10.9 |
| Runtime, stockage, connecteurs, IA | 10.10 |
| Exports/imports | 10.11 |
| Notifications/audit | 10.12 |
| Mobile/accessibilité | 10.14, 11.11, 16 |
| Sécurité | 14, annexe architecture |
| Self-hosting | 15, annexe architecture |

---

## 9. Décisions de parité

| ID | Décision | Statut |
|---|---|---|
| PAR-01 | La parité est fonctionnelle, pas visuelle. | Acté |
| PAR-02 | Les artefacts de code et les artefacts de template partagent le même modèle. | Acté |
| PAR-03 | Un agent externe peut créer un artefact sans chat. | Acté |
| PAR-04 | Le viewer public est en lecture seule pour les données persistantes ; un spectateur connecté peut utiliser ses propres capacités IA/connecteurs si la publication l'autorise. | Acté |
| PAR-05 | Les données/connecteurs/IA utilisent l'identité du spectateur. | Acté |
| PAR-06 | Docs/Slides en V1 ; Sheets/Data/Whiteboards en V1.1 ; Design, Motion et Design Systems exclus du périmètre actuel. | Validé |
| PAR-07 | Réévaluation de Design/Motion/Design Systems possible plus tard, sans engagement de version. | Acté |
| PAR-08 | Les exports Google sont optionnels. | Acté |
| PAR-09 | Les apps natives sont hors V1. | Acté |
| PAR-10 | La V1 vise une parité cœur, pas 100 % de la matrice. | Acté |
| PAR-11 | Aucune console agent intégrée ; les agents passent uniquement par MCP. | Acté |
| PAR-12 | Aucun Explore public ni annuaire public ; découvrir interne uniquement. | Acté |
| PAR-13 | Licence Apache-2.0 pour tout le dépôt. | Acté |

---

## 10. Références publiques

- Claude Help Center — [*What are artifacts and how do I use them?*](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them) — décembre 2026.
- Claude Help Center — [*Share artifacts*](https://support.claude.com/en/articles/9547008-share-artifacts) — décembre 2026.
- Claude Help Center — [*Artifacts admin guide for Team and Enterprise plans*](https://support.claude.com/en/articles/16994751-artifacts-admin-guide-for-team-and-enterprise-plans) — décembre 2026.
- Claude Help Center — [*Get started with Claude Docs*](https://support.claude.com/en/articles/16923645-get-started-with-claude-docs) — décembre 2026.
- Claude Help Center — [*Get started with Claude Design*](https://support.claude.com/en/articles/14604416-get-started-with-claude-design) — décembre 2026.
- Claude Help Center — [*Get started with Claude Data*](https://support.claude.com/en/articles/17454700-get-started-with-claude-data) — décembre 2026.
- Claude Help Center — [*Get started with Claude Sheets*](https://support.claude.com/en/articles/18324300-get-started-with-claude-sheets) — décembre 2026.
- Claude Help Center — [*Get started with Claude Whiteboards*](https://support.claude.com/en/articles/18324319-get-started-with-claude-whiteboards) — décembre 2026.
- Claude Help Center — [*Get started with Claude Motion*](https://support.claude.com/en/articles/17454997-get-started-with-claude-motion) — octobre 2026.
- Claude Help Center — [*Set up your design system in Claude Design*](https://support.claude.com/en/articles/14604397-set-up-your-design-system-in-claude-design) — décembre 2026.
- Claude Help Center — [*Use Explore to find and make your own artifacts*](https://support.claude.com/en/articles/18944521-use-explore-to-find-and-make-your-own-artifacts) — décembre 2026.
- Claude Help Center — [*Use artifacts with a keyboard or screen reader*](https://support.claude.com/en/articles/17457950-use-artifacts-with-a-keyboard-or-screen-reader) — décembre 2026.
- Claude Code Documentation — [*Share session output as artifacts*](https://code.claude.com/docs/en/artifacts) — 2026.
- Model Context Protocol — [spécification 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28).
- Model Context Protocol — [extension MCP Apps, stable 2026-01-26](https://github.com/modelcontextprotocol/ext-apps/blob/main/specification/2026-01-26/apps.mdx).
- OAuth 2.1, [RFC 8707](https://www.rfc-editor.org/rfc/rfc8707), [RFC 9728](https://www.rfc-editor.org/rfc/rfc9728), [RFC 8414](https://www.rfc-editor.org/rfc/rfc8414), [RFC 9207](https://www.rfc-editor.org/rfc/rfc9207).
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/), [OWASP Top 10](https://owasp.org/www-project-top-ten/).

Les pages Claude Design, Claude Motion et design systems sont citées comme référence d'analyse. Elles ne constituent pas des engagements de livraison dans Home Artifact.

---

## 11. Conclusion

Claude Artifacts n'est plus un simple panneau de code. C'est un système complet de création, collaboration, publication, données, connecteurs et administration. Une parité crédible exige donc bien plus qu'un éditeur HTML : elle exige une identité, un modèle de droits, un versionnement, un runtime isolé, un partage et une gouvernance.

Home Artifact atteint cette parité par une voie différente :

- **MCP** au lieu d'un chat propriétaire ;
- **comptes locaux** au lieu d'un compte fournisseur ;
- **agents et modèles apportés par le client MCP** au lieu d'un modèle imposé ;
- **self-hosting** au lieu d'un SaaS ;
- **formats ouverts** au lieu d'un écosystème fermé.

La V1 couvre le cœur. La V1.1 couvre la largeur des éditeurs et des connecteurs. La V1.2 couvre l'entreprise. La V2 dépasse la référence sur l'universalité et l'extension. C'est un plan réaliste pour un « 1:1 » de capacités, sans imitation stérile.

---

*Fin de l'annexe de parité.*
