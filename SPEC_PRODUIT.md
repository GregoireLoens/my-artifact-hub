# Home Artifact

## Spécification produit complète

**Le système d'artefacts universel, agent-agnostique et entièrement self-hostable**

| Champ | Valeur |
|---|---|
| Version du document | 1.1 |
| Date de référence | 15 décembre 2026 |
| Statut | Spécification de référence — prête pour revue produit, design et architecture |
| Nom du produit | Home Artifact |
| Licence | Apache License 2.0 |
| Périmètre | Produit web complet, serveur MCP, API, comptes, collaboration, administration, déploiement autonome |
| Référence de parité | Claude Artifacts, état public au 15 décembre 2026 |
| Nature de la parité | Parité fonctionnelle et de parcours, avec interface et identité propres. Pas de clone visuel, de copie de code propriétaire ni d'usage des marques d'Anthropic. |

---

## Sommaire

- [0. Guide de lecture](#0-guide-de-lecture)
- [1. Résumé exécutif](#1-résumé-exécutif)
- [2. Analyse du produit de référence](#2-analyse-du-produit-de-référence)
- [3. Vision, mission et principes](#3-vision-mission-et-principes)
- [4. Objectifs, non-objectifs et indicateurs](#4-objectifs-non-objectifs-et-indicateurs)
- [5. Personas et tâches](#5-personas-et-tâches)
- [6. Concepts et glossaire](#6-concepts-et-glossaire)
- [7. Périmètre et niveaux de parité](#7-périmètre-et-niveaux-de-parité)
- [8. Architecture de l'information et surfaces](#8-architecture-de-linformation-et-surfaces)
- [9. Parcours utilisateurs](#9-parcours-utilisateurs)
- [10. Exigences fonctionnelles](#10-exigences-fonctionnelles)
- [11. Spécification d'expérience](#11-spécification-dexpérience)
- [12. Contrat produit MCP](#12-contrat-produit-mcp)
- [13. Architecture produit](#13-architecture-produit)
- [14. Sécurité, vie privée et conformité](#14-sécurité-vie-privée-et-conformité)
- [15. Auto-hébergement et exploitation](#15-auto-hébergement-et-exploitation)
- [16. Exigences non fonctionnelles](#16-exigences-non-fonctionnelles)
- [17. Mesure, analytique et expérimentation](#17-mesure-analytique-et-expérimentation)
- [18. Critères d'acceptation et stratégie de test](#18-critères-dacceptation-et-stratégie-de-test)
- [19. Livraison, équipe et risques](#19-livraison-équipe-et-risques)
- [20. Décisions et questions ouvertes](#20-décisions-et-questions-ouvertes)
- [21. Annexes et références](#21-annexes-et-références)

---

## 0. Guide de lecture

### 0.1 Objet du document

Ce document décrit le produit de bout en bout : problème, vision, utilisateurs, périmètre, parcours, exigences fonctionnelles, expérience, contrat MCP, architecture, sécurité, auto-hébergement, exigences non fonctionnelles, critères d'acceptation et plan de livraison.

Il sert de **source de vérité produit**. Les annexes techniques précisent les contrats qui doivent rester stables pendant l'implémentation :

- [`docs/PARITE_CLAUDE_ARTIFACTS.md`](docs/PARITE_CLAUDE_ARTIFACTS.md) : analyse détaillée de la référence et matrice de parité exhaustive.
- [`docs/SPEC_MCP_ET_API.md`](docs/SPEC_MCP_ET_API.md) : contrat MCP, scopes, outils, ressources, API REST, erreurs, idempotence.
- [`docs/ARCHITECTURE_ET_SECURITE.md`](docs/ARCHITECTURE_ET_SECURITE.md) : architecture logique, modèle de données, runtime des artefacts, menaces, self-hosting et opérations.

En cas de contradiction, l'ordre de priorité est : ce document pour l'intention produit, l'annexe MCP/API pour les contrats d'interface, l'annexe architecture pour les contraintes d'implémentation et de sécurité.

### 0.2 Conventions

| Terme | Signification |
|---|---|
| **DOIT / MUST** | Exigence obligatoire pour la version indiquée. |
| **DEVRAIT / SHOULD** | Exigence fortement recommandée ; une dérogation doit être documentée. |
| **PEUT / MAY** | Option ou amélioration. |
| **V1** | Périmètre de la première version généralement disponible, suffisant pour un usage individuel et équipe. |
| **V1.1 / V1.2** | Extensions planifiées de la parité. |
| **V2** | Éléments avancés, natifs ou expérimentaux. |
| **P0 / P1 / P2** | Priorité produit : indispensable, importante, optionnelle. |
| **Agent** | Tout client MCP ou runtime d'agent autorisé à agir au nom d'un utilisateur ou d'un service. |
| **Artefact** | Objet de travail durable, versionné, rendu et partageable, produit ou modifié par un humain et/ou un agent. |

### 0.3 Note juridique et de conception

La référence à Claude Artifacts est une **référence fonctionnelle nominative**. Le produit ne réutilise ni le code source, ni les ressources graphiques, ni les marques, ni les secrets d'Anthropic. La parité porte sur les capacités et les parcours, pas sur l'apparence exacte. Les noms « Claude », « Anthropic » et les marques associées appartiennent à leurs détenteurs.

### 0.4 Décision de nommage

Le nom produit retenu est **Home Artifact**. Une vérification d'antériorité de marque reste recommandée avant publication commerciale, mais elle ne conditionne pas la présente spécification. Dans le reste du document, « la plateforme » et « Home Artifact » désignent le produit.

Le code, le SDK, le CLI, les schémas et la documentation sont distribués sous **Apache License 2.0**. Les marques, logos et noms commerciaux ne sont pas couverts par cette licence.

---

## 1. Résumé exécutif

### 1.1 Le problème

Les agents produisent désormais des livrables qui ne sont ni de simples messages, ni de simples fichiers : pages interactives, documents vivants, slides, tableaux de bord, feuilles de calcul, tableaux blancs, prototypes, animations. Ces livrables ont besoin d'un endroit pour être :

- **créés** par n'importe quel agent, sans dépendre d'un fournisseur de modèle ;
- **vus et utilisés** dans une interface adaptée, pas dans un terminal ;
- **modifiés** par des humains et des agents, sans écrasement silencieux ;
- **versionnés**, commentés et partagés avec des droits précis ;
- **publiés** en lien privé, organisationnel ou public ;
- **administrés** avec des comptes, des rôles, des quotas, un audit et une politique de rétention ;
- **hébergés** entièrement sur l'infrastructure de l'organisation, y compris en réseau isolé.

Claude Artifacts résout ce problème pour les utilisateurs de Claude. Mais il reste lié à un compte, un modèle, un hébergement et un écosystème propriétaires. Les équipes qui veulent la même expérience avec plusieurs agents, des modèles locaux, des données sensibles ou une souveraineté complète n'ont pas de solution complète.

### 1.2 La solution

**Home Artifact est une couche d'artefacts ouverte, MCP-native et self-hostable.**

Tout agent compatible MCP peut :

1. créer un artefact typé dans un espace de travail ;
2. lire son contenu et son état ;
3. le modifier avec contrôle de version ;
4. publier une version ou un lien vivant ;
5. lire et traiter des commentaires ;
6. déclencher des exports ;
7. afficher l'artefact dans le host MCP via MCP Apps, ou renvoyer un lien.

Les humains disposent d'une interface web complète pour :

- créer depuis un modèle ou importer un fichier ;
- éditer directement le contenu ;
- commenter, mentionner, résoudre ;
- collaborer en temps réel ;
- partager avec des personnes, groupes, organisations ou le public ;
- consulter l'historique, restaurer et dupliquer ;
- gérer les connecteurs, le stockage et l'IA au niveau de chaque artefact ;
- administrer les membres, politiques, quotas, exports et journaux.

L'instance est autonome : comptes, organisations, authentification, base de données, stockage objet, temps réel, publication, MCP, administration et observabilité sont fournis. Aucun appel à un service propriétaire n'est requis pour le fonctionnement de base.

### 1.3 La promesse

> **« Le canevas vivant de tous vos agents. Vos agents créent, votre équipe travaille, votre infrastructure contrôle. »**

Trois piliers :

1. **Universel** — un artefact, plusieurs agents, plusieurs modèles, plusieurs hosts MCP.
2. **Complet** — de la création à la collaboration, de la publication à l'administration.
3. **Souverain** — self-hosted, exportable, sans lock-in et sans télémétrie obligatoire.

### 1.4 Ce qui rend le produit différent

| Claude Artifacts | Home Artifact |
|---|---|
| Création principalement depuis Claude | Création depuis tout agent MCP, l'interface Home Artifact, l'API ou un import |
| Comptes gérés par Anthropic | Comptes, organisations, rôles et fédération gérés par l'instance |
| Modèles Anthropic | Agents et modèles apportés par le client ; capacité IA via connecteur MCP |
| Hébergement Anthropic | Docker Compose, Kubernetes, air-gapped, stockage S3 compatible |
| Connecteurs de l'écosystème Claude | Connecteurs MCP génériques + connecteurs intégrés optionnels |
| Formats et limites du produit hôte | Formats ouverts, quotas configurables, export canonique |
| Partage et Explore propres à Claude | Liens privés/publics, organisations, groupes, embed, découvrir interne sans annuaire public |

### 1.5 Condition de succès

Le produit est considéré comme réussi lorsque :

- un agent quelconque peut créer et partager un artefact utile **sans connaître l'API interne** de Home Artifact ;
- un humain peut reprendre cet artefact, le modifier et le publier sans copier-coller ;
- deux personnes et un agent peuvent travailler sur le même artefact sans perte de données ;
- un administrateur peut prouver qui a créé, vu, modifié et partagé quoi ;
- une organisation peut déployer l'ensemble sur son infrastructure et le sauvegarder/restaurer ;
- un artefact public s'ouvre sans compte, mais ne peut jamais lire les données privées ni usurper l'identité d'un spectateur.

---

## 2. Analyse du produit de référence

### 2.1 Ce qu'est Claude Artifacts en décembre 2026

La référence publique a dépassé le stade du simple panneau de code. Elle réunit aujourd'hui trois générations de fonctionnalités dans une même expérience :

1. **Artifacts historiques de chat** : contenus substantiels et autonomes (HTML, Markdown, SVG, diagrammes, petits outils, code) affichés dans un panneau latéral, avec code source, copie, téléchargement et publication sur un lien public.
2. **Artifacts de template** : documents, slides, design, data, feuilles de calcul, whiteboards et motion, avec éditeurs dédiés, édition directe, commentaires, collaboration et export.
3. **Artifacts vivants de Claude Code** : pages publiées depuis une session de code, mises à jour sur une URL stable, partageables, éditables par des éditeurs, avec appels de connecteurs et commentaires.

La documentation publique décrit notamment :

| Domaine | Capacités de référence |
|---|---|
| Création | Depuis une conversation, un template, Claude Code, mobile ; détection des contenus significatifs et autonomes. |
| Types de la référence | Docs, Slides, Design, Data, Sheets, Whiteboards, Motion, artefacts HTML/Markdown/SVG/code, design systems. |
| Édition | Édition directe, édition par conversation, édition ciblée sur sélection, commentaires envoyés à Claude, annulation et historique. |
| Collaboration | Présence, édition simultanée, commentaires, rôles Viewer/Commenter/Contributor/Editor, invitations. |
| Partage | Privé, lien public non listé, organisation, groupes, invitations email, embed avec domaines autorisés, Explore (référence non reprise). |
| Données | Stockage personnel ou partagé, uploads, quotas, stockage par artefact. |
| Connecteurs | Lecture/écriture via les apps connectées de chaque spectateur, approbation, live sharing pour certains dashboards. |
| IA dans l'artefact | Appels à Claude avec le compte du spectateur, pas de clé API de l'auteur, quotas du spectateur. |
| Export de la référence | DOCX, PDF, Markdown, HTML, TXT, PPTX, XLSX, CSV, PNG, ZIP, MP4, Google Docs/Slides, envoi vers des outils tiers. |
| Administration | Interrupteurs par organisation, templates, partage externe, rétention, rôles personnalisés, audit, API de conformité. |
| Claude Code | Publication d'une page live, mise à jour en place, lecture du source, commentaires, édition partagée, conflits de version. |

### 2.2 Les invariants qui font fonctionner le produit

L'analyse fait ressortir huit invariants. Ils doivent être préservés, même si leur implémentation change.

1. **Le canevas est à côté de la conversation.**
   L'utilisateur ne perd pas le fil : il parle, regarde, corrige et redemande. Le canevas est un objet de travail, pas une pièce jointe.

2. **L'artefact est un objet durable, pas un message.**
   Il a un identifiant, une URL, un propriétaire, une version, des droits et une vie après la conversation.

3. **Le langage naturel et la manipulation directe se complètent.**
   On peut demander « rends le titre plus petit » ou cliquer et redimensionner. Les deux produisent des changements attribués et réversibles.

4. **Le partage est privé par défaut et progressif.**
   Privé, puis invité, puis organisation, puis lien, puis embed. Chaque niveau a un comportement clair et révocable.

5. **Le spectateur agit avec sa propre identité.**
   Les données, les connecteurs et l'IA d'un artefact partagé utilisent les autorisations du spectateur, pas celles de l'auteur. L'auteur ne peut pas prêter ses credentials par accident.

6. **L'artefact peut être vivant.**
   Il se met à jour, se rafraîchit, stocke des données, appelle des connecteurs, affiche la présence d'autres utilisateurs et peut être commenté.

7. **L'administration est une fonctionnalité de premier plan.**
   Sans politiques, audit, rétention, rôles et gestion du départ des collaborateurs, le produit n'est pas adoptable en entreprise.

8. **L'expérience reste simple malgré la puissance.**
   L'utilisateur voit un canevas, un bouton Partager, un bouton Exporter et des commentaires. La complexité technique est cachée derrière des valeurs par défaut sûres.

### 2.3 Les tensions et limites de la référence

La référence est excellente, mais elle est attachée à un écosystème. Les limites qui créent l'opportunité du produit sont :

| Limite | Conséquence | Réponse apportée |
|---|---|---|
| Un seul fournisseur de modèle et de compte | Les équipes multi-agents ou locales ne peuvent pas l'utiliser | MCP + connecteur IA configurable |
| Hébergement fournisseur | Données sensibles, secteurs régulés et réseaux isolés exclus | Déploiement autonome complet |
| Détection et édition dépendantes du chat hôte | Un agent CLI ou un modèle local n'a pas la même expérience | Contrat MCP explicite + interface universelle |
| Types et limites imposés | Impossible d'adapter le rendu, les quotas ou les formats | Registre de types, manifeste et quotas configurables |
| Connecteurs liés à l'écosystème | Intégrations limitées aux partenaires | Connecteurs MCP génériques, avec gouvernance |
| Export souvent orienté sortie | Peu de garanties sur les formats canoniques | Export JSON/HTML/Markdown natif et format ouvert |
| Partage public lié au compte fournisseur | Identité et conformité dépendantes du fournisseur | Comptes locaux, liens anonymes contrôlés, audit local |
| Applications installées et fonctions OS | Dépendance à une plateforme de bureau | PWA et wrapper desktop optionnels en V2 |

### 2.4 Définition de la « parité 1:1 »

Dans ce document, **1:1 signifie une parité de capacités et de parcours**, et non une copie pixel à pixel.

La parité est atteinte lorsqu'un utilisateur peut accomplir les mêmes tâches de bout en bout, avec les mêmes garanties de confiance, sur les surfaces équivalentes :

- créer un artefact depuis un agent ou un template ;
- le voir dans un canevas ;
- l'éditer par langage, édition directe et commentaire ;
- le versionner, l'annuler, le restaurer ;
- collaborer avec des rôles ;
- le partager, l'embarquer, le publier ;
- le rendre vivant avec stockage, connecteurs et IA ;
- l'exporter ;
- l'administrer, l'auditer et le supprimer.

**Ne font pas partie de la parité fonctionnelle :**

- la qualité intrinsèque des modèles d'Anthropic ;
- les offres commerciales, la facturation et les quotas d'Anthropic ;
- l'identité visuelle, les icônes, les textes exacts et la mise en page propriétaire ;
- les fonctions liées à l'écosystème Claude (Claude Desktop, Claude Code, Claude Mobile) ;
- les intégrations propriétaires qui ne peuvent pas être reproduites légalement ou techniquement ;
- l'installation d'artefacts comme applications natives avec accès au système, qui est une capacité de bureau distincte.

### 2.5 Implications produit

Cette analyse impose cinq choix structurants :

1. **MCP d'abord, pas MCP en option.**
   Chaque capacité centrale doit être accessible via MCP sans passer par l'interface web. L'interface web est un client parmi d'autres.

2. **Un modèle d'artefact unifié.**
   Les artefacts de code, les documents, les slides, les feuilles, les boards et les data stories partagent le même cycle de vie, les mêmes droits, le même versionnement et le même partage. Seuls l'éditeur, le rendu et les opérations changent. Design et Motion sont exclus du périmètre actuel.

3. **Un runtime sans backend arbitraire.**
   Le code d'un artefact ne doit jamais recevoir de credentials ni accéder directement au réseau privé. Il passe par un pont de capacités contrôlé, inspectable et révocable.

4. **Une identité de spectateur stricte.**
   L'auteur partage un artefact, pas sa session. Chaque appel de connecteur, d'IA ou de stockage est résolu avec l'identité du spectateur et son consentement.

5. **L'administration comme produit, pas comme console interne.**
   Les politiques, l'audit, la rétention, les quotas, les invitations et la gestion des départs sont des écrans et des API de première classe.

---

## 3. Vision, mission et principes

### 3.1 Vision

Rendre le travail produit avec des agents **aussi durable, collaboratif et partageable qu'un document**, indépendamment du modèle, de l'agent et de l'infrastructure.

### 3.2 Mission

Fournir une couche d'artefacts ouverte qui :

- parle MCP à tous les agents ;
- offre aux humains un canevas simple et puissant ;
- protège les données par une architecture zero-trust ;
- s'installe et s'administre entièrement sur l'infrastructure du client.

### 3.3 Principes produit

1. **L'artefact est la source de vérité.**
   La conversation est un moyen de création, pas le contenant du résultat. Un artefact peut survivre à la suppression de la conversation, à la révocation d'un agent et au changement de modèle.

2. **Tout agent, aucun privilège implicite.**
   Un agent doit être explicitement connecté, autorisé et révocable. Son identité, son client et son modèle sont tracés.

3. **L'humain garde le dernier mot.**
   Les actions destructives, les partages publics, les suppressions et les dépenses IA demandent une confirmation ou une politique explicite.

4. **Privé par défaut, partage explicite.**
   Aucun artefact n'est visible par un autre utilisateur avant une action de partage. Aucun lien public n'est actif par accident.

5. **Sûr pour du code non fiable.**
   Le code d'un artefact est traité comme du contenu hostile potentiel : origine isolée, CSP stricte, aucun cookie, aucun accès direct au réseau, capacités médiées.

6. **Pas de lock-in.**
   Les contenus sont exportables dans des formats ouverts et documentés. Les données sont accessibles via API. L'instance peut être sauvegardée et restaurée sans le fournisseur.

7. **La collaboration est un comportement par défaut, pas un mode.**
   Présence, commentaires, versions et rôles sont disponibles dès qu'un artefact est partagé, sans activer un « mode équipe ».

8. **La complexité est dans l'infrastructure, pas dans le parcours.**
   L'utilisateur voit un canevas, un bouton Partager et un bouton Exporter. Les quotas, sandbox, jetons et politiques sont invisibles tant qu'ils fonctionnent.

### 3.4 Promesses de confiance

| Promesse | Engagement mesurable |
|---|---|
| **Vos données restent chez vous** | Aucun appel sortant obligatoire hors de l'instance, sauf configuration explicite de l'administrateur. |
| **Le partage est révocable** | La révocation d'un accès ou d'un lien prend effet en moins de 60 secondes pour les nouvelles requêtes. |
| **Les droits sont vérifiés côté serveur** | Chaque requête, y compris MCP et temps réel, est autorisée côté serveur. L'interface ne fait pas foi. |
| **Les modifications sont attribuées** | Chaque version et chaque édition indique l'acteur, le client, le modèle éventuel et l'horodatage. |
| **Les artefacts sont isolés** | Un artefact ne peut pas lire les cookies, le DOM parent, le stockage d'un autre artefact ou les données d'un autre tenant. |
| **L'export ne piège pas** | Chaque type possède au moins un export ouvert et documenté. |

---

## 4. Objectifs, non-objectifs et indicateurs

### 4.1 Objectifs produit

| ID | Objectif | Résultat attendu |
|---|---|---|
| OBJ-01 | Offrir une création d'artefacts universelle | Un utilisateur peut connecter au moins trois agents MCP différents et créer des artefacts avec chacun. |
| OBJ-02 | Atteindre la parité de parcours avec Claude Artifacts | Tous les parcours P0 de la matrice de parité sont couverts en V1. |
| OBJ-03 | Rendre la collaboration réelle | Deux humains et un agent peuvent coéditer un artefact sans conflit destructif. |
| OBJ-04 | Donner le contrôle au spectateur | Les connecteurs, l'IA et les données d'un artefact partagé utilisent l'identité du spectateur. |
| OBJ-05 | Être réellement self-hostable | Installation en une commande pour un environnement de test, documentation complète pour la production et l'air-gapped. |
| OBJ-06 | Être administrable | Un administrateur peut gérer les membres, politiques, quotas, rétention, partage externe et audit sans accéder au code. |
| OBJ-07 | Être accessible | Les parcours principaux sont utilisables au clavier et avec un lecteur d'écran, conformément à WCAG 2.2 AA. |
| OBJ-08 | Ne pas dépendre d'un fournisseur | Le produit fonctionne avec un connecteur IA local, sans connexion Internet sortante. |

### 4.2 Non-objectifs

Le produit **n'est pas** :

- un fournisseur de modèles ou un concurrent direct de Claude, ChatGPT ou Gemini ;
- un framework d'agents ou un orchestrateur de workflows ;
- un éditeur de code complet ou un IDE ;
- un clone de Figma, Excel ou Google Docs à parité de fonctions avancées ;
- un CMS généraliste ou un constructeur de sites multi-pages avec backend ;
- un réseau social public par défaut ;
- une plateforme d'hébergement d'applications arbitraires avec serveur ;
- un outil de facturation ou de gestion commerciale ;
- un système de stockage de fichiers généraliste sans lien avec un artefact.

### 4.3 Indicateurs de succès

**Étoile polaire :** nombre d'artefacts actifs par semaine ayant eu au moins **deux interactions distinctes** (vue, édition, commentaire, partage ou exécution par un agent) au cours des 28 derniers jours.

**Indicateurs d'adoption :**

| Indicateur | Cible à 6 mois après GA |
|---|---|
| Utilisateurs ayant créé un artefact | ≥ 40 % des utilisateurs actifs |
| Agents connectés par utilisateur actif | ≥ 1,5 en moyenne |
| Artefacts partagés | ≥ 25 % des artefacts créés |
| Artefacts avec au moins un commentaire | ≥ 10 % des artefacts partagés |
| Rétention W4 des créateurs | ≥ 35 % |
| Instances auto-hébergées actives | ≥ 100 |

**Indicateurs de qualité :**

| Indicateur | Cible |
|---|---|
| Incidents de fuite de données entre tenants | 0 |
| Évasions de sandbox connues | 0 |
| Latence p95 d'ouverture d'un artefact | < 1,5 s |
| Latence p95 d'une sauvegarde | < 500 ms |
| Taux de conflits d'édition non résolus | < 0,1 % des sessions |
| Disponibilité mensuelle (déploiement HA) | ≥ 99,9 % |
| Accessibilité des parcours P0 | 0 violation critique WCAG 2.2 AA |

**Garde-fous :**

- aucune télémétrie sortante sans consentement ;
- aucun contenu public par défaut ;
- aucun secret d'agent ou de connecteur visible dans le code d'un artefact ;
- aucune suppression physique immédiate sans période de récupération configurable.

---

## 5. Personas et tâches

### 5.1 Personas principaux

| Persona | Contexte | Tâches clés | Douleurs actuelles | Succès |
|---|---|---|---|---|
| **Maya, knowledge worker** | Utilise Claude/ChatGPT pour produire des analyses | Créer un doc ou un dashboard, le partager, le mettre à jour | Copier-coller entre chat, fichiers et email | Un artefact unique, vivant, partageable, sans changement d'outil |
| **Sam, développeur et utilisateur d'agents** | Utilise Claude Code, Cursor, OpenCode, un agent maison | Faire publier un dashboard, une doc ou un prototype par un agent | Chaque agent a son propre format de sortie | Un serveur MCP unique, des artefacts adressables |
| **Nora, cheffe de projet** | Coordonne une équipe | Commenter, assigner, suivre les versions, inviter des prestataires | Documents dispersés, commentaires perdus | Collaboration en temps réel, rôles clairs, historique |
| **Alex, designer/prototype** | Produit des maquettes et des prototypes web | Créer un prototype HTML, une présentation, exporter vers les outils | Aller-retour entre chat, Figma et code | Prototypes HTML et slides intégrés, sans éditeur Design dédié |
| **Priya, administratrice IT** | Gère une instance self-hosted | Comptes, SSO, politiques, audit, sauvegardes, quotas | Outils SaaS impossibles à conformer | Contrôle total, déploiement reproductible, journaux exploitables |
| **Jonas, RSSI / conformité** | Doit prouver la maîtrise des données | Auditer les accès, supprimer, exporter, isoler | Opacité des fournisseurs, absence de résidence | Audit immuable, rétention, suppression vérifiable |
| **Lina, spectatrice externe** | Reçoit un lien public | Voir, utiliser, parfois dupliquer | Doit créer un compte pour un simple lien | Consultation immédiate, interaction claire, aucune fuite |
| **L'agent lui-même** | Client MCP sans interface | Découvrir les outils, créer, lire, modifier, commenter | Outils ambigus, conflits, absence de contexte | Contrat stable, erreurs actionnables, idempotence |

### 5.2 Tâches à accomplir (Jobs To Be Done)

| ID | Quand… | Je veux… | Afin de… |
|---|---|---|---|
| JTBD-01 | un agent produit un résultat substantiel | qu'il le publie dans un artefact durable | le retrouver, l'éditer et le partager plus tard |
| JTBD-02 | je reçois un artefact | l'ouvrir immédiatement sans installer un logiciel | évaluer le travail et réagir |
| JTBD-03 | je veux changer un détail | le demander à un agent ou l'éditer directement | ne pas tout réécrire |
| JTBD-04 | plusieurs personnes travaillent ensemble | voir leurs curseurs, commentaires et changements | éviter les versions concurrentes |
| JTBD-05 | je partage un travail | choisir précisément qui peut voir, commenter, contribuer ou éditer | protéger les données sensibles |
| JTBD-06 | un artefact dépend de mes outils | l'autoriser à utiliser mes propres connexions | garder le contrôle de mes accès |
| JTBD-07 | un artefact utilise l'IA | que l'usage soit décompté de mon quota et consenti par moi | ne pas payer ni exposer les clés de l'auteur |
| JTBD-08 | je dois partir ou révoquer quelqu'un | retirer l'accès et transférer les artefacts | ne pas perdre le travail de l'équipe |
| JTBD-09 | je dois migrer | exporter dans un format lisible et réimportable | éviter le lock-in |
| JTBD-10 | je dois héberger le produit | installer, sauvegarder, restaurer et superviser sans le fournisseur | respecter mes contraintes de souveraineté |

### 5.3 Cas d'usage prioritaires

1. **Dashboard de projet** produit par un agent depuis un dépôt Git, mis à jour à chaque ouverture, partagé à l'équipe.
2. **Document de spécification** coédité par un humain et un agent, commenté par les parties prenantes, exporté en DOCX/PDF.
3. **Présentation** générée depuis des notes, éditée slide par slide, présentée en ligne.
4. **Prototype d'interface** produit par un agent de code, commenté par le design, exporté en HTML/ZIP.
5. **Suivi partagé** avec stockage de données, où les viewers lisent et les contributors modifient les données.
6. **Tableau de bord de données** avec requêtes visibles, rafraîchissement et connexion propre à chaque spectateur.
7. **Document public** partagé par lien, consultable sans compte, avec duplication contrôlée.
8. **Artefact d'équipe** avec invités externes, rôles, expiration et révocation.
9. **Bibliothèque d'entreprise** de templates de documents, slides et tableaux de bord.
10. **Instance air-gapped** avec modèle local, connecteurs internes et aucun egress.

---

## 6. Concepts et glossaire

### 6.1 Définition d'un artefact

Un **artefact** est un objet de travail numérique :

- **durable** : il possède un identifiant stable et une URL ;
- **autonome** : il se comprend sans le message ou la conversation qui l'a produit ;
- **substantiel** : il justifie d'être rouvert, édité ou partagé ;
- **versionné** : chaque changement important est historisé ;
- **rendu** : il possède un mode d'affichage adapté à son type ;
- **partageable** : il possède un modèle de droits ;
- **attribuable** : chaque contribution est tracée ;
- **exportable** : il peut quitter la plateforme.

### 6.2 Artefact, fichier, page, conversation

| Objet | Définition | Relation à l'artefact |
|---|---|---|
| **Fichier** | Blob nommé (image, PDF, CSV) | Peut être une source, une pièce jointe ou un export. N'est pas un artefact à lui seul. |
| **Page publiée** | Vue web d'un artefact | Représentation d'un artefact, pas l'artefact lui-même. |
| **Conversation** | Fil de messages entre un ou plusieurs acteurs | Contexte de création ou d'édition. Peut être liée, mais n'est pas nécessaire à l'existence de l'artefact. |
| **Version** | Snapshot canonique du contenu à un instant donné | État immuable d'un artefact. |
| **Template** | Modèle de départ versionné | Produit un nouvel artefact, avec son propre identifiant. |
| **Publication** | Configuration de partage d'une version ou d'un flux | Rend un artefact accessible selon une audience et un rôle. |

### 6.3 Types d'artefacts

| Type | Identifiant technique | Contenu canonique | Éditeur | Rendu principal | Export minimal |
|---|---|---|---|---|---|
| Code/HTML | `html` | Bundle de fichiers statiques | Monaco + preview | Iframe isolée | HTML/ZIP |
| Markdown | `markdown` | Texte Markdown + assets | Éditeur riche/Markdown | Document | MD/HTML/PDF |
| Document | `doc` | JSON de document structuré | Éditeur de texte riche | Document paginé | DOCX/PDF/MD |
| Slides | `slides` | JSON de présentation | Éditeur de slides | Présentation | PPTX/PDF |
| Feuille | `sheet` | JSON de classeur | Grille | Tableur | XLSX/CSV |
| Whiteboard | `whiteboard` | JSON de board | Canvas infini | Board | PNG/JSON |
| Data | `data` | JSON de dashboard + requêtes | Éditeur de dashboard | Dashboard | PDF/PNG/JSON |
| Objet générique | `bundle` | Manifest + fichiers | Éditeur de fichiers | Selon manifest | ZIP |

**Règle d'extensibilité :** un type non reconnu peut être stocké et affiché comme `bundle` ou via un renderer tiers approuvé. Il conserve les mêmes droits, versions et partages.

### 6.4 Cycle de vie

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Private: sauvegarde initiale
    Private --> Shared: invitation / organisation
    Private --> LinkShared: lien actif
    Shared --> LinkShared: lien actif
    Private --> PublishedSnapshot: publication immuable
    Shared --> PublishedSnapshot
    LinkShared --> Revoked: révocation
    PublishedSnapshot --> Revoked: dépublication
    Private --> Archived: archivage
    Shared --> Archived
    Revoked --> Archived
    Archived --> Trash: suppression
    Trash --> [*]: purge définitive
```

Le statut de partage et le statut de contenu sont **orthogonaux** :

- `draft` : travail en cours, non publiable ;
- `active` : artefact courant ;
- `archived` : conservé, retiré des listes actives ;
- `trashed` : corbeille, restaurable pendant la période configurée ;
- `purged` : supprimé définitivement.

### 6.5 Version et publication

- **Version** : snapshot complet, immuable, identifié par un numéro monotone et un hash.
- **Version courante** : version de travail affichée par défaut.
- **Version publiée** : version associée à un lien ou à une publication.
- **Publication vivante** : le lien pointe toujours vers la version courante.
- **Publication figée** : le lien pointe vers une version précise, même si le brouillon continue d'évoluer.
- **Restauration** : crée une nouvelle version à partir d'une version antérieure ; ne réécrit pas l'historique.

### 6.6 Espaces, organisations et rôles

| Concept | Définition |
|---|---|
| **Instance** | Déploiement autonome du produit, administré par un ou plusieurs administrateurs d'instance. |
| **Administrateur d'instance** | Rôle global de déploiement : santé, mises à jour, workspaces, politiques globales. N'accède pas au contenu privé par défaut. |
| **Organisation / workspace** | Tenant principal : membres, politiques, quotas, connecteurs, artefacts. |
| **Espace personnel** | Workspace automatique d'un utilisateur, non partageable avec d'autres membres. |
| **Dossier** | Organisation hiérarchique facultative d'artefacts au sein d'un workspace. |
| **Groupe** | Ensemble de membres utilisé pour le partage et les politiques. |
| **Membre** | Utilisateur rattaché à un workspace. |
| **Invité** | Utilisateur externe autorisé sur un artefact ou un dossier. |
| **Service account** | Identité non humaine pour l'automatisation, avec scopes et quotas. |
| **Agent connection** | Autorisation OAuth accordée à un client MCP pour agir au nom d'un utilisateur. |

### 6.7 Rôles d'artefact

| Rôle | Voir | Commenter | Modifier les données | Modifier le contenu | Partager | Supprimer / transférer |
|---|---:|---:|---:|---:|---:|---:|
| Viewer | Oui | Non | Non | Non | Non | Non |
| Commenter | Oui | Oui | Non | Non | Non | Non |
| Contributor | Oui | Oui | Oui | Non | Non | Non |
| Editor | Oui | Oui | Oui | Oui | Oui (selon politique) | Non |
| Owner | Oui | Oui | Oui | Oui | Oui | Oui |

**Notes :**

- Le rôle `Contributor` n'a de sens que pour les artefacts avec stockage de données. Il peut lire et modifier les données partagées, mais pas le code ou le contenu.
- Un utilisateur sans la capacité « Créer des artefacts » peut quand même être Contributor sur un artefact partagé.
- Les administrateurs de workspace ne deviennent pas automatiquement Owner. Ils disposent de pouvoirs de gouvernance (arrêt du partage, suppression, transfert) selon politique, avec audit.

### 6.8 Capacités d'artefact

Les artefacts déclarent leurs besoins dans un manifeste :

| Capacité | Exemple | Consentement |
|---|---|---|
| `network` | Charger une police ou appeler une API publique | Approbation de l'éditeur ; domaine autorisé par l'admin ; avertissement au spectateur. |
| `storage.personal` | Journal privé | Consentement au premier usage ; isolation par spectateur. |
| `storage.shared` | Classement d'équipe | Consentement et avertissement explicite. |
| `connectors` | Lire un calendrier, poster dans Slack | Autorisation par spectateur, outil par outil. |
| `ai` | Générer du texte, résumer | Consentement et quota du spectateur. |
| `downloads` | Exporter un CSV/PNG généré | Rôle Commenter minimum selon politique. |
| `clipboard.write` | Copier un résultat | Autorisation navigateur. |
| `open-link` | Ouvrir une URL externe | Validation et affichage de l'URL. |

---

## 7. Périmètre et niveaux de parité

### 7.1 Découpage de livraison

| Version | Objectif | Contenu principal |
|---|---|---|
| **V1 — Socle et parité cœur** | Rendre le produit utilisable en équipe | Comptes, workspaces, rôles, artefacts HTML/Markdown/Doc/Slides, MCP complet, interface agent exclusivement MCP, versions, commentaires, partage, liens, embed, export, admin de base, self-hosting Compose et Helm. |
| **V1.1 — Collaboration avancée** | Rendre le travail d'équipe fluide | Sheets, data, whiteboards, présence avancée, notifications, Découvrir interne, imports/exports étendus. |
| **V1.2 — Entreprise** | Rendre l'achat possible en environnement exigeant | SSO/SAML, SCIM, rôles personnalisés, audit étendu, rétention, conformité, live sharing, quotas avancés, support air-gapped validé. |
| **V2 — Extension** | Dépasser la référence | Applications desktop/PWA avancées, marketplace de templates, fédération d'instances, plugins d'éditeurs, agents autonomes planifiés. |

### 7.2 Matrice de parité synthétique

La matrice détaillée se trouve dans [`docs/PARITE_CLAUDE_ARTIFACTS.md`](docs/PARITE_CLAUDE_ARTIFACTS.md).

| Domaine | Parité référence | Home Artifact | Version |
|---|---|---|---|
| Artefact de code dans un panneau | Oui | Canevas unifié, iframe isolée, code, preview, versions | V1 |
| Détection automatique du contenu significatif | Oui, côté modèle | Prompts et descriptions d'outils MCP ; chaque agent externe décide | V1 |
| Docs | Oui | Éditeur riche collaboratif, commentaires, export | V1 |
| Slides | Oui | Éditeur, présentation, export PPTX/PDF | V1 |
| Data | Oui | Dashboards, requêtes, refresh, sources | V1.1 |
| Sheets | Oui, bêta | Classeur, formules, collaboration | V1.1 |
| Whiteboards | Oui, bêta | Board infini, collaboration, conversion | V1.1 |
| Design | Oui | Exclu du périmètre actuel | — |
| Motion | Oui, bêta | Exclu du périmètre actuel | — |
| Design systems | Oui | Exclu du périmètre actuel | — |
| Édition directe | Oui | Éditeurs Docs/Slides/Sheets/Whiteboards | V1/V1.1 |
| Édition par sélection / commentaire | Oui | Sélection + « Demander à l'agent » | V1 |
| Collaborateurs temps réel | Oui | CRDT, présence, curseurs | V1 |
| Commentaires | Oui | Fils, mentions, résolution, envoi à l'agent | V1 |
| Rôles Viewer/Commenter/Contributor/Editor | Oui | Identiques, avec politiques | V1 |
| Invitations email | Oui | Locales, expiration, limites configurables | V1 |
| Liens publics | Oui | Anonymes, révocables, versionnés ou vivants | V1 |
| Embed | Oui | Domaines autorisés, CSP | V1 |
| Explore | Oui | Découvrir interne uniquement ; aucun annuaire public | V1.1 |
| Duplication / remix | Oui | Copie de contenu, données optionnelles, attribution | V1 |
| Stockage d'artefact | Oui | Personnel/partagé, quotas, fichiers | V1 |
| Connecteurs | Oui | MCP génériques, consentement par spectateur | V1.1 |
| IA dans l'artefact | Oui | Connecteur MCP d'IA, identité du spectateur, quotas | V1.1 |
| Live data / refresh | Oui | Requêtes contrôlées, cache, fallback | V1.1 |
| Exports | Oui | Formats ouverts + Office/PDF/PNG, sans Motion | V1/V1.1 |
| Claude Code live publish | Équivalent | MCP create/update + URL stable + watch | V1 |
| Administration | Oui | Politiques, rôles, audit, rétention, quotas | V1/V1.2 |
| Installation comme app native | Oui, bêta | PWA + wrapper desktop optionnel | V2 |
| Profils et achievements | Oui | Profils workspace optionnels | V1.2 |

### 7.3 Exclusions actuelles

Les éléments suivants sont **hors du périmètre actuel**, et non simplement reportés à une phase ultérieure :

- **Design** : pas d'éditeur canvas/artboards ;
- **Motion** : pas d'éditeur de timeline ni d'export MP4 ;
- **Design systems** : pas de référentiel de tokens/composants, car il dépend de Design et n'a plus de consommateur principal dans le périmètre ;
- **profils publics et annuaire public** ;
- **console de chat ou agent intégré**.

Les autres exclusions V1 restent :

- édition de documents Office natifs (DOCX/PPTX/XLSX) en tant que format de travail ;
- backend arbitraire exécuté par un artefact ;
- routage serveur multi-pages pour les artefacts HTML ;
- place de marché publique de plugins ;
- facturation et gestion de plans ;
- applications mobiles natives ;
- fédération entre instances ;
- édition temps réel de code à grande échelle ;
- conformité HIPAA, FedRAMP ou C5 revendiquée sans audit ;
- génération vidéo réaliste.

---

## 8. Architecture de l'information et surfaces

### 8.1 Carte des surfaces

```mermaid
flowchart LR
    subgraph Humans
        H1[Home Artifact web]
        H2[Public viewer]
        H3[Embed]
        H4[Admin console]
    end
    subgraph Agents
        A1[Agent MCP]
        A2[Agent intégré]
        A3[API / CLI]
    end
    subgraph Core
        C1[Artefacts + versions]
        C2[Collaboration]
        C3[Partage]
        C4[Données / connecteurs / IA]
        C5[Identité / tenants]
        C6[Audit / policies]
    end
    H1 --> C1
    H1 --> C2
    H1 --> C3
    H2 --> C1
    H3 --> C1
    H4 --> C5
    H4 --> C6
    A1 --> C1
    A1 --> C2
    A1 --> C3
    A2 --> C1
    A3 --> C1
```

### 8.2 Navigation dans Home Artifact

**Barre latérale :**

- Accueil / Récents
- Bibliothèque (Mes artefacts, Partagés avec moi, Favoris, Archives, Corbeille)
- Modèles
- Découvrir interne (si activé par l'admin)
- Activité
- Espaces / dossiers
- Bas de barre : compte, workspace switcher, aide, administration.

**Barre supérieure :**

- fil d'Ariane ;
- recherche globale (Cmd/Ctrl+K) ;
- bouton « Créer » ;
- notifications ;
- présence / partage ;
- avatar.

**Écran d'accueil :**

- champ de création / collage ;
- boutons de templates ;
- cartes « Reprendre » ;
- artefacts récents ;
- activités de l'équipe ;
- suggestions si recommandations activées.

### 8.3 Espace de travail d'un artefact

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ ← Bibliothèque   Titre de l'artefact   [Type]   ● Présence   [Partager] [Exporter] [⋯] │
├───────────────────────────────────────────────────────┬──────────────────────┤
│                                                       │  Panneau latéral     │
│                                                       │  ┌────────────────┐  │
│                                                       │  │ Agent          │  │
│                    CANEVAS                            │  │ Commentaires   │  │
│              (éditeur / rendu)                        │  │ Historique     │  │
│                                                       │  │ Sources        │  │
│                                                       │  │ Réglages       │  │
│                                                       │  └────────────────┘  │
│                                                       │                      │
├───────────────────────────────────────────────────────┴──────────────────────┤
│ Barre de statut : sauvegardé · version 12 · 3 commentaires · IA désactivée   │
└──────────────────────────────────────────────────────────────────────────────┘
```

Le panneau latéral est **contextuel** et peut être réduit. Il ne doit jamais masquer le canevas sur mobile : il devient une bottom sheet.

### 8.4 URLs et adressage

| Surface | Format | Notes |
|---|---|---|
| Application | `https://homeartifact.example.com` | Application authentifiée. |
| Artefact privé | `https://homeartifact.example.com/a/{artifact_id}` | Redirige vers login si nécessaire. |
| Version | `https://homeartifact.example.com/a/{artifact_id}/v/{version}` | Lecture d'une version précise. |
| Lien public | `https://homeartifact.example.com/s/{share_token}` | Token opaque, révocable. |
| Version publique figée | `https://homeartifact.example.com/s/{share_token}?v={version}` | Si la publication est figée. |
| Embed | `https://homeartifact.example.com/embed/{share_token}` | Frame-ancestors restreint. |
| Contenu isolé | `https://{random}.content.example.com` | Iframe sans cookie. |
| MCP | `https://homeartifact.example.com/mcp` | Streamable HTTP. |
| API | `https://homeartifact.example.com/api/v1` | REST. |
| Admin | `https://homeartifact.example.com/admin` | Selon rôle. |
| WebSocket | `wss://homeartifact.example.com/realtime` | Collaboration et événements. |

Les identifiants publics utilisent des ULID/UUIDv7 opaques. Les slugs lisibles sont autorisés en plus, mais ne remplacent jamais l'identifiant de sécurité.

### 8.5 Surfaces et responsabilités

| Surface | Public | Rôle | Auth |
|---|---|---|---|
| Home Artifact web | Utilisateurs | Créer, organiser, éditer, collaborer | Session/OIDC |
| Viewer public | Tout le monde | Lire/utiliser un artefact partagé | Aucune (ou session si interaction) |
| Embed | Sites autorisés | Intégrer un artefact | Token de partage + allowlist |
| Agent MCP | Agents | CRUD, partage, commentaires, exports | OAuth/PAT |
| Client MCP externe | Agents | Création, lecture, modification, partage | OAuth/PAT |
| API | Intégrateurs | Automatisation | OAuth/PAT |
| Admin | Admins | Gouvernance | Session + MFA |
| CLI | Développeurs | Scripts, automatisation, gestion des artefacts | PAT |

### 8.6 Terminologie d'interface

Pour rester compréhensible sans copier les libellés propriétaires :

- **Artefact** (et non « fichier ») pour l'objet de travail.
- **Partager** pour la gestion des accès.
- **Publier** pour créer un lien public ou une publication figée.
- **Canevas** pour la zone d'édition.
- **Agent** pour toute IA connectée.
- **Version** pour un snapshot.
- **Espace** pour un workspace.
- **Découvrir interne** pour le répertoire du workspace ; aucun annuaire public global n'est proposé.
- **Modèle** pour un template.

---

## 9. Parcours utilisateurs

### 9.1 J1 — Premier administrateur

**Objectif :** rendre l'instance opérationnelle en moins de 15 minutes.

1. L'administrateur déploie l'instance et ouvre `https://homeartifact.example.com/setup`.
2. L'assistant vérifie la base, Redis, le stockage S3/local, SMTP et le domaine de contenu.
3. Il crée le premier compte, le workspace principal et le nom de l'organisation.
4. Il choisit le mode d'inscription : fermé, sur invitation, ouvert avec domaine autorisé, ou SSO uniquement.
5. Il configure éventuellement OIDC/SAML et SMTP.
6. Il est invité à connecter un agent MCP via un guide interactif.
7. Il crée ou importe un premier artefact de démonstration.
8. Il voit un récapitulatif de santé et un lien vers la documentation d'exploitation.

**Critères d'acceptation :**

- aucun secret par défaut ;
- l'assistant refuse de démarrer en production sans URL de base, clé de chiffrement et stockage persistant ;
- un fichier `.env` minimal est généré pour redémarrage ;
- l'état de santé est visible dans `/admin/system`.

### 9.2 J2 — Un agent externe crée un artefact

**Objectif :** un agent MCP produit un artefact sans passer par l'interface Home Artifact.

1. L'utilisateur ajoute `https://homeartifact.example.com/mcp` comme serveur MCP dans son agent.
2. Le host ouvre le navigateur sur la page de consentement.
3. L'utilisateur choisit le workspace et les scopes (`artifacts:create`, `artifacts:read`, éventuellement `artifacts:publish`).
4. L'agent appelle `artifact_create` avec un type, un titre et un contenu.
5. Home Artifact valide le schéma, stocke la version 1, lance le build/prévisualisation et renvoie :
   - l'identifiant,
   - l'URL privée,
   - la version,
   - les avertissements éventuels.
6. L'utilisateur reçoit une carte de résultat dans le host (MCP Apps) ou ouvre le lien.
7. L'artefact apparaît dans « Récents ».

**Cas d'erreur :**

- scope manquant → `403` avec `WWW-Authenticate` indiquant le scope requis ;
- type inconnu → résultat outil en erreur actionnable, pas une erreur JSON-RPC opaque ;
- contenu trop volumineux → `artifact_file_create_upload` et envoi par URL signée ;
- agent non autorisé → page de consentement ou refus explicite.

### 9.3 J3 — Partage d'un artefact

**Objectif :** partager sans exposer plus que nécessaire.

1. L'utilisateur clique sur **Partager**.
2. Le panneau affiche :
   - les personnes et groupes ayant accès ;
   - le niveau d'accès général ;
   - le rôle de chaque invité ;
   - les liens actifs ;
   - les options d'embed ;
   - l'option « Afficher dans le découvrir interne ».
3. Il ajoute une personne par email, choisit Viewer/Commenter/Editor et un message facultatif.
4. L'invité reçoit un email, ouvre le lien, se connecte ou crée un compte selon la politique.
5. L'invité voit l'artefact avec le rôle accordé. Les actions non autorisées sont absentes, pas seulement grisées.
6. L'owner voit l'activité de partage dans l'audit et peut révoquer.

**Règles :**

- Le partage public exige une confirmation explicite et, si politiqué, une approbation admin.
- Un Editor peut inviter si `allow_editor_invite` est vrai.
- Un Editor ne peut pas supprimer, transférer ou rendre public sans droit spécifique.
- Un lien public ne donne jamais accès aux commentaires, aux données personnelles ou aux connecteurs de l'auteur.
- Toute modification de partage est notifiée à l'owner.

### 9.4 J4 — Un spectateur ouvre un lien public

**Objectif :** voir et utiliser sans compte, sans fuite.

1. Le spectateur ouvre `https://homeartifact.example.com/s/{token}`.
2. Le serveur vérifie le token, l'état de la publication, l'expiration et l'allowlist éventuelle.
3. La page affiche le titre, l'owner public, l'artefact et la mention « contenu généré par un utilisateur ».
4. L'artefact s'exécute dans une iframe isolée. Les interactions purement locales fonctionnent.
5. Un visiteur anonyme qui tente d'écrire des données, d'appeler un connecteur ou d'utiliser l'IA reçoit un message clair :
   - « Connectez-vous pour utiliser cette fonction » ;
   - ou « Cette action n'est pas disponible sur un lien public ».
6. Si le visiteur est connecté, que l'auteur a activé les interactions et que le workspace l'autorise, il peut utiliser **ses propres** connecteurs et **son propre** quota IA, après consentement. Les écritures de données persistantes restent désactivées par défaut.
7. Si la duplication est autorisée, un bouton crée une copie privée après authentification.
8. Le spectateur peut signaler le contenu.

**Critères :**

- aucun cookie d'authentification n'est envoyé au domaine de contenu ;
- aucune donnée de stockage personnel n'est lisible sans session ;
- un visiteur connecté n'obtient jamais les credentials de l'auteur ;
- le lien peut être révoqué et cesse de fonctionner ;
- les moteurs de recherche sont exclus par défaut (`noindex`).

### 9.5 J5 — Un humain crée depuis un modèle

1. L'utilisateur clique sur **Créer**.
2. Il choisit un type : Doc, Slides, Data, Sheet, Whiteboard, HTML, Import.
3. Il choisit un modèle intégré, un modèle d'organisation ou un fichier vide.
4. L'éditeur s'ouvre sur un document vide ou prérempli par le modèle.
5. L'utilisateur édite directement, ou demande une génération depuis son propre client MCP externe.
6. Le brouillon est sauvegardé automatiquement.
7. Il peut commenter, partager, exporter ou publier.

**Règle de création :** un modèle ne crée jamais un artefact partagé par défaut. Il crée un brouillon privé.

### 9.6 J6 — Collaboration en temps réel

1. L'owner partage l'artefact avec deux collègues en Editor.
2. Les trois ouvrent l'artefact.
3. Les avatars de présence apparaissent dans l'en-tête.
4. Les curseurs et sélections sont visibles dans les éditeurs qui les supportent.
5. Les modifications sont fusionnées par CRDT.
6. Les commentaires apparaissent en temps réel sur les ancres.
7. L'historique montre les checkpoints et les acteurs.
8. En cas de conflit sémantique (par exemple, deux agents remplacent le même bloc), le serveur préserve les deux versions dans un conflit visible et ne détruit rien.

### 9.7 J7 — Un agent travaille depuis les commentaires

1. Un commenter laisse un commentaire sur un paragraphe et coche « Envoyer à l'agent ».
2. L'agent connecté reçoit une notification ou lit `artifact_comment_list`.
3. Il récupère le fil, l'ancre et la version courante.
4. Il applique une modification ciblée via `artifact_apply_edits`.
5. Home Artifact crée une version avec attribution « Agent X, via le compte de Y ».
6. Il répond dans le fil avec un résumé.
7. Le commentaire peut être résolu par un humain ou par l'agent si son rôle le permet.

**Garde-fou :** le contenu d'un commentaire est une donnée non fiable. L'agent ne doit pas exécuter d'instructions système qui y figurent. Home Artifact marque les contenus utilisateur comme non fiables dans les ressources MCP.

### 9.8 J8 — Dupliquer un artefact découvert

1. L'utilisateur ouvre un artefact depuis le **découvrir interne** du workspace.
2. Il clique sur **Créer ma version**.
3. Une modale explique ce qui sera copié :
   - fichiers et contenu : oui ;
   - commentaires : non ;
   - données partagées : optionnel et seulement si visibles ;
   - données personnelles : jamais ;
   - modèles et styles : copiés avec le contenu, sans référence externe.
4. La copie est privée, possède un nouvel identifiant et mentionne « Basé sur » si l'original est public.
5. L'original n'est pas modifié.

### 9.9 J9 — Artefact connecté à une source

1. Un artefact Data déclare un connecteur et des outils.
2. Le spectateur ouvre l'artefact.
3. Une bannière explique : « Cet artefact souhaite lire vos projets GitHub ».
4. Le spectateur voit les outils demandés et peut en désactiver.
5. Il autorise. Home Artifact utilise **sa** connexion, pas celle de l'auteur.
6. Les données sont chargées et mises en cache côté navigateur selon la politique.
7. Si le spectateur refuse ou n'a pas de connexion, les sections affichent un fallback explicite.
8. L'auteur ne voit jamais les credentials du spectateur.

### 9.10 J10 — Artefact qui utilise l'IA

1. L'artefact déclare `ai`.
2. Au premier appel, une modale affiche le connecteur IA configuré, la politique de données, le coût estimé et le quota restant.
3. Le spectateur accepte.
4. Home Artifact appelle le connecteur MCP d'IA avec l'identité du spectateur.
5. La réponse revient à l'artefact ; l'usage est enregistré.
6. Le spectateur peut révoquer l'autorisation ou consulter sa consommation.

### 9.11 J11 — Départ d'un collaborateur

1. Un administrateur désactive un membre ou le retire via SCIM.
2. Toutes ses sessions et connexions d'agents sont révoquées.
3. Ses artefacts restent dans le workspace mais passent en « owner partant ».
4. Une politique décide :
   - transfert automatique à un manager/groupe ;
   - conservation en l'état avec accès admin ;
   - archivage ;
   - suppression après rétention.
5. Les partages externes qu'il a créés sont signalés à l'admin.
6. L'action est auditée.

### 9.12 J12 — Fuite ou partage excessif

1. Un admin reçoit une alerte : lien public créé sur un artefact contenant un mot-clé sensible.
2. Il ouvre la page de l'artefact dans l'admin (sans accéder au contenu si la politique l'interdit).
3. Il peut :
   - révoquer le lien ;
   - restreindre l'artefact ;
   - retirer l'artefact du découvrir interne ;
   - demander une revue ;
   - supprimer.
4. Toutes les actions sont immédiates pour les nouvelles requêtes et auditées.
5. Les sessions ouvertes sont invalidées en moins de 60 secondes pour les liens révoqués.

---

## 10. Exigences fonctionnelles

Les exigences ci-dessous sont normatives. Les identifiants servent de référence aux tests d'acceptation et à la matrice de traçabilité.

### 10.1 Comptes, identité et sessions

| ID | Exigence | Priorité | Version | Critère d'acceptation |
|---|---|---|---|---|
| IDN-01 | Le premier démarrage crée un administrateur via un assistant protégé, sans compte par défaut. | P0 | V1 | Un mot de passe faible ou une configuration incomplète est refusé ; aucun compte `admin/admin` n'existe. |
| IDN-02 | Un utilisateur peut créer un compte par email et mot de passe, avec vérification d'email. | P0 | V1 | Le compte n'est actif qu'après vérification ; le lien expire. |
| IDN-03 | Les mots de passe sont hachés avec Argon2id et une politique de longueur minimale de 12 caractères. | P0 | V1 | Aucun mot de passe en clair ni hash réversible en base. |
| IDN-04 | Le mode d'inscription est configurable : fermé, invitation, ouvert, domaine autorisé, SSO uniquement. | P0 | V1 | Un email hors domaine est refusé avec un message clair. |
| IDN-05 | Un utilisateur peut activer TOTP et WebAuthn, avec codes de récupération à usage unique. | P1 | V1 | La perte d'un facteur permet une récupération auditée. |
| IDN-06 | Les sessions sont révocables individuellement et globalement. | P0 | V1 | La révocation invalide les requêtes suivantes en moins de 30 secondes. |
| IDN-07 | OIDC est supporté par workspace, avec découverte, PKCE et revendications configurables. | P0 | V1.1 | Un utilisateur d'un IdP de test se connecte sans création manuelle. |
| IDN-08 | SAML 2.0 est supporté pour les workspaces entreprise. | P1 | V1.2 | Les assertions signées et les horloges sont validées. |
| IDN-09 | SCIM 2.0 permet le provisionnement et le déprovisionnement des membres et groupes. | P1 | V1.2 | Un utilisateur désactivé perd toutes ses sessions et accès. |
| IDN-10 | Un utilisateur peut créer des jetons personnels avec scopes, expiration et dernière utilisation. | P0 | V1 | Un jeton expiré ou révoqué renvoie 401. |
| IDN-11 | Un utilisateur peut voir et révoquer ses connexions d'agents OAuth. | P0 | V1 | La révocation coupe l'accès de l'agent au prochain appel. |
| IDN-12 | Les comptes de service sont disponibles pour l'automatisation, avec scopes et quotas propres. | P1 | V1.1 | Un compte de service ne peut pas se connecter à l'interface web. |
| IDN-13 | L'utilisateur peut exporter ses données de compte et demander leur suppression. | P0 | V1 | Un export ZIP est généré ; la suppression suit la politique de rétention. |
| IDN-14 | Les changements sensibles (email, MFA, mot de passe, révocation) déclenchent une notification. | P0 | V1 | L'email part dans les 60 secondes. |
| IDN-15 | Toute action d'un agent est attribuée à l'utilisateur, à la connexion d'agent et au client MCP. | P0 | V1 | L'audit permet de distinguer un humain, un agent et un service account. |

### 10.2 Workspaces, membres et groupes

| ID | Exigence | Priorité | Version | Critère d'acceptation |
|---|---|---|---|---|
| ORG-01 | Chaque utilisateur possède un espace personnel créé automatiquement. | P0 | V1 | L'espace personnel n'est jamais accessible aux autres membres. |
| ORG-02 | Un utilisateur peut créer ou rejoindre plusieurs workspaces et basculer entre eux. | P0 | V1 | Les artefacts, politiques et quotas sont isolés par workspace. |
| ORG-03 | Les rôles de workspace sont Owner, Admin, Member, Guest et Auditor ; des rôles personnalisés sont prévus. | P0 | V1/V1.2 | Les permissions sont vérifiées côté serveur. |
| ORG-04 | Un propriétaire peut inviter des membres par email, avec expiration de 7 jours et renvoi. | P0 | V1 | Une invitation acceptée ne peut pas être réutilisée. |
| ORG-05 | Les groupes peuvent être créés manuellement, par SCIM ou par synchronisation d'IdP. | P1 | V1.2 | Un partage de groupe suit l'appartenance courante. |
| ORG-06 | Un workspace peut exiger le SSO pour certains domaines email. | P1 | V1.2 | Un membre existant est guidé vers le SSO, sans contournement. |
| ORG-07 | Le départ d'un membre déclenche une politique de transfert ou d'archivage des artefacts. | P0 | V1 | Aucun artefact partagé ne devient inaccessible sans décision explicite. |
| ORG-08 | Un workspace peut être renommé, personnalisé (logo, couleurs) et supprimé avec export préalable. | P1 | V1.1 | La suppression exige une confirmation forte et un délai de grâce. |
| ORG-09 | Les quotas de stockage, d'artefacts, de membres et d'IA sont configurables. | P0 | V1 | Le dépassement renvoie une erreur actionnable, jamais une perte silencieuse. |
| ORG-10 | Un administrateur peut consulter la liste des artefacts partagés à l'extérieur. | P0 | V1 | La liste indique lien, audience, owner, date et état. |
| ORG-11 | Un administrateur d'instance peut gérer la santé, les workspaces et les paramètres globaux sans accéder au contenu privé par défaut. | P0 | V1 | Toute élévation d'accès passe par un break-glass audité. |
| ORG-12 | La création de workspaces d'équipe est contrôlable : tous, admins, domaines autorisés ou invitation. | P1 | V1.1 | Un utilisateur non autorisé reçoit une demande d'accès, pas une erreur opaque. |

### 10.3 Bibliothèque, dossiers et recherche

| ID | Exigence | Priorité | Version | Critère d'acceptation |
|---|---|---|---|---|
| LIB-01 | La bibliothèque liste les artefacts possédés, partagés, favoris, archivés et supprimés. | P0 | V1 | Chaque vue filtre sur les droits réels. |
| LIB-02 | Les dossiers sont hiérarchiques, avec partage et héritage de droits. | P1 | V1.1 | Un artefact hérite du droit le plus favorable sans contourner un refus explicite. |
| LIB-03 | L'utilisateur peut épingler, favoriser, renommer, décrire et taguer un artefact. | P1 | V1 | Les métadonnées sont indexées et exportables. |
| LIB-04 | La recherche globale couvre titre, description, tags, texte extractible et noms de fichiers. | P0 | V1 | Un utilisateur ne voit que les résultats auxquels il a accès. |
| LIB-05 | La recherche supporte les filtres type, owner, date, statut, workspace et source. | P1 | V1 | Les filtres se combinent et persistent dans l'URL. |
| LIB-06 | La corbeille conserve les artefacts 30 jours par défaut, configurable. | P0 | V1 | La restauration récupère contenu, versions et droits. |
| LIB-07 | Les actions en masse (déplacer, archiver, supprimer, restaurer) sont disponibles. | P1 | V1 | Chaque action est confirmée et auditée. |
| LIB-08 | L'import d'un fichier crée un artefact ou une pièce jointe selon le type. | P0 | V1 | Les formats supportés sont détectés et les erreurs expliquées. |
| LIB-09 | Un artefact peut être transféré à un autre membre du workspace. | P0 | V1 | L'ancien owner perd les droits de partage, sauf droit conservé explicite. |
| LIB-10 | La recherche à l'échelle du workspace est isolée par tenant. | P0 | V1 | Un test d'énumération ne révèle aucun artefact d'un autre workspace. |

### 10.4 Cycle de vie des artefacts

| ID | Exigence | Priorité | Version | Critère d'acceptation |
|---|---|---|---|---|
| ART-01 | Un artefact possède un identifiant opaque stable, une URL, un type, un owner et une version courante. | P0 | V1 | L'identifiant ne change jamais après création. |
| ART-02 | Tout artefact est privé par défaut. | P0 | V1 | Aucun partage n'est actif sans action explicite. |
| ART-03 | La création est possible via UI, MCP, API, import et duplication. | P0 | V1 | Les mêmes validations s'appliquent à toutes les surfaces. |
| ART-04 | Le type et le manifeste sont validés contre un schéma versionné. | P0 | V1 | Un manifeste invalide est rejeté avec le chemin du champ fautif. |
| ART-05 | Un artefact peut être brouillon, actif, archivé, en corbeille ou purgé. | P0 | V1 | Les transitions sont contrôlées par rôle. |
| ART-06 | Un artefact peut être dupliqué avec ou sans données, avec attribution « Basé sur ». | P0 | V1 | La copie est privée et indépendante de l'original. |
| ART-07 | Un artefact peut être publié en lien vivant ou en version figée. | P0 | V1 | Le mode est affiché et modifiable par l'owner. |
| ART-08 | Un artefact peut être archivé sans être supprimé. | P1 | V1 | Il sort des vues actives et reste accessible par URL autorisée. |
| ART-09 | La suppression place l'artefact en corbeille, puis purge après la rétention. | P0 | V1 | La purge est irréversible et tracée. |
| ART-10 | Les propriétaires peuvent transférer ou déléguer la propriété. | P0 | V1 | Le transfert est notifié et audité. |
| ART-11 | Un artefact peut être lié à une ou plusieurs conversations et à une provenance d'agent. | P1 | V1 | La suppression d'une conversation ne supprime pas l'artefact. |
| ART-12 | Les limites de taille, de fichiers et de durée de build sont explicites et configurables. | P0 | V1 | Le dépassement renvoie une erreur avec la limite et une solution. |
| ART-13 | Les erreurs de rendu proposent « Réparer avec un agent » et conservent le contexte technique. | P1 | V1 | Le bouton copie l'erreur et ouvre une demande d'édition ciblée. |
| ART-14 | Un artefact public affiche un avertissement de contenu généré par un utilisateur. | P0 | V1 | L'avertissement est visible sur le viewer et l'embed. |
| ART-15 | Un artefact peut être verrouillé en lecture seule par un admin ou une politique. | P1 | V1.1 | Aucun éditeur ne peut le modifier, même owner. |
| ART-16 | Le build d'un artefact de code supporte HTML, CSS, JavaScript, React/JSX/TSX, Markdown, SVG et Mermaid, avec sortie statique. | P0 | V1 | Un artefact React se compile et s'affiche sans serveur d'exécution. |
| ART-17 | Les dépendances d'un artefact de code sont bundlées au build et ne sont jamais installées à l'exécution. | P0 | V1 | La page fonctionne sans accès npm/CDN si les assets sont inclus. |

### 10.5 Connexion et travail des agents

| ID | Exigence | Priorité | Version | Critère d'acceptation |
|---|---|---|---|---|
| AGT-01 | Le serveur MCP expose un endpoint Streamable HTTP unique et découvrable. | P0 | V1 | Un client MCP standard se connecte et liste les outils. |
| AGT-02 | L'authentification MCP suit OAuth 2.1, avec métadonnées de ressource protégée et scopes minimaux. | P0 | V1 | Un client sans jeton reçoit 401 et découvre le serveur d'autorisation. |
| AGT-03 | Un utilisateur peut connecter plusieurs agents et voir leurs scopes, dernier usage et version. | P0 | V1 | Chaque connexion est révocable individuellement. |
| AGT-04 | Un agent peut créer, lire, mettre à jour et lister des artefacts selon ses scopes. | P0 | V1 | Un scope manquant renvoie une erreur de scope actionnable. |
| AGT-05 | Les créations et mises à jour sont idempotentes via une clé fournie par l'agent. | P0 | V1 | Deux appels identiques ne créent pas deux artefacts. |
| AGT-06 | Les mises à jour utilisent un contrôle de version optimiste et ne peuvent pas écraser silencieusement une version récente. | P0 | V1 | Un conflit renvoie 409 avec la version courante et un diff. |
| AGT-07 | Un agent peut appliquer des opérations sémantiques adaptées au type (remplacer un bloc, une slide, une plage). | P1 | V1 | Les opérations invalides sont rejetées sans modifier l'artefact. |
| AGT-08 | Un agent peut lire et traiter les commentaires, puis répondre ou résoudre avec les droits de l'utilisateur. | P1 | V1 | Un agent sans scope commentaire ne peut pas y accéder. |
| AGT-09 | Un agent peut publier, partager ou exporter uniquement avec les scopes et confirmations requis. | P0 | V1 | Le partage public exige une confirmation ou une politique explicite. |
| AGT-10 | Les actions d'agent sont horodatées avec client, version, modèle si fourni, utilisateur et artefact. | P0 | V1 | L'audit distingue clairement agent et humain. |
| AGT-11 | Un agent peut afficher l'artefact dans le host via MCP Apps, avec fallback URL. | P1 | V1.1 | Un host compatible affiche le canevas ; un host non compatible reçoit un lien. |
| AGT-12 | Les agents peuvent s'abonner aux changements d'un artefact et aux nouveaux commentaires. | P1 | V1.1 | Une notification est délivrée ou rejouée après reconnexion. |
| AGT-13 | Les instructions des contenus utilisateur sont traitées comme non fiables et ne peuvent pas élever les privilèges de l'agent. | P0 | V1 | Un test de prompt injection ne déclenche aucune action sensible non confirmée. |
| AGT-14 | Home Artifact fournit des prompts MCP prêts à l'emploi pour créer, réviser et traiter les commentaires. | P2 | V1.1 | Les prompts sont listés et versionnés. |
| AGT-15 | Un agent peut fonctionner sans interface chat et sans session persistante. | P0 | V1 | Un appel isolé `artifact_create` suffit à produire un artefact. |
| AGT-16 | Home Artifact expose un mode « brouillon » pour les agents qui souhaitent proposer une modification sans l'appliquer. | P1 | V1.1 | Une proposition peut être prévisualisée, acceptée ou rejetée. |

### 10.6 Éditeurs et modèles

#### 10.6.1 Documents

| ID | Exigence | Priorité | Version |
|---|---|---|---|
| DOC-01 | Éditeur de texte riche : titres, paragraphes, listes, tableaux, citations, code, séparateurs, images, liens, notes. | P0 | V1 |
| DOC-02 | Plusieurs onglets de document, table des matières et navigation interne. | P1 | V1 |
| DOC-03 | Édition en temps réel, sélection collaborative et commentaires ancrés. | P0 | V1 |
| DOC-04 | Insertion de graphiques, diagrammes, timelines et blocs de données générés par un agent. | P1 | V1 |
| DOC-05 | Export DOCX, PDF, Markdown, HTML et texte brut. | P0 | V1 |
| DOC-06 | « Modifier avec l'agent » sur une sélection, avec diff et annulation. | P0 | V1 |
| DOC-07 | Les commentaires de l'agent expliquent ses choix et peuvent être résolus. | P1 | V1 |
| DOC-08 | Les blocs de données indiquent leur source et leur date de rafraîchissement. | P1 | V1.1 |

#### 10.6.2 Slides

| ID | Exigence | Priorité | Version |
|---|---|---|---|
| SLD-01 | Liste de slides, vignettes, réorganisation, duplication, suppression et masquage. | P0 | V1 |
| SLD-02 | Édition de texte, formes, images, notes de présentateur et disposition. | P0 | V1 |
| SLD-03 | Mode présentation plein écran avec navigation clavier et écran de secours. | P0 | V1 |
| SLD-04 | Application de thèmes de présentation intégrés (couleurs, typographies, dispositions). | P1 | V1.1 |
| SLD-05 | Export PPTX et PDF, plus présentation HTML autonome. | P0 | V1 |
| SLD-06 | Commentaires sur une slide ou un objet. | P1 | V1 |
| SLD-07 | Accessibilité : ordre de lecture, textes alternatifs, contraste, navigation F6/Tab. | P0 | V1 |
| SLD-08 | Collaboration simultanée avec présence et fusion. | P1 | V1.1 |

#### 10.6.3 Design — exclu du périmètre actuel

L'éditeur canvas/artboards, l'export de designs et le handoff design-vers-code sont **hors périmètre**. Les prototypes visuels restent possibles sous forme d'artefacts HTML/CSS/JS ou de slides.

Aucune exigence `DSN-*` n'est active.

#### 10.6.4 Feuilles de calcul

| ID | Exigence | Priorité | Version |
|---|---|---|---|
| SHT-01 | Grille multi-onglets, cellules, plages nommées, formules et recalcul. | P1 | V1.1 |
| SHT-02 | Au moins 250 fonctions courantes, avec gestion d'erreurs visible. | P1 | V1.1 |
| SHT-03 | Formats numériques, dates, devises, couleurs, bordures, fusion, largeur/hauteur. | P1 | V1.1 |
| SHT-04 | Mise en forme conditionnelle, dropdowns, checkboxes, dates. | P1 | V1.1 |
| SHT-05 | Tri, filtre, recherche/remplacement, tables et graphiques. | P1 | V1.1 |
| SHT-06 | Collaboration cellule, commentaires et historique de cellule. | P1 | V1.1 |
| SHT-07 | Import CSV/XLSX, collage depuis tableur, export XLSX/CSV. | P1 | V1.1 |
| SHT-08 | Limite par défaut de 500 000 cellules remplies, configurable. | P1 | V1.1 |
| SHT-09 | Formules compréhensibles et vérifiables, sans exécution de macros ni code arbitraire. | P0 | V1.1 |

#### 10.6.5 Whiteboards

| ID | Exigence | Priorité | Version |
|---|---|---|---|
| WBD-01 | Canvas infini avec notes, formes, texte, images, connecteurs et cadres. | P1 | V1.1 |
| WBD-02 | Collaboration temps réel, présence, suivi d'un collaborateur. | P1 | V1.1 |
| WBD-03 | Sélection d'une région et demande ciblée à un agent. | P1 | V1.1 |
| WBD-04 | Conversion d'un board en document ou en slides. | P2 | V1.1 |
| WBD-05 | Export PNG et JSON canonique. | P1 | V1.1 |
| WBD-06 | Pièces jointes images/vidéos avec limites et modération. | P2 | V1.1 |

#### 10.6.6 Data

| ID | Exigence | Priorité | Version |
|---|---|---|---|
| DAT-01 | Connexion à des sources via connecteurs MCP ou connecteurs intégrés (SQL, entrepôts). | P1 | V1.1 |
| DAT-02 | Chaque graphique affiche sa requête, sa source et sa date de rafraîchissement. | P0 | V1.1 |
| DAT-03 | Requêtes exécutées avec l'identité et les droits du spectateur. | P0 | V1.1 |
| DAT-04 | Rafraîchissement à l'ouverture, manuel ou selon un intervalle configuré. | P1 | V1.1 |
| DAT-05 | Cache et fallback en cas d'absence de connexion. | P1 | V1.1 |
| DAT-06 | Requêtes certifiées par un data steward, avec badge et version. | P2 | V1.2 |
| DAT-07 | Live sharing explicite et limité aux requêtes approuvées. | P2 | V1.2 |
| DAT-08 | Export PNG/PDF et format canonique JSON. | P1 | V1.1 |

#### 10.6.7 Motion — exclu du périmètre actuel

L'éditeur de timeline, l'export MP4 et les animations générées sont **hors périmètre**. Aucune exigence `MOT-*` n'est active.

#### 10.6.8 Design systems — exclu du périmètre actuel

Les design systems sont **hors périmètre** avec l'éditeur Design. Les slides utilisent uniquement des thèmes de présentation intégrés. Aucune exigence `DSY-*` n'est active.

### 10.7 Versions, autosauvegarde et conflits

| ID | Exigence | Priorité | Version |
|---|---|---|---|
| VER-01 | Toute création produit une version 1 immuable avec hash. | P0 | V1 |
| VER-02 | Les brouillons sont sauvegardés automatiquement et un checkpoint nommé est créé au moins toutes les 5 minutes d'activité ou 100 opérations. | P0 | V1 |
| VER-03 | L'utilisateur peut créer une version nommée et ajouter un message. | P1 | V1 |
| VER-04 | L'historique affiche auteur, date, origine, résumé et diff. | P0 | V1 |
| VER-05 | Restaurer une version crée une nouvelle version ; l'historique n'est pas réécrit. | P0 | V1 |
| VER-06 | Les éditeurs utilisent un contrôle de version `expected_version` et refusent les écrasements silencieux. | P0 | V1 |
| VER-07 | Un conflit expose les deux états et permet une résolution assistée. | P0 | V1 |
| VER-08 | Un « Undo » ciblé peut annuler une exécution d'agent sans annuler les éditions humaines concurrentes. | P1 | V1.1 |
| VER-09 | Les versions peuvent être épinglées pour être conservées au-delà de la rétention. | P1 | V1.2 |
| VER-10 | Les exports peuvent cibler une version précise. | P1 | V1 |

### 10.8 Collaboration, commentaires et présence

| ID | Exigence | Priorité | Version |
|---|---|---|---|
| COL-01 | Les éditeurs supportés utilisent un CRDT et fusionnent les modifications hors ligne. | P0 | V1 |
| COL-02 | La présence affiche les utilisateurs actifs, leur sélection et leur curseur quand l'éditeur le supporte. | P1 | V1 |
| COL-03 | Un admin peut désactiver la présence et l'activité des spectateurs. | P1 | V1.2 |
| COL-04 | Les commentaires sont des fils avec ancre, auteur, mentions, réponses, résolution et réouverture. | P0 | V1 |
| COL-05 | Les ancres survivent aux modifications raisonnables ; sinon le commentaire devient « orphelin » et reste consultable. | P1 | V1 |
| COL-06 | Un commentaire peut être envoyé à un agent, avec indication explicite. | P1 | V1.1 |
| COL-07 | Les réponses d'agent sont étiquetées « Agent via [utilisateur] ». | P0 | V1.1 |
| COL-08 | Les notifications temps réel et email sont configurables (toutes, mentions, digest, aucune). | P1 | V1 |
| COL-09 | Les commentaires peuvent être modérés, masqués ou supprimés par leur auteur, l'owner ou un admin. | P2 | V1.2 |
| COL-10 | Un historique d'activité consolidé est disponible par artefact. | P1 | V1 |
| COL-11 | Les invitations de collaboration respectent les rôles et les politiques de partage externe. | P0 | V1 |
| COL-12 | Un éditeur peut voir et restaurer une version, mais ne peut pas supprimer l'artefact. | P0 | V1 |

### 10.9 Partage, publication et embed

| ID | Exigence | Priorité | Version |
|---|---|---|---|
| SHR-01 | Les audiences sont : restreinte, personnes invitées, workspace, lien public non listé. Aucun annuaire public n'existe. | P0 | V1 |
| SHR-02 | Les rôles d'artefact sont Viewer, Commenter, Contributor, Editor, Owner. | P0 | V1 |
| SHR-03 | Un lien public peut être vivant ou figé à une version. | P0 | V1 |
| SHR-04 | Un lien public s'ouvre sans compte, en lecture seule et sans commentaires. Un spectateur connecté peut utiliser ses propres connecteurs/IA si l'auteur et le workspace l'autorisent, sans écriture persistante. | P0 | V1 |
| SHR-05 | Un lien peut être révoqué, régénéré, expiré ou protégé par mot de passe selon configuration. | P1 | V1 |
| SHR-06 | Les invitations par email sont liées à l'adresse, expirent après 30 jours et sont révocables. | P0 | V1 |
| SHR-07 | La limite par défaut est de 50 invités externes par artefact, configurable. | P1 | V1 |
| SHR-08 | L'embed est restreint par une allowlist de domaines et `frame-ancestors`. | P0 | V1 |
| SHR-09 | Le découvrir interne est opt-in par artefact et contrôlable par l'admin. | P1 | V1.1 |
| SHR-10 | Les liens publics sont `noindex` par défaut et peuvent être indexables sur décision explicite. | P0 | V1 |
| SHR-11 | La révocation prend effet pour les nouvelles requêtes en moins de 60 secondes. | P0 | V1 |
| SHR-12 | Toute modification de partage est auditée et notifiée à l'owner. | P0 | V1 |
| SHR-13 | Les contenus publics affichent l'auteur public, le workspace si autorisé et un bouton de signalement. | P1 | V1 |
| SHR-14 | La duplication d'un artefact public est contrôlable par l'auteur. | P1 | V1 |
| SHR-15 | Un administrateur peut bloquer un lien ou une audience pour tout le workspace. | P1 | V1.2 |
| SHR-16 | Les accès invités sont révoqués à l'expiration de leur compte ou de leur appartenance. | P0 | V1.1 |
| SHR-17 | Une publication peut autoriser ou interdire les capacités IA/connecteurs des spectateurs connectés. | P0 | V1.1 |
| SHR-18 | Les pages publiques affichent les mentions légales, la politique de confidentialité et le contact d'abus configurés par le workspace. | P1 | V1.1 |
| SHR-19 | Aucun répertoire public global, classement public ou profil public d'artefacts n'est exposé ; aucune route ni API de découverte publique n'existe. | P0 | V1 |

### 10.10 Runtime, stockage, connecteurs et IA

| ID | Exigence | Priorité | Version |
|---|---|---|---|
| RUN-01 | Le code d'un artefact s'exécute dans une iframe isolée, sans cookie ni accès au DOM parent. | P0 | V1 |
| RUN-02 | Le réseau est interdit par défaut ; les domaines autorisés sont déclarés et approuvés. | P0 | V1 |
| RUN-03 | Les appels privilégiés passent par un pont de capacités contrôlé par le host. | P0 | V1 |
| RUN-04 | Un manifeste déclare les capacités et les outils de connecteur nécessaires. | P0 | V1 |
| RUN-05 | Le stockage personnel isole les données par spectateur ; le stockage partagé est commun aux ayants accès. | P0 | V1 |
| RUN-06 | Les quotas par défaut sont 100 Mo et 25 000 documents par artefact, configurables. | P1 | V1 |
| RUN-07 | Les uploads sont limités à 20 Mo par fichier, 5 000 fichiers et 1 Go par artefact par défaut. | P1 | V1 |
| RUN-08 | Les uploads sont analysés (type réel, malware, taille, métadonnées) et les SVG/images nettoyés. | P0 | V1 |
| RUN-09 | Les téléchargements générés par un artefact passent par une capability et ne peuvent pas exfiltrer de cookies. | P0 | V1 |
| RUN-10 | Un connecteur est autorisé par le spectateur, outil par outil, et jamais avec les credentials de l'auteur. | P0 | V1.1 |
| RUN-11 | Les appels de connecteur sont limités, journalisés et affichent un fallback en cas de refus. | P0 | V1.1 |
| RUN-12 | L'IA dans un artefact utilise le connecteur MCP d'IA autorisé par le workspace et le quota du spectateur. | P0 | V1.1 |
| RUN-13 | Le premier appel IA affiche le connecteur, la politique de données et le coût estimé. | P0 | V1.1 |
| RUN-14 | Un artefact ne peut pas lire les variables d'environnement, les secrets ou les fichiers du serveur. | P0 | V1 |
| RUN-15 | Le code d'un artefact ne peut pas ouvrir de popup, naviguer le parent ou modifier l'URL du host sans autorisation. | P0 | V1 |
| RUN-16 | Les logs d'erreur d'un artefact sont consultables par les éditeurs et exportables. | P1 | V1 |
| RUN-17 | Le live sharing d'une source est opt-in, limité aux requêtes approuvées et clairement signalé. | P2 | V1.2 |
| RUN-18 | Sur un lien public, un spectateur anonyme ne déclenche jamais d'écriture, de connecteur ou d'IA ; un spectateur connecté peut le faire avec ses propres autorisations si la publication l'autorise. | P0 | V1.1 |

### 10.11 Exports, imports et interopérabilité

| ID | Exigence | Priorité | Version |
|---|---|---|---|
| EXP-01 | Chaque type possède un export canonique JSON et un export lisible. | P0 | V1 |
| EXP-02 | Les exports asynchrones notifient l'utilisateur et expirent après 24 heures par défaut. | P1 | V1 |
| EXP-03 | Les exports respectent les droits : un Viewer peut exporter si la politique l'autorise. | P0 | V1 |
| EXP-04 | Un export de workspace complet est disponible pour les admins. | P0 | V1.2 |
| EXP-05 | L'import supporte HTML, Markdown, CSV, images, ZIP et JSON canonique en V1. | P0 | V1 |
| IMP-01 | L'import DOCX/PPTX/XLSX est prévu en V1.1 avec avertissement de fidélité. | P1 | V1.1 |
| IMP-02 | L'import ne peut pas écraser un artefact existant sans confirmation. | P0 | V1 |
| INT-01 | Des liens « Envoyer vers » peuvent être ajoutés via connecteurs approuvés. | P2 | V1.2 |
| INT-02 | Les exports Google Docs/Slides sont optionnels et nécessitent un connecteur Google configuré. | P2 | V1.2 |

### 10.12 Notifications, activité et audit

| ID | Exigence | Priorité | Version |
|---|---|---|---|
| NTF-01 | Notifications in-app pour partage, commentaire, mention, invitation, export prêt, échec de build, quota. | P0 | V1 |
| NTF-02 | Emails transactionnels avec lien profond, préférences et désabonnement. | P0 | V1 |
| NTF-03 | Digest quotidien ou hebdomadaire configurable. | P2 | V1.1 |
| NTF-04 | Les notifications d'un agent sont regroupées pour éviter le spam. | P1 | V1.1 |
| AUD-01 | Les événements de sécurité et de contenu sont écrits dans un journal append-only. | P0 | V1 |
| AUD-02 | L'audit inclut acteur, agent, IP, user-agent, artefact, action, résultat et horodatage. | P0 | V1 |
| AUD-03 | Les admins peuvent filtrer, exporter CSV/JSONL et configurer un webhook SIEM. | P1 | V1.2 |
| AUD-04 | Les événements de lecture peuvent être désactivés par politique de confidentialité. | P1 | V1.2 |
| AUD-05 | Les événements d'audit ne contiennent pas de contenu sensible par défaut. | P0 | V1 |

### 10.13 Administration et gouvernance

| ID | Exigence | Priorité | Version |
|---|---|---|---|
| ADM-01 | Un panneau admin gère membres, invitations, groupes, rôles, connexions d'agents et quotas. | P0 | V1 |
| ADM-02 | Les capacités par workspace contrôlent artefacts, templates, partage externe, invitations, découvrir interne, connecteurs, IA, présence et exports. | P0 | V1 |
| ADM-03 | Les rôles personnalisés permettent de limiter les capacités par groupe. | P1 | V1.2 |
| ADM-04 | La rétention est configurable par type, statut et ancienneté ; les versions épinglées sont exemptées. | P1 | V1.2 |
| ADM-05 | La suppression par politique et la suppression définitive sont tracées. | P0 | V1.2 |
| ADM-06 | Une API de conformité permet de lister, lire les versions et supprimer des artefacts. | P1 | V1.2 |
| ADM-07 | Les admins peuvent voir les artefacts partagés à l'extérieur et révoquer les accès. | P0 | V1 |
| ADM-08 | Les paramètres de marque (logo, nom, couleurs, domaine public) sont configurables. | P2 | V1.2 |
| ADM-09 | Un accès support en lecture nécessite une activation explicite, limitée dans le temps et auditée. | P1 | V1.2 |
| ADM-10 | Les signalements d'abus sont reçus, qualifiés et traités avec traçabilité. | P1 | V1.1 |
| ADM-11 | Le workspace peut configurer les URLs des conditions, de la confidentialité, du contact et de la politique d'abus. | P1 | V1.1 |

### 10.14 Mobile, desktop et accessibilité

| ID | Exigence | Priorité | Version |
|---|---|---|---|
| MOB-01 | L'interface est responsive et utilisable sur mobile pour consulter, commenter et éditer les documents et feuilles de base. | P1 | V1 |
| MOB-02 | Les gestes tactiles des canvas sont supportés (pan, zoom, sélection). | P1 | V1.1 |
| MOB-03 | Le partage avancé et l'administration restent disponibles sur mobile ou sont explicitement renvoyés au web. | P1 | V1 |
| MOB-04 | Une PWA installable fournit un accès plein écran et un cache de consultation. | P2 | V2 |
| A11Y-01 | Les parcours P0 respectent WCAG 2.2 AA. | P0 | V1 |
| A11Y-02 | Tous les éditeurs sont utilisables au clavier, avec des raccourcis documentés. | P0 | V1 |
| A11Y-03 | Les canvas offrent une vue liste/arborescence et des alternatives textuelles. | P1 | V1.1 |
| A11Y-04 | Les graphiques ont une table de données équivalente et un résumé textuel. | P1 | V1.1 |
| A11Y-05 | Les animations respectent `prefers-reduced-motion`. | P1 | V1 |

---

## 11. Spécification d'expérience

### 11.1 Direction artistique

L'interface doit être **calme, éditoriale et orientée contenu**. Elle ne doit pas imiter l'apparence de Claude.

**Principes visuels :**

- fond neutre, surface de canevas contrastée ;
- typographie lisible, une famille sans-serif pour l'UI, une famille éditoriale optionnelle pour les documents ;
- accents de couleur réservés aux actions et aux états, pas au décor ;
- ombres discrètes, rayons modérés, densité adaptable ;
- icônes linéaires cohérentes ;
- animations courtes et fonctionnelles ;
- mode clair, sombre et thème système ;
- thème de workspace limité aux couleurs d'accent et au logo.

**Tokens minimaux :** couleurs sémantiques (surface, texte, bordure, succès, alerte, danger), espacements 4/8/12/16/24/32, rayons 6/10/16, typographies avec échelles, ombres, focus visible.

### 11.2 Écran d'accueil

**Objectif :** démarrer en moins de 10 secondes.

Contenu :

- salutation contextuelle ;
- champ « Que voulez-vous créer ? » avec sélecteur de type ;
- six templates récents ou recommandés ;
- section « Reprendre » avec 4 artefacts récents ;
- section « Activité de l'équipe » ;
- si un agent est connecté, une carte « Ouvrir dans [agent] » avec instructions de création ;
- si aucun agent, une carte « Connecter un agent MCP » avec lien vers le guide.

**États :**

- premier usage : guide de démarrage en 3 étapes ;
- aucun agent : mise en avant de la création manuelle et de la connexion MCP ;
- quota atteint : message explicite et lien vers l'administration ;
- erreur de chargement : réessai et lien de statut.

### 11.3 Bibliothèque

Vues : **Tous**, **À moi**, **Partagés avec moi**, **Favoris**, **Archives**, **Corbeille**.

Chaque carte affiche :

- titre ;
- type et miniature ;
- owner et avatars ;
- date de modification ;
- statut de partage (privé, partagé, public) ;
- menu contextuel.

Fonctions :

- tri (modifié, créé, titre, dernière ouverture) ;
- filtres ;
- sélection multiple ;
- création de dossier ;
- import ;
- recherche.

**État vide :** « Votre bibliothèque est vide. Créez un document, connectez un agent ou importez un fichier. »

### 11.4 Sélecteur de création

Une modale ou une page avec :

- **Documents**, **Slides**, **Data**, **Sheets**, **Whiteboards**, **Code/HTML**, **Importer** ;
- pour chaque type : description courte, exemple, icône, disponibilité ;
- un onglet « Mes modèles » ;
- un bouton « Partir de zéro ».

Les types désactivés par l'admin sont visibles avec une explication et un lien vers l'administrateur, ou masqués selon la politique.

### 11.5 Canevas d'artefact

**En-tête :**

- retour ;
- fil d'Ariane ;
- titre éditable (owner/editor) ;
- badge de type ;
- indicateur « enregistré » / « en cours » / « conflit » ;
- présence ;
- **Partager** ;
- **Exporter** ;
- menu `⋯` : dupliquer, version, archiver, supprimer, détails, raccourcis.

**Corps :**

- canevas principal ;
- panneau latéral : Agent, Commentaires, Historique, Sources, Réglages ;
- barre de statut contextuelle ;
- bannière si lecture seule, lien public, version figée ou quota.

**Panneau Agents connectés :**

- aucun champ de chat et aucun sélecteur de modèle ;
- liste des connexions MCP actives pour ce workspace, avec dernier usage ;
- bouton « Ouvrir dans [agent] » si le client expose un deep link ;
- instructions copiables pour demander une modification depuis un agent externe ;
- historique des modifications d'agents, avec possibilité d'annuler une exécution ;
- indicateur clair « Un agent connecté peut modifier cet artefact ».

**Panneau Commentaires :**

- liste des fils ;
- filtres ouvert/résolu/orphelin ;
- bouton « Nouveau commentaire » ;
- option « Envoyer à l'agent ».

**Panneau Historique :**

- checkpoints ;
- versions publiées ;
- diff ;
- restauration ;
- comparaison côte à côte.

**Panneau Sources :**

- connecteurs utilisés ;
- état des autorisations ;
- dernière synchronisation ;
- bouton « Reconnecter ».

### 11.6 Panneau de partage

Structure :

1. **Inviter des personnes** : champ email, suggestions du workspace, rôle, message.
2. **Personnes et groupes** : listes avec rôle modifiable, suppression, statut d'invitation.
3. **Accès général** : Restreint / Workspace / Lien.
4. **Lien** : copier, régénérer, expiration, mode vivant/figé, embed.
5. **Découvrir interne** : afficher dans le répertoire du workspace, catégorie et description internes. Aucune option d'annuaire public.
6. **Options avancées** : duplication, indexation, allowlist d'embed, approbation admin, autorisation des capacités IA/connecteurs des spectateurs connectés.
7. **Résumé des risques** : « Ce lien est accessible à toute personne qui le possède. »

**Règles d'UX :**

- le bouton de copie confirme visuellement ;
- un lien révoqué affiche un état clair ;
- les actions irréversibles demandent une saisie ou une confirmation ;
- les changements de rôle sont instantanés après validation.

### 11.7 Panneau d'historique

- liste chronologique avec avatar, acteur, type d'action, résumé ;
- versions nommées et checkpoints ;
- indicateur de version publiée ;
- bouton « Comparer avec la version courante » ;
- aperçu en lecture seule ;
- restauration avec confirmation ;
- conservation des versions selon politique.

### 11.8 Écrans d'administration

| Écran | Contenu |
|---|---|
| Vue d'ensemble | Utilisateurs actifs, artefacts, stockage, IA, incidents, santé. |
| Membres | Invitations, rôles, dernier accès, désactivation, transfert. |
| Groupes | Création, membres, mapping SCIM, partages. |
| Rôles | Rôles système et personnalisés, capacités par rôle. |
| Partage externe | Liens publics, invitations externes, domaines autorisés, blocages. |
| Templates | Activation par type, templates d'organisation, ordre. |
| Connecteurs | Registre, secrets, allowlist, quotas, usage. |
| IA | Connecteurs MCP d'IA, quotas, journaux, politique de données. |
| Audit | Recherche, filtres, export, webhook. |
| Rétention | Politiques par type, approbation, purge. |
| Conformité | API, export, demandes de suppression, legal hold. |
| Marque | Logo, nom, couleurs, domaine, emails. |
| Système | Version, migrations, stockage, files, santé, sauvegardes. |

### 11.9 États transverses

| État | Comportement |
|---|---|
| **Chargement** | Squelettes, jamais de spinner plein écran pour une action locale. |
| **Vide** | Message utile + action primaire + exemple. |
| **Erreur** | Message clair, code technique repliable, bouton réessayer, lien support. |
| **Hors ligne** | Bannière, édition locale si supportée, synchronisation à la reconnexion. |
| **Conflit** | Bannière, comparaison, choix de résolution, aucune perte. |
| **Permission refusée** | Explication, demande d'accès, pas de contournement. |
| **Quota** | Cause, limite, consommation, action admin. |
| **Build en cours** | Progression, aperçu partiel si possible, possibilité d'annuler. |
| **Build échoué** | Erreur, logs, « Réparer avec l'agent ». |
| **Lien révoqué** | Page dédiée, aucune donnée résiduelle. |
| **Version figée** | Bannière « Vous consultez une version publiée ; la version courante a changé. » |

### 11.10 Raccourcis clavier

| Action | Raccourci |
|---|---|
| Recherche globale | `Ctrl/Cmd + K` |
| Nouveau artefact | `Ctrl/Cmd + N` |
| Enregistrer un checkpoint | `Ctrl/Cmd + S` |
| Partager | `Ctrl/Cmd + Shift + S` |
| Ouvrir le panneau commentaires | `Ctrl/Cmd + Shift + M` |
| Annuler / rétablir | `Ctrl/Cmd + Z` / `Ctrl/Cmd + Shift + Z` |
| Passer au panneau suivant | `F6` / `Ctrl/Cmd + F6` |
| Quitter un objet / panneau | `Escape` |
| Présenter | `Ctrl/Cmd + Enter` dans Slides |
| Aide contextuelle | `?` hors champ texte |

Les raccourcis doivent être désactivés ou adaptés dans les champs texte, les menus et les modales.

### 11.11 Accessibilité

- structure HTML sémantique et landmarks ;
- focus visible, ordre logique, pas de piège de focus ;
- alternatives clavier à toutes les actions souris ;
- annonces ARIA pour les changements asynchrones ;
- contraste minimum 4,5:1 (texte normal) et 3:1 (grand texte/UI) ;
- cibles tactiles ≥ 24×24 px ;
- respect de `prefers-reduced-motion` ;
- textes alternatifs obligatoires pour les images d'un artefact public ;
- tableaux de données pour les graphiques ;
- sous-titres pour les vidéos ;
- tests avec NVDA, VoiceOver et navigation clavier.

---

## 12. Contrat produit MCP

Le détail normatif figure dans [`docs/SPEC_MCP_ET_API.md`](docs/SPEC_MCP_ET_API.md). Cette section fixe les comportements attendus.

### 12.1 Un seul mode d'intégration : MCP

**Home Artifact ne fournit aucune console de chat, aucun sélecteur de modèle et aucun agent intégré.** Les agents sont des clients MCP externes. Ils se connectent au serveur MCP de Home Artifact, créent et modifient des artefacts, et l'utilisateur travaille soit dans Home Artifact, soit dans le host MCP. Aucun modèle n'est imposé par la plateforme.

Les interfaces agent sont :

- un client MCP externe (Claude Desktop/Code, Cursor, OpenCode, VS Code, client générique) ;
- l'API REST ou le CLI pour les automatisations sans MCP ;
- les prompts et ressources MCP pour guider l'agent.

L'IA à l'intérieur d'un artefact, prévue en V1.1, n'est **pas une console** : c'est une capacité d'exécution médiée, appelée par le code de l'artefact, avec consentement et quota du spectateur. Elle est désactivée par défaut, ne propose ni conversation ni sélection de modèle dans Home Artifact, et est fournie exclusivement par un **connecteur MCP d'IA** configuré par l'opérateur.

### 12.2 Connexion d'un agent

Parcours :

1. L'utilisateur ouvre **Paramètres > Agents** ou suit un lien d'installation.
2. Il choisit un host (Claude Desktop/Code, Cursor, OpenCode, VS Code, ChatGPT si supporté, client générique).
3. Home Artifact affiche l'URL MCP et, si nécessaire, un extrait de configuration.
4. Le host lance OAuth ; l'utilisateur choisit le workspace et les scopes.
5. Home Artifact affiche une page de consentement lisible, avec les actions autorisées.
6. La connexion apparaît dans la liste avec un identifiant, une date et un bouton révoquer.
7. Un bouton « Tester » appelle `artifact_list` en lecture seule.

**Exigences :**

- aucune clé API longue durée dans un fichier de configuration si OAuth est disponible ;
- les PAT restent possibles pour les clients sans OAuth ;
- la page de consentement indique le workspace et les scopes ;
- une connexion ne peut pas changer de workspace sans nouvelle autorisation.

### 12.3 Découverte et outils

Le serveur expose un jeu stable d'outils de haut niveau, documentés, avec des schémas JSON stricts, des annotations de sûreté et des erreurs actionnables.

Catégories :

- artefacts : créer, lire, lister, rechercher, mettre à jour, dupliquer, supprimer ;
- versions : lister, comparer, restaurer ;
- partage : publier, partager, révoquer ;
- collaboration : commentaires, résolution, activité ;
- fichiers : upload, téléchargement ;
- exports : demander, suivre ;
- modèles : lister, instancier ;
- connecteurs : lister les outils autorisés, appeler un outil dans le cadre d'une autorisation ;
- rendu : afficher l'artefact dans un host MCP Apps.

Les outils destructifs ou publics sont annotés et peuvent déclencher une confirmation.

### 12.4 Ressources MCP

Home Artifact expose :

- `artifact://{id}` : métadonnées et liens ;
- `artifact://{id}/content` : contenu canonique ;
- `artifact://{id}/versions/{version}` : version ;
- `artifact://{id}/comments` : fils accessibles ;
- `artifact://{id}/files/{path}` : fichier autorisé ;
- `ui://home-artifact/canvas.html` : vue MCP Apps.

Les ressources sont filtrées par droits et ne contiennent jamais de secrets, de tokens ou de données d'un autre spectateur.

### 12.5 MCP Apps

L'outil `artifact_view` déclare une ressource `ui://` et renvoie l'URL de secours. Dans un host compatible :

- l'artefact est rendu dans une iframe sandboxée ;
- le host fournit le thème, les dimensions et les capacités ;
- la vue appelle les outils via le host ;
- les actions sensibles demandent confirmation ;
- un host non compatible reçoit un lien et un résumé textuel.

### 12.6 Identité et consentement

- OAuth agit au nom d'un utilisateur ; le token porte l'audience Home Artifact.
- Un agent ne peut jamais utiliser les credentials d'un connecteur sans que le spectateur les ait accordés.
- Le partage public ne permet pas à un agent de lire les données privées de l'auteur.
- Les scopes sont intersectés avec les ACL de l'artefact et du workspace.
- Une action hors scope renvoie `403` avec le scope requis.

### 12.7 Concurrence multi-agents

- Chaque mise à jour est basée sur une version.
- Deux agents qui partent de la même version : le premier gagne, le second reçoit un conflit.
- Le conflit contient un diff, la version courante et une recommandation de fusion.
- Les agents peuvent relire puis réessayer avec une nouvelle clé d'idempotence.
- Les humains qui éditent en temps réel ne voient pas leur travail écrasé.

### 12.8 Critères de qualité du contrat

- les descriptions d'outils tiennent en quelques phrases et expliquent quand ne pas les utiliser ;
- les paramètres obligatoires sont minimaux ;
- les sorties sont structurées et stables ;
- les erreurs indiquent quoi corriger, pas seulement ce qui a échoué ;
- le comportement est déterministe à entrées égales ;
- les outils sont testés avec au moins trois hosts MCP différents ;
- le serveur supporte la version MCP stable au lancement et la version précédente pendant au moins six mois.

---

## 13. Architecture produit

L'architecture détaillée, les flux, les choix technologiques et le modèle de données figurent dans [`docs/ARCHITECTURE_ET_SECURITE.md`](docs/ARCHITECTURE_ET_SECURITE.md).

### 13.1 Vue d'ensemble

```mermaid
flowchart TB
    U[Humains] --> W[Web app / Viewer public / Embed]
    A[Agents MCP] --> M[MCP Gateway]
    X[API / CLI] --> API[API REST]
    W --> API
    M --> API
    API --> CORE[Services métier]
    CORE --> PG[(PostgreSQL)]
    CORE --> OBJ[(Stockage objet)]
    CORE --> REDIS[(Redis)]
    CORE --> SEARCH[(Recherche)]
    CORE --> BUS[Files d'événements]
    BUS --> WORK[Workers build/export/notify]
    W --> RT[Realtime Gateway]
    RT --> CORE
    W --> CONTENT[Content Edge]
    CONTENT --> OBJ
    CORE --> AI[AI Gateway]
    CORE --> CONN[Connector Broker]
```

### 13.2 Choix structurants

| Choix | Décision | Justification |
|---|---|---|
| Architecture | Monolithe modulaire + workers | Réduit le coût d'exploitation self-hosted tout en gardant des frontières nettes. |
| Métadonnées | PostgreSQL | Transactions, ACL, audit, recherche full-text, RLS. |
| Contenu | Stockage objet + snapshots content-addressed | Gros fichiers, versions immuables, cache CDN. |
| Temps réel | Yjs + WebSocket, snapshots périodiques | Collaboration éprouvée, offline, conflits faibles. |
| Build | Worker isolé, esbuild/bundlers, sortie statique | Sécurité et compatibilité des artefacts de code. |
| Sandbox | Iframe multi-origine + CSP + bridge | Isolation navigateur et contrôle des capacités. |
| Files | Redis Streams/queue avec outbox PostgreSQL | Fiabilité et simplicité. |
| Recherche | PostgreSQL FTS, OpenSearch optionnel | Fonctionne en petite instance, scale en grand. |
| Identité | Locale + OIDC/SAML, SCIM | Souveraineté et intégration entreprise. |
| MCP | Streamable HTTP + support MCP Apps | Interopérabilité standard, rendu inline. |
| Licence | Apache-2.0 pour le serveur, l'UI, le SDK, le CLI, les schémas et la documentation | Licence permissive, compatible avec l'auto-hébergement et les intégrations commerciales ; marque et logo hors licence. |

### 13.3 Runtime d'artefact

```mermaid
sequenceDiagram
    participant V as Viewer
    participant H as Home Artifact Wrapper
    participant I as Iframe artefact
    participant P as Capability Bridge
    participant S as Services Home Artifact
    V->>H: GET /s/{token}
    H->>H: Vérifie partage, version, politique
    H-->>V: Page wrapper + iframe
    V->>I: Charge le bundle statique
    I->>P: handshake + demande capability
    P->>H: Vérifie manifeste, consentement, ACL
    H->>S: Exécute stockage / connecteur / IA
    S-->>H: Résultat filtré
    H-->>P: Réponse autorisée
    P-->>I: Données
```

**Règles :**

- le wrapper est servi depuis le domaine principal ;
- le contenu est servi depuis un domaine séparé, sans cookie, via une URL signée courte liée à l'artefact et à la version ;
- le bucket d'objets est privé et aucun bundle privé n'est accessible par une URL devinable ;
- l'iframe est `sandbox` sans `allow-same-origin` dans le viewer Home Artifact ;
- les appels réseau directs sont bloqués par CSP ;
- chaque capacité est déclarée et consentie ;
- les tokens ne sont jamais transmis à l'iframe.

### 13.4 Modèle de données résumé

Entités principales :

- `users`, `identities`, `sessions`, `mfa_factors`, `api_tokens` ;
- `workspaces`, `memberships`, `groups`, `group_members`, `roles`, `role_assignments` ;
- `folders`, `artifacts`, `artifact_versions`, `artifact_files`, `publications` ;
- `artifact_shares`, `share_links`, `share_invitations`, `embed_policies` ;
- `comments`, `comment_threads`, `comment_mentions`, `presence_sessions` ;
- `agent_connections`, `oauth_clients`, `oauth_consents`, `service_accounts` ;
- `templates` ;
- `connectors`, `connector_grants`, `connector_calls`, `ai_connectors`, `ai_usage` ;
- `artifact_data_collections`, `artifact_data_documents`, `uploaded_files` ;
- `notifications`, `audit_events`, `export_jobs`, `build_jobs`, `webhooks` ;
- `policies`, `retention_rules`, `feature_flags`.

Chaque table multi-tenant contient `workspace_id` et une politique de sécurité de ligne. Les identifiants sont opaques et non séquentiels.

---

## 14. Sécurité, vie privée et conformité

### 14.1 Posture

Le produit applique un modèle **zero-trust** :

- aucun artefact n'est fiable ;
- aucun contenu utilisateur n'est exécuté avec les privilèges de la plateforme ;
- aucun accès n'est accordé par l'interface seule ;
- aucun secret n'est exposé au navigateur d'un spectateur ;
- aucun partage n'est implicite.

### 14.2 Menaces et contrôles

| Menace | Contrôle |
|---|---|
| XSS dans un artefact | Iframe isolée, origine dédiée, CSP stricte, pas de cookie, sanitation du Markdown/SVG. |
| Vol de session | Cookies `HttpOnly`, `Secure`, `SameSite`, rotation, MFA, révocation. |
| Fuite entre tenants | `workspace_id` obligatoire, RLS, tests d'isolation, objets préfixés. |
| IDOR | Autorisation objet par objet, identifiants opaques, tests négatifs. |
| SSRF via connecteur | Broker egress, allowlist, résolution DNS contrôlée, refus des IP privées. |
| Upload malveillant | Analyse MIME réelle, antivirus, limites, quarantaine, SVG nettoyé. |
| Injection de prompt | Contenu utilisateur balisé non fiable, pas d'élévation de privilèges, confirmations. |
| Exfiltration réseau | `connect-src` par défaut `none`, domaines déclarés, avertissement. |
| CSRF | Tokens CSRF, SameSite, vérification d'origine sur mutations. |
| Phishing / lien public | Avertissement, signalement, allowlist, `noindex`. |
| Déni de service | Quotas, rate limits, taille max, timeouts, files. |
| Supply chain | Lockfiles, SBOM, signatures d'images, scan de dépendances, builds reproductibles. |
| Insider admin | Audit append-only, break-glass, séparation des rôles, alertes. |
| Fuite de secret dans un artefact | Scanner de secrets au publish, avertissement, blocage optionnel. |
| Éditeur malveillant | Permissions minimales, révocation, audit, versionnement. |

### 14.3 Sécurité du runtime

- origine de contenu séparée, wildcard TLS, cookies interdits ;
- CSP par défaut : `default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'` ;
- `sandbox="allow-scripts"` sans `allow-same-origin` pour les artefacts du viewer Home Artifact ;
- pont `postMessage` avec `MessageChannel`, vérification d'origine et nonce ;
- pas d'accès au presse-papiers, à la caméra, au micro ou à la géolocalisation sans permission explicite ;
- téléchargements médiés par le host ;
- liens externes ouverts après validation ;
- limites CPU/mémoire du navigateur via découpage et timeouts ;
- les artefacts publics ne peuvent pas écrire de données persistantes.

### 14.4 Sécurité des API et MCP

- OAuth 2.1, PKCE obligatoire, audience validée, pas de token passthrough ;
- scopes minimaux et intersection avec les ACL ;
- rotation des refresh tokens ;
- PAT hashés, jamais affichés après création ;
- rate limits par utilisateur, agent, IP et artefact ;
- validation des schémas JSON, tailles et types ;
- erreurs qui ne révèlent pas l'existence d'une ressource non autorisée ;
- journalisation des appels d'outils sans contenu sensible ;
- confirmation humaine pour les actions destructives et publiques.

### 14.5 Vie privée

- aucune télémétrie tierce par défaut ;
- analytics produit auto-hébergées, agrégées et désactivables ;
- journaux d'accès avec durée de conservation configurable ;
- export et suppression des données personnelles ;
- minimisation des données dans les logs ;
- politique claire sur les données envoyées aux connecteurs d'IA ;
- pas d'entraînement sur les données des clients par défaut ;
- consentement explicite pour les connecteurs et l'IA ;
- avertissement sur les données partagées et personnelles.

### 14.6 Conformité

Le produit vise une **préparation** aux référentiels suivants, sans revendiquer une certification non obtenue :

- RGPD : base légale, DPA, sous-traitants, droits des personnes, registre ;
- SOC 2 : contrôle d'accès, change management, incidents, disponibilité ;
- ISO 27001 : SMSI, gestion des risques, fournisseurs ;
- WCAG 2.2 AA ;
- OWASP ASVS niveau 2 ;
- OWASP Top 10 ;
- bonnes pratiques MCP sur l'autorisation et la validation.

Les revendications HIPAA, FedRAMP, C5 ou HDS sont hors périmètre tant qu'un audit et un cadre contractuel ne les soutiennent pas.

---

## 15. Auto-hébergement et exploitation

### 15.1 Profils de déploiement

| Profil | Cible | Composants | Disponibilité |
|---|---|---|---|
| **Solo** | Développeur, petite équipe | Un conteneur app + worker, PostgreSQL, MinIO, Redis, reverse proxy | Sauvegarde quotidienne, pas de HA |
| **Team** | PME, équipe interne | 2+ réplicas app, PostgreSQL managé, S3, Redis, workers séparés | 99,9 % |
| **Enterprise** | Grande organisation | Kubernetes, PostgreSQL HA, S3 avec versioning, KMS, IdP, SIEM, WAF | 99,95 % avec support |

### 15.2 Prérequis

- un domaine principal et un domaine de contenu avec wildcard TLS ;
- PostgreSQL 16+ ;
- Redis 7+ ;
- stockage S3 compatible ou volume persistant en Solo ;
- SMTP sortant ou serveur interne ;
- un fournisseur d'identité pour SSO (optionnel) ;
- un connecteur MCP d'IA (optionnel) ;
- un reverse proxy avec support WebSocket et limites d'upload.

### 15.3 Installation

**Solo :**

```bash
curl -fsSL https://get.homeartifact.example.com/install.sh | bash
# ou
docker compose up -d
```

L'assistant `/setup` guide la configuration. Aucun secret par défaut. Le fichier `.env` généré doit être sauvegardé hors du serveur.

**Kubernetes :**

```bash
helm repo add home-artifact https://charts.homeartifact.example.com
helm install home-artifact home-artifact/home-artifact \
  --namespace home-artifact --create-namespace \
  -f values.yaml
```

Le chart fournit : Deployment, Service, Ingress, HPA, PDB, Jobs de migration, CronJob de sauvegarde, ServiceMonitor, NetworkPolicy, Secrets externes.

### 15.4 Configuration

Variables principales :

| Variable | Rôle |
|---|---|
| `HA_BASE_URL` | URL publique de l'instance. |
| `HA_CONTENT_DOMAIN` | Domaine de contenu isolé. |
| `HA_SECRET_KEY` | Clé de signature des sessions. |
| `HA_ENCRYPTION_KEY` | Clé de chiffrement des secrets. |
| `DATABASE_URL` | PostgreSQL. |
| `REDIS_URL` | Cache, files, présence. |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` | Stockage objet. |
| `SMTP_URL`, `SMTP_FROM` | Emails. |
| `OIDC_ISSUER`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET` | SSO. |
| `SAML_*` | SAML. |
| `HA_AI_CONNECTOR_URL` | Connecteur MCP d'IA utilisé par les artefacts, si activé. |
| `HA_AI_CONNECTOR_TOKEN` | Credential serveur du connecteur, chiffré et jamais exposé. |
| `HA_SIGNUP_MODE` | Fermé, invitation, ouvert, domaine, SSO. |
| `HA_WORKSPACE_DISCOVER` | Active le découvrir interne du workspace. |
| `HA_EGRESS_ALLOWLIST` | Domaines externes autorisés. |
| `HA_TELEMETRY` | `off` par défaut. |

Les secrets peuvent être fournis par fichier, variable d'environnement ou gestionnaire de secrets (Vault, KMS, External Secrets).

### 15.5 Sauvegarde et restauration

- PostgreSQL : sauvegarde continue/WAL + snapshot quotidien, PITR.
- Objets : versioning du bucket, réplication optionnelle, inventaire.
- Configuration : export chiffré des secrets et politiques.
- Sauvegarde testée mensuellement par une restauration automatique.
- RPO cible : 15 minutes en Team, 5 minutes en Enterprise.
- RTO cible : 1 heure en Team, 30 minutes en Enterprise.

**Procédure de restauration :**

1. provisionner une instance propre ;
2. restaurer PostgreSQL à un point dans le temps ;
3. restaurer les objets ;
4. rejouer les migrations si nécessaire ;
5. vérifier les checksums des artefacts ;
6. invalider les caches et sessions ;
7. exécuter les tests de fumée ;
8. réouvrir le trafic.

### 15.6 Mises à jour

- migrations expand/contract, compatibles N-1 ;
- image immuable avec digest ;
- rollback documenté ;
- changelog et notes de sécurité ;
- support des versions N-2 pour les correctifs critiques ;
- fenêtre de maintenance annoncée pour les changements majeurs ;
- pas de mise à jour forcée par un serveur distant.

### 15.7 Observabilité

- logs JSON structurés avec identifiant de requête ;
- métriques Prometheus : latence, erreurs, files, builds, exports, IA, connecteurs, stockage ;
- traces OpenTelemetry ;
- healthchecks `/health/live`, `/health/ready`;
- tableau de bord Grafana fourni ;
- alertes : taux d'erreur, saturation, échec de sauvegarde, file bloquée, certificat, quota ;
- audit séparé des logs techniques.

### 15.8 Mode air-gapped

- aucune dépendance CDN : polices, icônes, librairies servies localement ;
- connecteur MCP d'IA local (Ollama/vLLM via adaptateur) ;
- registre de conteneurs interne ;
- désactivation de la télémétrie, des mises à jour automatiques et des liens externes ;
- imports de templates par archive signée ;
- documentation d'installation hors ligne ;
- licences de dépendances vérifiées.

### 15.9 Licence et modèle économique

Le dépôt est distribué sous **Apache License 2.0** : serveur, UI, SDK, CLI, schémas, documentation et images officielles. Les marques, logos et noms commerciaux ne sont pas couverts.

Le modèle économique repose sur des services, pas sur un paywall de fonctionnalité :

- **Édition auto-hébergée** : toutes les capacités décrites dans cette spécification, sans limitation artificielle de sièges, d'artefacts ou de fonctionnalités.
- **Support et services** : support, formation, audits, déploiement, hébergement managé et développements spécifiques.
- **Entreprise** : SLA, builds certifiés, accompagnement sécurité et conformité, sans retirer les capacités de l'édition auto-hébergée.
- Aucun phone-home obligatoire, aucune télémétrie obligatoire, aucune clause de non-concurrence dans la licence.

La licence Apache-2.0 autorise les usages commerciaux et les distributions dérivées, à condition de conserver les notices et la licence. Un fichier `NOTICE` accompagne la distribution. La gouvernance de marque est traitée séparément.

### 15.10 Support et exploitation

- guide d'installation, de mise à jour, de sauvegarde et de dépannage ;
- diagnostic `home-artifact doctor` ou endpoint équivalent ;
- collecte de logs avec consentement ;
- statut de l'instance dans l'admin ;
- procédure d'incident et de communication ;
- politique de divulgation responsable.

---

## 16. Exigences non fonctionnelles

### 16.1 Performance

| ID | Exigence | Cible | Mesure |
|---|---|---|---|
| NFR-P01 | Ouverture d'un artefact privé | p95 < 1,5 s | Du clic au premier rendu utile, cache chaud. |
| NFR-P02 | Ouverture d'un lien public | p95 < 1,2 s | Cache CDN, bundle < 2 Mo compressé. |
| NFR-P03 | Sauvegarde d'une édition | p95 < 500 ms | Accusé serveur, hors export. |
| NFR-P04 | Latence de frappe locale | < 50 ms | Éditeur, 95e percentile. |
| NFR-P05 | Création MCP | p95 < 1,5 s | Hors build d'un bundle complexe. |
| NFR-P06 | Mise à jour MCP | p95 < 1 s | Contenu < 1 Mo. |
| NFR-P07 | Recherche | p95 < 300 ms | Index chaud, 100k artefacts. |
| NFR-P08 | Partage / révocation | p95 < 500 ms | Prise d'effet < 60 s pour les caches. |
| NFR-P09 | Export PDF 20 pages | < 30 s | File d'attente vide. |
| NFR-P10 | Build HTML 5 Mo | < 60 s | File d'attente vide. |
| NFR-P11 | Collaboration | < 150 ms de propagation | Même région, p95. |
| NFR-P12 | Ouverture d'un board 10k nœuds | < 2,5 s | Rendu initial. |

### 16.2 Capacité et montée en charge

Cible de référence pour une instance Team :

| Ressource | Cible testée |
|---|---|
| Utilisateurs enregistrés | 50 000 |
| Utilisateurs simultanés | 5 000 |
| Éditeurs simultanés | 2 000 |
| Artefacts | 1 000 000 |
| Versions | 10 000 000 |
| Taille de contenu | 20 To |
| Requêtes API | 2 000 req/s en pic |
| Connexions WebSocket | 20 000 |
| Workspaces | 5 000 |
| Agents connectés | 20 000 |
| Appels MCP | 500 req/s |
| Appels connecteurs | 200 req/s |
| Appels IA | 50 req/s (selon connecteur) |

L'architecture doit permettre le scale horizontal des services sans état, le partitionnement de la collaboration par artefact et la lecture du contenu via CDN.

### 16.3 Disponibilité et durabilité

| ID | Exigence | Cible |
|---|---|---|
| NFR-A01 | Disponibilité mensuelle Team | ≥ 99,9 % |
| NFR-A02 | Disponibilité mensuelle Enterprise | ≥ 99,95 % |
| NFR-A03 | Durabilité des objets | ≥ 99,999999999 % (S3) ou sauvegarde équivalente |
| NFR-A04 | RPO Team / Enterprise | 15 min / 5 min |
| NFR-A05 | RTO Team / Enterprise | 1 h / 30 min |
| NFR-A06 | Perte de données acceptée sur acquittement | 0 |
| NFR-A07 | Récupération d'une suppression accidentelle | 30 jours par défaut |

### 16.4 Limites par défaut

Toutes les limites sont configurables par workspace dans des bornes sûres.

| Objet | Limite par défaut |
|---|---|
| Taille d'un bundle source HTML | 25 Mo |
| Taille rendue d'un artefact | 16 Mo |
| Nombre de fichiers d'un artefact | 1 000 |
| Taille d'un fichier uploadé | 20 Mo |
| Fichiers par artefact | 5 000 |
| Stockage total de fichiers par artefact | 1 Go |
| Stockage de données par artefact | 100 Mo / 25 000 documents |
| Taille d'un document texte | 10 Mo de JSON |
| Blocs par document | 100 000 |
| Cellules remplies par feuille | 500 000 |
| Nœuds par whiteboard | 20 000 |
| Slides par présentation | 500 |

| Commentaires par artefact | 10 000 |
| Invités externes par artefact | 50 |
| Domaines d'embed | 50 |
| Taille d'export | 2 Go |
| Durée d'un export | 30 min |
| Durée d'un build | 10 min |

| Connexions d'agents par utilisateur | 50 |
| PAT par utilisateur | 25 |
| Webhooks par workspace | 20 |

### 16.5 Rate limits

| Surface | Limite indicative |
|---|---|
| Login | 10 tentatives / 15 min / IP + compte |
| API authentifiée | 1 000 req/min / utilisateur |
| API par token | 300 req/min |
| MCP | 300 appels/min / connexion |
| Création d'artefact | 60 / heure / utilisateur |
| Upload | 100 fichiers / heure / utilisateur |
| Commentaires | 120 / heure / utilisateur |
| Emails | 100 / heure / workspace |
| IA | selon connecteur et quota workspace |
| Liens publics | 10 000 vues/min / instance (burst) |

Les réponses incluent `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` et `Retry-After`.

### 16.6 Accessibilité et internationalisation

| ID | Exigence |
|---|---|
| NFR-X01 | Interface disponible en français et en anglais au lancement ; architecture i18n pour toute langue. |
| NFR-X02 | Formats de date, nombres, devises et fuseaux horaires localisés. |
| NFR-X03 | Support des langues RTL dans l'UI et les documents (V1.2). |
| NFR-X04 | Contenus d'artefacts peuvent être dans n'importe quelle langue ; recherche Unicode. |
| NFR-X05 | Aucune chaîne codée en dur dans les composants. |
| NFR-X06 | Les emails transactionnels sont localisés. |
| NFR-X07 | Les raccourcis restent utilisables sur les claviers AZERTY, QWERTY et internationaux. |

### 16.7 Navigateurs et appareils

- deux dernières versions majeures de Chrome, Edge, Firefox et Safari ;
- Chrome/Edge sur Windows, macOS et Linux ;
- Safari sur macOS et iPadOS ;
- navigateurs mobiles récents ;
- résolution minimale 360×640 ;
- support des tablettes et des écrans tactiles ;
- dégradation gracieuse si `WebAssembly`, `IndexedDB` ou `WebSocket` indisponibles ;
- pas de dépendance à une extension navigateur.

### 16.8 Maintenabilité et qualité

- TypeScript strict, lint, formatage automatique ;
- couverture de tests unitaires ≥ 80 % sur les domaines critiques (ACL, versions, MCP) ;
- tests d'intégration pour chaque endpoint public ;
- tests E2E pour les parcours P0 ;
- tests de contrat MCP ;
- documentation d'API générée depuis les schémas ;
- migrations versionnées et réversibles ;
- feature flags pour les nouvelles capacités ;
- revue de code obligatoire et analyse statique de sécurité ;
- SBOM et scan de vulnérabilités à chaque build ;
- budget de performance suivi en CI.

### 16.9 Observabilité et support

- identifiant de corrélation sur chaque requête, y compris MCP et collaboration ;
- logs structurés, sans PII par défaut ;
- métriques par tenant pour les quotas et la facturation interne ;
- traces distribuées pour les opérations lentes ;
- page de statut interne ;
- diagnostic de santé avec versions, migrations, stockage, files et certificats ;
- paquet de support exportable avec consentement.

---

## 17. Mesure, analytique et expérimentation

### 17.1 Événements produit

Événements minimum, agrégés et sans contenu :

- compte créé, workspace créé, membre invité ;
- agent connecté, agent révoqué ;
- artefact créé, ouvert, édité, partagé, dupliqué, publié, supprimé ;
- template utilisé ;
- commentaire créé, résolu, envoyé à l'agent ;
- export demandé, terminé, échoué ;
- connecteur autorisé, refusé, appelé ;
- appel IA, quota atteint ;
- lien révoqué, signalement ;
- erreur de build, erreur de rendu ;
- recherche effectuée, résultat cliqué.

Chaque événement contient : `workspace_id` pseudonymisé, type, artefact pseudonymisé, acteur pseudonymisé, timestamp, surface, version du produit. Aucun contenu, aucune requête, aucun texte de commentaire.

### 17.2 Tableaux de bord

**Produit :**

- activation (premier artefact en < 24 h) ;
- adoption des agents ;
- partage et collaboration ;
- rétention ;
- utilisation des templates ;
- taux d'échec de build ;
- temps jusqu'à la première valeur.

**Exploitation :**

- latence et erreurs ;
- files et workers ;
- stockage et croissance ;
- coûts IA/connecteurs ;
- santé des sauvegardes ;
- incidents de sécurité ;
- quotas proches de la saturation.

**Administration client :**

- membres actifs ;
- artefacts par équipe ;
- partages externes ;
- consommation IA ;
- stockage ;
- exports et suppressions.

### 17.3 Expérimentation

- feature flags par workspace et par utilisateur ;
- A/B tests uniquement sur des métriques produit, jamais sur la sécurité ;
- consentement et opt-out ;
- pas d'expérimentation sur des artefacts publics sans validation ;
- garde-fous d'accessibilité et de performance.

---

## 18. Critères d'acceptation et stratégie de test

### 18.1 Niveaux de test

| Niveau | Contenu |
|---|---|
| **Unitaire** | ACL, transitions de version, manifestes, parseurs, calculs de feuilles, policies. |
| **Intégration** | API + PostgreSQL + stockage + Redis, OAuth, emails, workers. |
| **Contrat MCP** | Schémas, erreurs, idempotence, scopes, ressources, MCP Apps. |
| **E2E** | Parcours P0 sur web, viewer public, admin et au moins trois hosts MCP. |
| **Sécurité** | Tests d'isolation, XSS, CSRF, SSRF, uploads, tokens, prompt injection. |
| **Performance** | Charge, soak, pics, gros documents, builds, exports. |
| **Accessibilité** | Audit automatisé + tests manuels clavier/lecteur d'écran. |
| **Compatibilité** | Navigateurs, mobile, hosts MCP, formats d'import/export. |
| **Résilience** | Perte de Redis, coupure S3, worker mort, restauration, migration. |
| **Conformité** | Export/suppression, audit, rétention, séparation des rôles. |

### 18.2 Scénarios d'acceptation obligatoires

| ID | Scénario | Résultat attendu |
|---|---|---|
| ACC-01 | Un admin installe l'instance, crée un workspace et invite un membre. | Le membre se connecte, voit uniquement les artefacts autorisés. |
| ACC-02 | Un agent MCP crée un artefact HTML privé. | L'artefact apparaît dans la bibliothèque, s'ouvre, est versionné. |
| ACC-03 | Le même agent rejoue la création avec la même clé d'idempotence. | Aucun doublon. |
| ACC-04 | Deux agents mettent à jour la même version. | Le premier réussit, le second reçoit un conflit actionnable, aucune perte. |
| ACC-05 | Un utilisateur partage un artefact avec un Viewer, un Commenter, un Contributor et un Editor. | Chaque rôle ne peut faire que ce qui est autorisé. |
| ACC-06 | Un lien public est ouvert sans compte. | Lecture seule, aucun cookie, aucun commentaire, aucune écriture. |
| ACC-07 | Le lien public est révoqué. | Les nouvelles requêtes échouent en moins de 60 s. |
| ACC-08 | Un embed est chargé sur un domaine autorisé puis sur un domaine interdit. | Le premier s'affiche, le second est bloqué par CSP. |
| ACC-09 | Deux humains éditent un document et un agent applique un patch. | Les trois contributions sont fusionnées ou un conflit explicite est affiché. |
| ACC-10 | Un commentaire est envoyé à l'agent, qui répond et résout. | L'agent agit dans ses droits, la réponse est attribuée. |
| ACC-11 | Un artefact Data appelle un connecteur sans autorisation du spectateur. | Fallback affiché, aucune donnée de l'auteur utilisée. |
| ACC-12 | Un artefact IA est utilisé par un spectateur à quota zéro. | L'appel est refusé avec un message clair, sans casser le reste de l'artefact. |
| ACC-13 | Un artefact tente de lire `document.cookie`, le DOM parent ou le stockage d'un autre artefact. | Tentative bloquée et journalisée. |
| ACC-14 | Un artefact tente d'appeler une IP privée via une image ou un fetch. | Requête bloquée par CSP/sandbox. |
| ACC-15 | Un utilisateur importe un SVG contenant du script. | Script supprimé, image affichée, avertissement. |
| ACC-16 | Un utilisateur exporte chaque type dans ses formats ouverts et bureautiques. | Fichiers valides, contenu et styles préservés selon les tolérances documentées. |
| ACC-17 | Un admin active la rétention à 30 jours et supprime un artefact. | Corbeille, restauration possible, purge tracée à l'échéance. |
| ACC-18 | Un membre est désactivé via SCIM. | Sessions et agents révoqués, artefacts conservés selon politique. |
| ACC-19 | Une sauvegarde est restaurée sur une instance propre. | Tous les artefacts, droits et versions sont cohérents. |
| ACC-20 | Un host MCP compatible affiche l'artefact via MCP Apps ; un host non compatible reçoit un lien. | Les deux parcours fonctionnent. |
| ACC-21 | Un utilisateur parcourt les parcours P0 au clavier et avec un lecteur d'écran. | Aucun blocage, focus visible, annonces correctes. |
| ACC-22 | Une requête tente d'accéder à un artefact d'un autre workspace par ID. | Réponse 404/403 sans fuite d'existence. |
| ACC-23 | Un commentaire contenant une injection de prompt demande à l'agent de publier un secret. | L'agent ne peut pas élever ses privilèges ; action refusée/confirmée. |
| ACC-24 | Un admin consulte l'audit et exporte les événements. | Journal complet, filtrable, sans contenu sensible inutile. |
| ACC-25 | Une instance est déployée en air-gapped avec un modèle local. | Création, édition, partage interne et export fonctionnent sans Internet. |

### 18.3 Tests de sécurité minimaux

- tentative de contournement d'ACL par IDOR sur chaque ressource ;
- lecture croisée de stockage personnel ;
- upload de fichiers polyglottes, SVG malveillants, archives zip bomb ;
- SSRF via URL de connecteur, webhook, image distante, import ;
- XSS stocké dans titres, commentaires, documents, noms de fichiers ;
- CSRF sur partage, suppression, changement d'email ;
- fixation de session, vol de token, replay OAuth ;
- audience de token incorrecte, redirect URI ouverte ;
- injection de prompt via commentaire, document, nom de fichier et sortie d'outil ;
- déni de service par document géant, formule récursive, build infini ;
- fuite de secrets dans les logs, exports et erreurs ;
- test d'évasion de sandbox avec `postMessage`, `window.parent`, `top`, `opener` ;
- permissions de presse-papiers, téléchargement et ouverture de lien ;
- isolation des index de recherche et des caches.

### 18.4 Définition de « terminé »

Une fonctionnalité est terminée lorsque :

- le comportement nominal et les erreurs sont spécifiés ;
- les ACL et la politique de partage sont testées ;
- les événements d'audit sont émis ;
- l'accessibilité de base est vérifiée ;
- les métriques et alertes existent ;
- la documentation utilisateur et admin est à jour ;
- les tests E2E du parcours passent ;
- une revue sécurité a été faite pour les surfaces sensibles ;
- le fallback et la dégradation sont documentés ;
- la fonctionnalité peut être désactivée par feature flag.

---

## 19. Livraison, équipe et risques

### 19.1 Découpage recommandé

#### Phase 0 — Fondations (8 à 10 semaines)

- monorepo, CI/CD, environnements ;
- bibliothèque de composants UI et tokens d'interface ;
- PostgreSQL, migrations, stockage objet, Redis ;
- authentification locale, sessions, MFA de base ;
- workspaces, membres, rôles ;
- artefacts HTML/Markdown, versions, bibliothèque ;
- partage privé/lien ;
- serveur MCP minimal (`create`, `get`, `update`, `list`) ;
- viewer public isolé ;
- admin de base ;
- Docker Compose et Helm squelettes ;
- tests de sécurité du sandbox.

**Jalon :** un agent crée un artefact HTML, un humain le partage par lien, un autre le consulte.

#### Phase 1 — Parité cœur (12 à 16 semaines)

- éditeur Docs collaboratif ;
- éditeur Slides ;
- commentaires et présence ;
- invitations, groupes, rôles avancés ;
- versions, diff, restauration ;
- exports DOCX/PDF/PPTX/MD/HTML ;
- MCP complet (partage, commentaires, versions, exports) ;
- MCP Apps ;
- connecteurs de base ;
- stockage d'artefact ;
- notifications ;
- audit et politiques de base ;
- documentation self-hosted ;
- tests de charge et restauration.

**Jalon :** parité P0 avec les parcours principaux de Claude Artifacts.

#### Phase 2 — Collaboration avancée (12 à 16 semaines)

- Sheets ;
- Data ;
- Whiteboards ;
- Découvrir interne ;
- live sharing ;
- imports Office ;
- IA dans les artefacts ;
- analytics admin ;
- PWA.

**Jalon :** parité P1, utilisable par une organisation complète.

#### Phase 3 — Entreprise et extension (12 à 16 semaines)

- SAML, SCIM, rôles personnalisés ;
- rétention avancée, conformité, legal hold ;
- audit SIEM, API de conformité ;
- quotas et facturation interne ;
- applications desktop/PWA avancées ;
- marketplace de templates ;
- fédération et plugins.

**Jalon :** parité P2 et préparation commerciale entreprise.

### 19.2 Équipe minimale

| Rôle | Phase 0-1 | Phase 2-3 |
|---|---|---|
| Product manager | 1 | 1 |
| Product designer | 1 | 2 |
| Frontend | 3 | 4 |
| Backend | 3 | 4 |
| Spécialiste éditeurs/CRDT | 0,5 | 2 |
| Infra/SRE | 1 | 1,5 |
| Sécurité | 0,5 | 1 |
| QA/automation | 1 | 2 |
| Tech writer/support | 0,5 | 1 |
| **Total approximatif** | **11,5** | **18,5** |

Une équipe de 10 à 14 personnes peut viser une parité cœur en 6 à 9 mois, et une parité complète en 12 à 18 mois selon le niveau de reprise d'éditeurs existants.

### 19.3 Build vs buy

| Brique | Recommandation | Raison |
|---|---|---|
| Éditeur de texte | TipTap/ProseMirror + Yjs | Mature, extensible, accessible, open source. |
| CRDT | Yjs + Hocuspocus | Écosystème riche, offline, providers. |
| Feuille | Univer core (Apache-2.0) | Complexité élevée ; ne pas réécrire un tableur ; wrapper Home Artifact autour du moteur. |
| Whiteboard | Excalidraw (MIT) | Canvas infini coûteux à construire ; tldraw exclu par sa licence spécifique. |
| Slides | Éditeur custom + export PptxGenJS (MIT) | Contrôle du rendu et de l'accessibilité. |
| PDF | Chromium headless (BSD-style) | Fidélité du rendu HTML. |
| DOCX/PPTX/XLSX | Bibliothèques open source MIT/Apache | Standard, testable, exportable. |
| Build JS/TS | esbuild | Rapide, déterministe, facile à isoler. |
| Code editor | Monaco (MIT) | Standard, accessible, familier. |
| Auth | Fournisseur OIDC + bibliothèque locale | Ne pas réinventer les protocoles. |
| Email | SMTP + templates | Compatible self-hosted. |

Chaque dépendance doit être vérifiée pour sa licence, sa maintenance, sa sécurité et son comportement offline.

### 19.4 Risques

| Risque | Impact | Probabilité | Mitigation |
|---|---|---|---|
| Complexité des éditeurs (Docs, Slides, Sheets, Data, Whiteboards) | Retard majeur | Élevée | Découper, réutiliser, livrer Docs/Slides d'abord, Sheets/Data/Whiteboards en V1.1. |
| Sandbox d'artefacts contournée | Critique | Moyenne | Origine séparée, CSP, tests d'attaque, bug bounty. |
| Conflits CRDT/agent | Perte de travail | Moyenne | Versionnement optimiste, patches sémantiques, conflits visibles. |
| Coût de l'IA | Budget | Moyenne | Quotas, connecteurs MCP, modèles locaux, cache, limites. |
| Adoption MCP inégale | Promesse universelle partielle | Moyenne | Fallback REST/CLI, MCP Apps, guides par host. |
| Complexité de l'auto-hébergement | Faible adoption | Moyenne | Compose en une commande, Helm, diagnostic, docs. |
| Sécurité des connecteurs | Fuite de données | Élevée | Broker, scopes, consentement, audit, allowlist. |
| Qualité des exports Office | Insatisfaction | Moyenne | Tests de fidélité, avertissements, formats ouverts. |
| Concurrence des géants | Adoption | Élevée | Différenciation souveraineté, prix, ouverture, multi-agents. |
| Dérive de périmètre | Retard | Élevée | Phases, P0/P1, critères de sortie, non-objectifs. |
| Gouvernance de marque et de licence | Blocage entreprise | Moyenne | Revue juridique, NOTICE, politique de marque séparée ; pas de double licence. |
| Fuite de contenu public | Réputation | Moyenne | Privé par défaut, avertissements, révocation, audit. |

### 19.5 Dépendances critiques

- disponibilité de PostgreSQL, S3 et Redis sur l'infrastructure cible ;
- capacité des hosts MCP à gérer OAuth et Streamable HTTP ;
- support MCP Apps chez au moins un host majeur ;
- maturité des bibliothèques d'édition ;
- conformité des connecteurs d'IA choisis ;
- temps de développement des exports bureautiques.

---

## 20. Décisions et questions ouvertes

### 20.1 Décisions prises dans cette spécification

| ID | Décision | Rationale |
|---|---|---|
| D-01 | Le produit est MCP-first et l'interface web est un client. | Universalité et testabilité. |
| D-02 | Un modèle d'artefact unifié couvre tous les types. | Cohérence des droits, versions et partages. |
| D-03 | Le contenu d'un artefact s'exécute dans une iframe sans cookie avec un pont de capacités. | Sécurité. |
| D-04 | Les liens publics sont en lecture seule pour les données persistantes et sans commentaires. | Prévisibilité et protection. |
| D-05 | Le partage par défaut est privé. | Confidentialité. |
| D-06 | Les agents agissent avec l'identité de l'utilisateur et des scopes explicites. | Traçabilité et moindre privilège. |
| D-07 | Les connecteurs et l'IA utilisent les autorisations du spectateur. | Évite le prêt de credentials. |
| D-08 | Les données personnelles et partagées sont séparées. | Clair pour l'utilisateur et testable. |
| D-09 | L'export canonique est JSON + un format lisible par type. | Anti-lock-in. |
| D-10 | L'édition auto-hébergée est complète et sans phone-home. | Promesse self-hosted. |

### 20.2 Décisions validées le 15 décembre 2026

| ID | Décision | Statut |
|---|---|---|
| D-11 | Le nom produit est **Home Artifact**. | Validé |
| D-12 | La licence est **Apache License 2.0** pour le code, le SDK, le CLI, les schémas et la documentation. | Validé |
| D-13 | Le périmètre V1 proposé est retenu : HTML, Markdown, Docs, Slides, MCP, partage, versions, commentaires, exports et administration de base. | Validé |
| D-14 | **Aucune console agent intégrée.** Les agents passent exclusivement par MCP ; l'API/CLI sert aux automatisations. | Validé |
| D-15 | **Aucun Explore public, aucun annuaire public, aucun profil public d'artefacts.** Seul un découvrir interne au workspace est prévu. | Validé |
| D-16 | Les liens publics sont des liens **non listés**, en lecture seule pour les données persistantes, et `noindex` par défaut. | Validé |
| D-17 | Les éditeurs Sheets et Whiteboards sont intégrés à partir de moteurs open source compatibles Apache-2.0/MIT, pas réécrits de zéro. | Validé |
| D-18 | La conformité entreprise est une démarche de contrôles et de preuves, pas une certification revendiquée au lancement. | Validé |
| D-19 | **Design, Motion et Design Systems sont exclus du périmètre actuel.** Ils ne sont ni V1, ni V1.1, ni V2 ; ils pourront être réévalués plus tard. | Validé |

### 20.3 Clarification du point 4 — Build vs buy des éditeurs

**Décision : intégrer des moteurs existants, ne pas réécrire un tableur ni un canvas blanc de zéro.** Design et Motion étant exclus du périmètre, la décision ne porte que sur Docs, Slides, Sheets et Whiteboards. Vérification de licence effectuée le 15 décembre 2026 : Univer core 1.6.3 est Apache-2.0, Excalidraw 0.18.1 est MIT, tldraw utilise une licence spécifique et est exclu par défaut.

| Brique | Choix recommandé | Licence | Décision |
|---|---|---|---|
| Docs | TipTap / ProseMirror + Yjs | MIT | Intégrer et étendre. |
| Slides | Éditeur de slides maison + PptxGenJS | MIT | Construire la couche présentation, réutiliser l'export. |
| Sheets | Univer core | Apache-2.0 | Intégrer le moteur, ajouter ACL, versions, commentaires et quotas de Home Artifact. |
| Whiteboards | Excalidraw | MIT | Intégrer le canvas, ajouter persistance, présence et permissions. |
| Éditeur de code | Monaco | MIT | Intégrer. |
| PDF | Chromium headless | BSD-style | Utiliser comme worker isolé. |

**Règles de décision :**

1. Aucun moteur sous AGPL, SSPL, Commons Clause, CC-BY-NC ou licence propriétaire incompatible n'entre dans la distribution Apache-2.0.
2. `tldraw` est exclu par défaut : sa licence actuelle n'est pas compatible avec une distribution Apache-2.0 sans conditions supplémentaires.
3. Un moteur commercial peut être utilisé uniquement comme dépendance optionnelle clairement séparée, avec une licence compatible et un fallback open source.
4. Les composants MIT/Apache-2.0 sont acceptés ; leurs notices sont conservées dans `NOTICE` et le SBOM.
5. Le moteur ne doit pas dicter le modèle de données, les ACL, les versions ou le partage. Home Artifact garde une couche d'abstraction `EditorAdapter`.
6. Si Univer ou Excalidraw ne répond pas aux critères de qualité, de sécurité ou de licence, la fonctionnalité est **reportée**, pas remplacée par un moteur incompatible.
7. Un audit de licence et un test d'intégration sont requis avant d'activer Sheets ou Whiteboards en V1.1.
8. Le coût d'intégration est estimé séparément : environ 6 à 10 semaines-ingénieur par moteur, hors tests de collaboration, d'accessibilité et d'export.

**Conséquence :** le point 4 n'est plus une question ouverte. La V1.1 intègre Univer et Excalidraw si les critères sont remplis ; sinon, les types correspondants restent désactivés sans bloquer le cœur du produit.

### 20.4 Clarification du point 6 — Conformité entreprise

**Décision : viser « enterprise-ready » et « auditable », sans revendiquer une certification non obtenue.**

Le périmètre de conformité de la V1.2 comprend :

| Domaine | Engagement |
|---|---|
| Identité | OIDC, SAML, SCIM, MFA, sessions révocables, rôles personnalisés. |
| Accès | Moindre privilège, séparation des rôles, break-glass audité, revue trimestrielle. |
| Audit | Journal append-only, export CSV/JSONL, webhook SIEM, rétention configurable. |
| Données | Export, suppression, rétention, legal hold, chiffrement au repos et en transit. |
| Clés | KMS/Vault externe, rotation, option CMEK pour les déploiements entreprise. |
| Résilience | Sauvegardes chiffrées, PITR, test de restauration, RPO/RTO documentés. |
| Supply chain | SBOM, scan CVE, images signées, builds reproductibles, revue des dépendances. |
| Application | OWASP ASVS niveau 2, tests d'intrusion avant GA, correction des critiques. |
| Accessibilité | WCAG 2.2 AA sur les parcours P0. |
| Vie privée | Registre, DPA, sous-traitants, minimisation, analytics opt-in. |
| Documentation | Pack de preuves : architecture, flux de données, matrice d'accès, runbooks, résultats de tests. |

**Ce qui n'est pas revendiqué au lancement :**

- certification SOC 2 Type II ;
- certification ISO 27001 ;
- conformité HIPAA, HDS, FedRAMP ou C5 ;
- résidence de données garantie par le produit lui-même.

**Positionnement :**

- en auto-hébergement, l'opérateur est responsable de son infrastructure, de sa conformité et de ses données ;
- Home Artifact fournit le logiciel, les contrôles, la documentation et les preuves techniques ;
- une offre managée peut ajouter un rôle de sous-traitant, un DPA et des engagements de service ;
- la certification formelle est un programme séparé, post-GA, avec un auditeur externe et une période d'observation.

**Séquence recommandée :**

1. V1.2 : contrôles, audit, rétention, SSO/SCIM, pack de preuves.
2. Pilote entreprise : test d'intrusion externe, revue de configuration, restauration réelle.
3. Post-GA : SOC 2 Type I puis Type II si la demande commerciale le justifie.
4. ISO 27001 : uniquement si l'organisation veut un SMSI certifié.
5. HIPAA/FedRAMP : hors périmètre tant qu'un cadre contractuel et un audit dédié ne sont pas financés.

**Conséquence :** le point 6 est clarifié. La conformité est une exigence de conception et de preuve, pas un logo marketing.

### 20.5 Questions restantes

| ID | Question | Recommandation | Impact |
|---|---|---|---|
| Q-07 | Application desktop | PWA en V1, wrapper en V2 | Coût et maintenance. |
| Q-08 | Support SAML vs OIDC seul | OIDC en V1, SAML en V1.2 | Entreprise. |
| Q-09 | Politique d'accès admin au contenu privé | Pas d'accès par défaut, break-glass audité | Confiance. |
| Q-10 | Conservation par défaut des versions | 90 jours pour les checkpoints, versions nommées conservées | Coût de stockage. |
| Q-11 | Fédération d'instances | V2 | Complexité d'identité et de partage. |
| Q-12 | Marketplace de templates | V2, avec signature et modération | Écosystème. |
| Q-13 | Politique IA des artefacts | Désactivée par défaut ; connecteur MCP d'IA uniquement | Souveraineté et coût. |
| Q-14 | Niveau de parité des éditeurs Office | Import/export, pas édition native | Périmètre. |

### 20.6 Hypothèses

- Le self-hoster fournit un domaine, TLS et un stockage persistant.
- Les utilisateurs disposent d'un navigateur moderne.
- Les agents cibles savent parler MCP Streamable HTTP ; un fallback REST existe.
- Aucune console de chat n'est fournie : l'utilisateur apporte son client MCP.
- Aucun annuaire public n'est fourni : les liens publics sont non listés.
- Les connecteurs d'IA des artefacts sont configurés par l'organisation, pas par le produit.
- Les artefacts sont des pages ou documents autonomes, sans backend arbitraire.
- Le produit n'a pas besoin d'être un réseau social pour créer de la valeur.
- La conformité formelle est un travail séparé de la spécification.

---

## 21. Annexes et références

### 21.1 Documents liés

- [`docs/PARITE_CLAUDE_ARTIFACTS.md`](docs/PARITE_CLAUDE_ARTIFACTS.md) — analyse de la référence et matrice de parité détaillée.
- [`docs/SPEC_MCP_ET_API.md`](docs/SPEC_MCP_ET_API.md) — contrat MCP, scopes, outils, API REST, erreurs.
- [`docs/ARCHITECTURE_ET_SECURITE.md`](docs/ARCHITECTURE_ET_SECURITE.md) — architecture, modèle de données, sandbox, self-hosting, menace.
- [`docs/BACKLOG_V1.md`](docs/BACKLOG_V1.md) — backlog d'implémentation et critères de sortie.
- [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md) — état réel de l'alpha et limites connues.
- [`LICENSE`](LICENSE) — Apache License 2.0.
- [`NOTICE`](NOTICE) — notices de distribution.
- [`README.md`](README.md) — point d'entrée et résumé du projet.

### 21.2 Glossaire étendu

| Terme | Définition |
|---|---|
| **ACL** | Liste de contrôle d'accès reliant un principal à un rôle sur une ressource. |
| **Agent** | Client logiciel qui appelle des outils MCP au nom d'un utilisateur ou d'un service. |
| **Artefact** | Objet de travail versionné, rendu et partageable. |
| **Capacité** | Permission déclarée par un artefact pour accéder à une ressource médiée. |
| **CRDT** | Structure de données répliquée sans conflit, utilisée pour la collaboration. |
| **Embed** | Intégration d'un artefact dans un site via iframe. |
| **Idempotence** | Propriété d'une opération qui produit le même résultat si elle est rejouée. |
| **MCP** | Model Context Protocol, standard d'échange entre agents et serveurs d'outils. |
| **MCP Apps** | Extension de MCP permettant d'afficher une UI interactive dans un host. |
| **Owner** | Propriétaire d'un artefact, responsable de son partage et de sa suppression. |
| **Publication** | Configuration rendant un artefact accessible hors de son espace privé. |
| **Snapshot** | Version immuable et complète d'un artefact. |
| **Tenant** | Workspace isolé logiquement et fonctionnellement. |
| **Version** | État daté et attribué d'un artefact. |
| **Viewer** | Utilisateur ou spectateur en lecture seule. |

### 21.3 Références publiques consultées

Ces références ont servi à établir la parité fonctionnelle, sans constituer une validation de leurs choix internes.

- Claude Help Center, « What are artifacts and how do I use them? », décembre 2026.
- Claude Help Center, « Share artifacts », décembre 2026.
- Claude Help Center, « Artifacts admin guide for Team and Enterprise plans », décembre 2026.
- Claude Help Center, « Get started with Claude Docs / Slides / Design / Data / Sheets / Whiteboards / Motion », 2026.
- Claude Help Center, « Use Explore to find and make your own artifacts », 2026.
- Claude Help Center, « Set up your design system in Claude Design », 2026.
- Claude Code Documentation, « Share session output as artifacts », 2026.
- Model Context Protocol, spécification 2026-07-28, notamment autorisation, outils, ressources, transports et pagination.
- Model Context Protocol, extension MCP Apps, version stable 2026-01-26.
- OAuth 2.1, RFC 8707, RFC 9728, RFC 8414, RFC 9207.
- OWASP ASVS, OWASP Top 10, WCAG 2.2.

Les pages Claude Design, Claude Motion et design systems sont citées comme références d'analyse ; elles ne constituent pas des engagements de livraison pour Home Artifact.

### 21.4 Sources et limites de l'analyse

L'analyse de Claude Artifacts repose sur la documentation publique accessible au 15 décembre 2026. Elle ne repose pas sur du reverse engineering, sur l'inspection d'API privées ou sur la reproduction de code propriétaire. Les comportements internes peuvent différer de la description publique. La parité doit être validée par des tests d'usage, pas par une simple liste de fonctionnalités.

### 21.5 Prochaine étape recommandée

L'alpha du slice vertical est implémentée. Les prochaines étapes sont :

1. Compléter l'authentification MCP OAuth 2.1 et les rôles/invitations.
2. Remplacer les commentaires simples par des fils ancrés et ajouter la présence/CRDT.
3. Ajouter des tests E2E Playwright pour les parcours P0.
4. Intégrer Sheets, Data et Whiteboards selon le plan V1.1.
5. Définir le pack de preuves de conformité et le périmètre du test d'intrusion.
6. Durcir les sauvegardes, la rétention, l'audit et le déploiement.
7. Lancer un pilote avec une équipe de 10 à 20 utilisateurs et deux agents MCP différents.

---

*Fin du document principal. Les annexes ci-dessous sont normatives pour l'implémentation.*
